[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Migration = Join-Path $Root 'backend/src/main/resources/db/migrations/PR470_MEDICINE_MASTER_PRODUCT_CATALOGUE.sql'
if (-not (Test-Path -LiteralPath $Migration)) { throw 'PR470 migration SQL is missing. No database changes made.' }
if (-not (Get-Command psql -ErrorAction SilentlyContinue)) { throw 'psql is required on PATH. No database changes made.' }

$jdbc = if ($env:DB_URL) { $env:DB_URL } else { 'jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416' }
if ($jdbc -notmatch '^jdbc:postgresql://(?<host>[^/:?]+)(?::(?<port>[0-9]+))?/(?<db>[^?;]+)') { throw 'DB_URL is not a supported PostgreSQL JDBC URL. No database changes made.' }
$dbHost = $Matches.host
$dbPort = if ($Matches.port) { $Matches.port } else { '5432' }
$dbName = [Uri]::UnescapeDataString($Matches.db)
if ($dbName -notmatch '^[A-Za-z0-9_.-]+$') { throw 'Unsupported database name; refusing to continue.' }

Write-Host "PR470 migration target: $($dbHost):$($dbPort) / $dbName" -ForegroundColor Cyan
if ((Read-Host "Type database name $dbName to confirm the target") -cne $dbName) { throw 'Target confirmation failed. No database changes made.' }

$dbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { Read-Host 'PostgreSQL migration-owner username' }
if ([string]::IsNullOrWhiteSpace($dbUser)) { throw 'Database username is required.' }
$secure = Read-Host 'PostgreSQL migration password' -AsSecureString
if (-not $secure -or $secure.Length -eq 0) { throw 'Password is required.' }

$waiver = "I ACCEPT NO BACKUP FOR PR470 ON $dbName"
Write-Warning 'BACKUP BYPASS: one-time manual waiver requested. This migration will run without creating a backup.'
if ((Read-Host "Type exactly: $waiver") -cne $waiver) { throw 'Backup waiver not confirmed. No database changes made.' }

$ptr = [IntPtr]::Zero
$plain = $null
$hadPassword = Test-Path Env:PGPASSWORD
$oldPassword = $env:PGPASSWORD
try {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:PGPASSWORD = $plain
  $env:PGCONNECT_TIMEOUT = '10'

  $identity = @(& psql -X -q -A -t -F '|' -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT current_database(),current_user,COALESCE((SELECT rolsuper FROM pg_roles WHERE rolname=current_user),false),COALESCE((SELECT pg_get_userbyid(c.relowner)=current_user FROM pg_class c WHERE c.oid=to_regclass('public.pharmacy_medicines')),false),has_schema_privilege(current_user,'public','CREATE'),to_regclass('public.pharmacy_medicines') IS NOT NULL,to_regclass('public.pharmacy_stock_batches') IS NOT NULL,to_regclass('public.pharmacy_audit_log') IS NOT NULL,to_regclass('public.dlm_schema_migrations') IS NOT NULL;")
  if ($LASTEXITCODE -ne 0) { throw 'Database connection or preflight query failed. No migration applied.' }
  $identity = @($identity | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
  if ($identity.Count -ne 1) { throw 'Could not verify exactly one database identity row. No migration applied.' }
  $v = @($identity[0].Split('|') | ForEach-Object { $_.Trim().ToLowerInvariant() })
  if ($v.Count -ne 9 -or $v[0] -cne $dbName.ToLowerInvariant()) { throw 'Connected database identity mismatch. No migration applied.' }
  if ($v[5] -ne 't' -or $v[6] -ne 't' -or $v[7] -ne 't') { throw 'Required Pharmacy medicines, stock-batches or audit table is missing. No migration applied.' }
  if ($v[8] -eq 't') {
    $alreadyApplied = & psql -X -q -A -t -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT EXISTS(SELECT 1 FROM dlm_schema_migrations WHERE version='PR470');"
    if ($LASTEXITCODE -eq 0 -and (($alreadyApplied | Out-String).Trim() -eq 't')) { throw 'PR470 is already recorded as applied. Refusing to rerun the migration.' }
  }
  if (($v[2] -ne 't') -and ($v[3] -ne 't' -or $v[4] -ne 't')) { throw 'Migration role must own pharmacy_medicines and have CREATE on public schema, or be a superuser. No migration applied.' }

  Write-Host "Verified database=$($v[0]); role=$($v[1]); migration preflight passed." -ForegroundColor Green
  Write-Warning 'Applying PR470 in one PostgreSQL transaction. Existing medicine, sales, purchase and stock records are preserved.'
  & psql -X -v ON_ERROR_STOP=1 --single-transaction -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $Migration
  if ($LASTEXITCODE -ne 0) { throw 'PR470 migration failed and PostgreSQL transaction was rolled back. Inspect the error; do not rerun blindly.' }

  $verify = & psql -X -q -A -t -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT (SELECT count(*)=3 FROM information_schema.columns WHERE table_schema='public' AND table_name='pharmacy_medicines' AND column_name IN ('category_name','subcategory_name','sale_unit')) AND EXISTS(SELECT 1 FROM dlm_schema_migrations WHERE version='PR470');"
  if ($LASTEXITCODE -ne 0 -or (($verify | Out-String).Trim() -ne 't')) { throw 'Post-migration verification did not pass. Stop and inspect the database; do not import products.' }
  Write-Host 'PR470 migration applied and verified. No stock or batch records were created.' -ForegroundColor Green
}
finally {
  if ($hadPassword) { $env:PGPASSWORD = $oldPassword } else { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  Remove-Item Env:PGCONNECT_TIMEOUT -ErrorAction SilentlyContinue
  if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  if ($secure) { $secure.Dispose() }
  $plain = $null
}
