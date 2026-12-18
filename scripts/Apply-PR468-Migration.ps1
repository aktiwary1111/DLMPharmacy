[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Migration = Join-Path $Root 'backend/src/main/resources/db/migrations/PR468_MEDICINE_FAMILY_VARIANTS_AND_SUBSTITUTES.sql'
if (-not (Test-Path -LiteralPath $Migration)) { throw 'PR468 migration SQL is missing.' }
foreach ($tool in @('psql','pg_dump','pg_restore')) { if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is required on PATH. No database changes made." } }
$jdbc = if ($env:DB_URL) { $env:DB_URL } else { 'jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416' }
if ($jdbc -notmatch '^jdbc:postgresql://(?<host>[^/:?]+)(?::(?<port>[0-9]+))?/(?<db>[^?]+)') { throw 'DB_URL is not a supported PostgreSQL JDBC URL.' }
$dbHost = $Matches.host; $dbPort = if ($Matches.port) { $Matches.port } else { '5432' }; $dbName = [Uri]::UnescapeDataString(($Matches.db -split '[?;]')[0])
if ($dbName -notmatch '^[A-Za-z0-9_.-]+$') { throw 'Unsupported database name; refusing to continue.' }
Write-Host "PR468 controlled migration target: $dbHost`:$dbPort / $dbName" -ForegroundColor Cyan
if ((Read-Host "Type database name $dbName to confirm target") -cne $dbName) { throw 'Target confirmation failed. No changes made.' }
$dbUser = Read-Host 'Database migration owner username (requires schema/table ALTER and CREATE privileges)'
if ([string]::IsNullOrWhiteSpace($dbUser)) { throw 'Database username required.' }
$secure = Read-Host 'Database migration password' -AsSecureString
if (-not $secure -or $secure.Length -eq 0) { throw 'Password required.' }
$ptr = [IntPtr]::Zero; $plain = $null; $had = Test-Path Env:PGPASSWORD; $old = $env:PGPASSWORD
try {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure); $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr); $env:PGPASSWORD = $plain; $env:PGCONNECT_TIMEOUT = '10'
  # Read one explicit psql row and parse fields independently. Do not concatenate SQL booleans
  # into a text expression: that made the previous preflight sensitive to output formatting.
  $identityRows = @(& psql -X -q -A -t -F '|' -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT current_database(), current_user, has_schema_privilege(current_user,'public','USAGE'), has_schema_privilege(current_user,'public','CREATE'), COALESCE((SELECT rolsuper FROM pg_roles WHERE rolname=current_user),false), COALESCE((SELECT pg_get_userbyid(c.relowner)=current_user FROM pg_class c WHERE c.oid=to_regclass('public.pharmacy_medicines')),false), COALESCE(has_table_privilege(current_user,'public.pharmacy_staff','REFERENCES'),false), COALESCE(has_table_privilege(current_user,'public.medicine_catalogue_ingredients','SELECT'),false);")
  if ($LASTEXITCODE -ne 0) { throw 'Connection failed. No migration applied.' }
  $identityRows = @($identityRows | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
  if ($identityRows.Count -ne 1) { throw "Could not parse exactly one database identity row (received $($identityRows.Count)). No migration applied." }
  $id = @($identityRows[0].Split('|') | ForEach-Object { $_.Trim().ToLowerInvariant() })
  if ($id.Count -ne 8 -or $id[0] -cne $dbName.ToLowerInvariant()) { throw 'Connected database identity mismatch. No migration applied.' }
  Write-Host ("Preflight identity: database={0}; role={1}; schema_usage={2}; schema_create={3}; superuser={4}; owns_pharmacy_medicines={5}; references_pharmacy_staff={6}; reads_medicine_catalogue_ingredients={7}" -f $id[0],$id[1],$id[2],$id[3],$id[4],$id[5],$id[6],$id[7]) -ForegroundColor DarkCyan
  $isSuper = $id[4] -in @('t','true','1')
  $hasUsage = $id[2] -in @('t','true','1')
  $hasCreate = $id[3] -in @('t','true','1')
  $ownsMedicines = $id[5] -in @('t','true','1')
  $canReferenceStaff = $id[6] -in @('t','true','1')
  $canReadIngredients = $id[7] -in @('t','true','1')
  if (-not $hasUsage) { throw 'Migration role lacks USAGE on public schema; no migration applied.' }
  if (-not $hasCreate -and -not $isSuper) { throw 'Role lacks CREATE on public schema; no migration applied.' }
  if (-not $ownsMedicines -and -not $isSuper) { throw 'Migration role must own public.pharmacy_medicines (or be a PostgreSQL superuser) to ALTER it; no migration applied.' }
  if (-not $canReferenceStaff -and -not $isSuper) { throw 'Migration role lacks REFERENCES privilege on public.pharmacy_staff; no migration applied.' }
  if (-not $canReadIngredients -and -not $isSuper) { throw 'Migration role lacks SELECT privilege on public.medicine_catalogue_ingredients; no migration applied.' }
  $preflight = "DO `$`$ BEGIN IF to_regclass('public.pharmacy_medicines') IS NULL OR to_regclass('public.pharmacy_staff') IS NULL OR to_regclass('public.medicine_catalogue_ingredients') IS NULL THEN RAISE EXCEPTION 'Required legacy Pharmacy tables are missing'; END IF; IF to_regclass('public.medicine_families') IS NOT NULL OR to_regclass('public.medicine_substitute_links') IS NOT NULL OR to_regclass('public.medicine_dosage_forms') IS NOT NULL OR to_regclass('public.medicine_strengths') IS NOT NULL THEN RAISE EXCEPTION 'One or more PR468 objects already exist; inspect migration state manually'; END IF; END `$`$;"
  & psql -X -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c $preflight; if ($LASTEXITCODE -ne 0) { throw 'Schema preflight failed.' }
  $counts = "SELECT 'pharmacy_medicines='||(SELECT count(*) FROM pharmacy_medicines)||';pharmacy_stock_batches='||(SELECT count(*) FROM pharmacy_stock_batches)||';pharmacy_sales='||(SELECT count(*) FROM pharmacy_sales)||';pharmacy_purchase_invoices='||(SELECT count(*) FROM pharmacy_purchase_invoices)||';pharmacy_stock_ledger='||(SELECT count(*) FROM pharmacy_stock_ledger)||';pharmacy_supplier_ledger='||(SELECT count(*) FROM pharmacy_supplier_ledger)||';pharmacy_sale_lines='||(SELECT count(*) FROM pharmacy_sale_lines)||';pharmacy_purchase_lines='||(SELECT count(*) FROM pharmacy_purchase_lines);"
  $before = & psql -X -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -Atc $counts; if ($LASTEXITCODE -ne 0) { throw 'Could not read protected record counts.' }
  $backupChoice = (Read-Host 'PR468 one-time backup choice: enter B to create a verified encrypted backup, or S to skip backup for THIS PR468 migration only').Trim().ToUpperInvariant()
  $backupFile = $null
  if ($backupChoice -eq 'S') {
    Write-Warning 'ONE-TIME BACKUP WAIVER SELECTED FOR PR468. No database backup will be created. This waiver exists only in this PR468 utility; future migration utilities remain backup-required.'
    $waiverPhrase = "I ACCEPT NO PR468 BACKUP FOR $dbName"
    if ((Read-Host "To confirm this one-time risk, type exactly: $waiverPhrase") -cne $waiverPhrase) { throw 'Backup waiver not confirmed. No migration applied.' }
    Write-Warning 'Backup skipped by explicit operator waiver. Continue only if you accept that recovery may be impossible after a failed migration.'
  } elseif ($backupChoice -eq 'B') {
    $backupPath = Read-Host 'Enter backup destination on a BitLocker-encrypted drive (example D:\DLMBackups)'
    if ([string]::IsNullOrWhiteSpace($backupPath)) { throw 'Encrypted backup destination is required.' }
    $drive = [IO.Path]::GetPathRoot([IO.Path]::GetFullPath($backupPath)).TrimEnd('\').TrimEnd(':')
    if (-not (Get-Command Get-BitLockerVolume -ErrorAction SilentlyContinue)) { throw 'Cannot verify BitLocker status on this Windows edition. No migration applied.' }
    try {
      $bl = Get-BitLockerVolume -MountPoint ($drive + ':') -ErrorAction Stop
    } catch {
      $detail = $_.Exception.Message
      throw ("Windows denied access while checking BitLocker on " + $drive + ":. No backup was created and no database changes were made. Original Windows error: " + $detail)
    }
    if ($bl.ProtectionStatus -ne 'On' -or $bl.VolumeStatus -ne 'FullyEncrypted') { throw ("Backup destination " + $drive + ": is not confirmed fully BitLocker-encrypted with protection On. No migration applied.") }
    New-Item -ItemType Directory -Path $backupPath -Force | Out-Null
    $backupFile = Join-Path $backupPath ($dbName + '-before-PR468-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.dump')
    & pg_dump --format=custom --no-owner --no-privileges --host=$dbHost --port=$dbPort --username=$dbUser --file=$backupFile $dbName
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $backupFile)) { throw 'pg_dump failed. No migration applied.' }
    & pg_restore --list $backupFile *> $null; if ($LASTEXITCODE -ne 0) { throw 'Backup archive verification failed. No migration applied.' }
    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $backupFile).Hash; Set-Content -LiteralPath ($backupFile + '.sha256') -Value $hash -Encoding ASCII
    Set-Content -LiteralPath ($backupFile + '.before-counts.txt') -Value $before -Encoding UTF8
    Write-Host "Verified backup: $backupFile" -ForegroundColor Green
  } else {
    throw 'Choose B for verified encrypted backup or S for the one-time PR468-only backup waiver. No migration applied.'
  }
  $phrase = "APPLY PR468 TO $dbName"; if ((Read-Host "Final approval: type $phrase") -cne $phrase) { throw 'Migration not approved. Backup retained; database unchanged.' }
  & psql -X -1 -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $Migration; if ($LASTEXITCODE -ne 0) { throw 'Migration failed; single-transaction mode rolled back the migration.' }
  $verify = & psql -X -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -Atc "SELECT (to_regclass('public.medicine_families') IS NOT NULL AND to_regclass('public.medicine_dosage_forms') IS NOT NULL AND to_regclass('public.medicine_strengths') IS NOT NULL AND to_regclass('public.medicine_substitute_links') IS NOT NULL AND EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='pharmacy_medicines' AND column_name='medicine_family_id') AND EXISTS(SELECT 1 FROM public.dlm_schema_migrations WHERE version='PR468' AND status='APPLIED'))::text;"
  if ($LASTEXITCODE -ne 0 -or "$verify".Trim() -ne 'true') { throw 'Post-migration schema verification failed. Stop application testing.' }
  $after = & psql -X -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -Atc $counts; if ($LASTEXITCODE -ne 0) { throw 'Post-migration count verification failed.' }
  if ("$before".Trim() -cne "$after".Trim()) { Set-Content -LiteralPath ($backupFile + '.after-counts.txt') -Value $after; throw "Protected business row counts changed. Before: $before After: $after" }
  Set-Content -LiteralPath ($backupFile + '.after-counts.txt') -Value $after -Encoding UTF8
  Write-Host 'PR468 migration successful. Protected business row counts are unchanged.' -ForegroundColor Green
} finally {
  if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }; $plain = $null
  if ($had) { $env:PGPASSWORD = $old } else { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }; Remove-Item Env:PGCONNECT_TIMEOUT -ErrorAction SilentlyContinue
  if ($secure) { $secure.Dispose() }
}
