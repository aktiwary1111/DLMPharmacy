[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Migration = Join-Path $Root 'backend/src/main/resources/db/migrations/PR471_SUPPLIER_MASTER_F134_F155.sql'
$Assertions = Join-Path $Root 'verification/pr471/assert-supplier-master-migration.sql'
if (-not (Test-Path -LiteralPath $Migration)) { throw 'PR471 supplier migration SQL is missing. No database changes made.' }
if (-not (Test-Path -LiteralPath $Assertions)) { throw 'PR471 supplier migration assertions are missing. No database changes made.' }
foreach ($command in @('psql','pg_dump')) {
  if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "$command is required on PATH. No database changes made." }
}
$jdbc = if ($env:DB_URL) { $env:DB_URL } else { 'jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416' }
if ($jdbc -notmatch '^jdbc:postgresql://(?<host>[^/:?]+)(?::(?<port>[0-9]+))?/(?<db>[^?;]+)') { throw 'DB_URL is not a supported PostgreSQL JDBC URL. No database changes made.' }
$dbHost = $Matches.host
$dbPort = if ($Matches.port) { $Matches.port } else { '5432' }
$dbName = [Uri]::UnescapeDataString($Matches.db)
if ($dbName -notmatch '^[A-Za-z0-9_.-]+$') { throw 'Unsupported database name; refusing to continue.' }

Write-Host "PR471 Supplier Master target: $($dbHost):$($dbPort) / $dbName" -ForegroundColor Cyan
if ((Read-Host "Type database name $dbName to confirm the target") -cne $dbName) { throw 'Target confirmation failed. No database changes made.' }
$dbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { Read-Host 'PostgreSQL migration-owner username' }
if ([string]::IsNullOrWhiteSpace($dbUser)) { throw 'Database username is required.' }
$secure = Read-Host 'PostgreSQL migration password' -AsSecureString
if (-not $secure -or $secure.Length -eq 0) { throw 'Password is required.' }

$backupDirectory = Join-Path $Root 'backups/PR471'
New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupFile = Join-Path $backupDirectory "$($dbName)-PR471-$stamp.dump"
$ptr = [IntPtr]::Zero
$plain = $null
$hadPassword = Test-Path Env:PGPASSWORD
$oldPassword = $env:PGPASSWORD
try {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:PGPASSWORD = $plain
  $env:PGCONNECT_TIMEOUT = '10'

  $identity = @(& psql -X -q -A -t -F '|' -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT current_database(),current_user,to_regclass('public.pharmacy_suppliers') IS NOT NULL,to_regclass('public.pharmacy_supplier_ledger') IS NOT NULL,to_regclass('public.branches') IS NOT NULL,to_regclass('public.dlm_schema_migrations') IS NOT NULL;")
  if ($LASTEXITCODE -ne 0) { throw 'Database connection or preflight query failed. No migration applied.' }
  $identity = @($identity | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
  if ($identity.Count -ne 1) { throw 'Could not verify exactly one database identity row. No migration applied.' }
  $v = @($identity[0].Split('|') | ForEach-Object { $_.Trim().ToLowerInvariant() })
  if ($v.Count -ne 6 -or $v[0] -cne $dbName.ToLowerInvariant()) { throw 'Connected database identity mismatch. No migration applied.' }
  if ($v[2] -ne 't' -or $v[3] -ne 't' -or $v[4] -ne 't' -or $v[5] -ne 't') { throw 'Required supplier, ledger, branch or migration registry table is missing. No migration applied.' }
  $alreadyApplied = & psql -X -q -A -t -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT EXISTS(SELECT 1 FROM dlm_schema_migrations WHERE version='PR471_SUPPLIER_MASTER_F134_F155');"
  if ($LASTEXITCODE -ne 0) { throw 'Could not check PR471 migration history. No migration applied.' }
  if (($alreadyApplied | Out-String).Trim() -eq 't') { throw 'PR471 Supplier Master migration is already recorded as applied. Refusing to rerun.' }

  Write-Host 'Creating a verified custom-format PostgreSQL backup before migration…' -ForegroundColor Cyan
  & pg_dump -Fc -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $backupFile
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $backupFile) -or (Get-Item -LiteralPath $backupFile).Length -lt 1024) {
    throw 'Database backup did not complete or is unexpectedly small. No migration applied.'
  }
  Write-Host "Backup created: $backupFile" -ForegroundColor Green

  Write-Warning 'Applying the additive PR471 Supplier Master migration in one PostgreSQL transaction. No database reset is performed.'
  & psql -X -v ON_ERROR_STOP=1 --single-transaction -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $Migration
  if ($LASTEXITCODE -ne 0) { throw "PR471 migration failed and the PostgreSQL transaction was rolled back. Backup retained at $backupFile." }

  & psql -X -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $Assertions
  if ($LASTEXITCODE -ne 0) { throw "PR471 migration assertions failed. Stop and inspect the database. Backup retained at $backupFile." }
  Write-Host 'PR471 Supplier Master migration applied; schema, RLS and immutable-rate assertions passed.' -ForegroundColor Green
}
finally {
  if ($hadPassword) { $env:PGPASSWORD = $oldPassword } else { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  Remove-Item Env:PGCONNECT_TIMEOUT -ErrorAction SilentlyContinue
  if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  if ($secure) { $secure.Dispose() }
  $plain = $null
}
