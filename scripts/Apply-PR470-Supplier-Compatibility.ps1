[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Migration = Join-Path $Root 'backend/src/main/resources/db/migrations/PR470_SUPPLIER_SCHEMA_COMPATIBILITY.sql'
if (-not (Test-Path -LiteralPath $Migration)) { throw 'Supplier compatibility SQL is missing. No database changes made.' }
foreach ($tool in @('psql','pg_dump')) { if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is required on PATH. No database changes made." } }

$jdbc = if ($env:DB_URL) { $env:DB_URL } else { 'jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416' }
if ($jdbc -notmatch '^jdbc:postgresql://(?<host>[^/:?]+)(?::(?<port>[0-9]+))?/(?<db>[^?;]+)') { throw 'DB_URL is not a supported PostgreSQL JDBC URL. No database changes made.' }
$dbHost = $Matches.host
$dbPort = if ($Matches.port) { $Matches.port } else { '5432' }
$dbName = [Uri]::UnescapeDataString($Matches.db)
if ($dbName -notmatch '^[A-Za-z0-9_.-]+$') { throw 'Unsupported database name; refusing to continue.' }
Write-Host "PR470 supplier compatibility target: $($dbHost):$($dbPort) / $dbName" -ForegroundColor Cyan
if ((Read-Host "Type database name $dbName to confirm the target") -cne $dbName) { throw 'Target confirmation failed. No database changes made.' }

$dbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { Read-Host 'PostgreSQL migration-owner username' }
if ([string]::IsNullOrWhiteSpace($dbUser)) { throw 'Database username is required.' }
$secure = Read-Host 'PostgreSQL migration password' -AsSecureString
if (-not $secure -or $secure.Length -eq 0) { throw 'Password is required.' }
$ptr=[IntPtr]::Zero; $plain=$null; $hadPassword=Test-Path Env:PGPASSWORD; $oldPassword=$env:PGPASSWORD
try {
  $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  $plain=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $env:PGPASSWORD=$plain; $env:PGCONNECT_TIMEOUT='10'
  $identity=@(& psql -X -q -A -t -F '|' -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT current_database(),current_user,COALESCE((SELECT rolsuper FROM pg_roles WHERE rolname=current_user),false),COALESCE((SELECT pg_get_userbyid(c.relowner)=current_user FROM pg_class c WHERE c.oid=to_regclass('public.pharmacy_suppliers')),false),to_regclass('public.pharmacy_suppliers') IS NOT NULL,to_regclass('public.dlm_schema_migrations') IS NOT NULL;")
  if($LASTEXITCODE -ne 0){throw 'Database identity/preflight failed. No migration applied.'}
  $identity=@($identity|Where-Object{-not [string]::IsNullOrWhiteSpace($_)})
  if($identity.Count -ne 1){throw 'Could not verify exactly one database identity row. No migration applied.'}
  $v=@($identity[0].Split('|')|ForEach-Object{$_.Trim().ToLowerInvariant()})
  if($v.Count -ne 6 -or $v[0] -cne $dbName.ToLowerInvariant() -or $v[4] -ne 't' -or $v[5] -ne 't'){throw 'Target identity or required supplier/schema-marker tables do not match. No migration applied.'}
  if($v[2] -ne 't' -and $v[3] -ne 't'){throw 'Migration role must own pharmacy_suppliers or be a superuser. No migration applied.'}
  $missing=& psql -X -q -A -t -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='pharmacy_suppliers' AND column_name IN ('alternate_number','country');"
  if($LASTEXITCODE -ne 0){throw 'Could not inspect supplier columns. No migration applied.'}
  $marker=& psql -X -q -A -t -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT EXISTS(SELECT 1 FROM dlm_schema_migrations WHERE version='PR470_SUPPLIER_COMPAT' AND status='APPLIED');"
  if($LASTEXITCODE -ne 0){throw 'Could not inspect migration marker. No migration applied.'}
  if(($missing|Out-String).Trim() -eq '2' -and ($marker|Out-String).Trim() -eq 't'){Write-Host 'Supplier compatibility schema is already applied and verified. No changes made.' -ForegroundColor Green; exit 0}

  $backupDir=Join-Path $Root 'backups'
  New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
  $stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
  $backup=Join-Path $backupDir "pre-PR470-supplier-compat-$dbName-$stamp.dump"
  Write-Host "Creating verified pre-change backup: $backup" -ForegroundColor Cyan
  & pg_dump -Fc -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $backup
  if($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $backup) -or (Get-Item -LiteralPath $backup).Length -lt 1024){throw 'Database backup failed or is unexpectedly small. No schema changes applied.'}
  & pg_restore -l $backup *> $null
  if($LASTEXITCODE -ne 0){throw 'Backup archive verification failed. No schema changes applied.'}
  Write-Host "Backup verified. Applying additive supplier compatibility patch to $dbName." -ForegroundColor Green
  & psql -X -v ON_ERROR_STOP=1 --single-transaction -h $dbHost -p $dbPort -U $dbUser -d $dbName -f $Migration
  if($LASTEXITCODE -ne 0){throw 'Supplier compatibility migration failed and transaction was rolled back. Inspect before retrying.'}
  $verify=& psql -X -q -A -t -v ON_ERROR_STOP=1 -h $dbHost -p $dbPort -U $dbUser -d $dbName -c "SELECT (SELECT count(*)=2 FROM information_schema.columns WHERE table_schema='public' AND table_name='pharmacy_suppliers' AND column_name IN ('alternate_number','country')) AND EXISTS(SELECT 1 FROM dlm_schema_migrations WHERE version='PR470_SUPPLIER_COMPAT' AND status='APPLIED');"
  if($LASTEXITCODE -ne 0 -or ($verify|Out-String).Trim() -ne 't'){throw 'Post-migration verification failed. Stop and inspect the database.'}
  Write-Host "PR470 supplier schema compatibility applied and verified. Existing supplier data preserved. Backup: $backup" -ForegroundColor Green
}
finally {
  if($hadPassword){$env:PGPASSWORD=$oldPassword}else{Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue}
  Remove-Item Env:PGCONNECT_TIMEOUT -ErrorAction SilentlyContinue
  if($ptr -ne [IntPtr]::Zero){[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)}
  if($secure){$secure.Dispose()}
  $plain=$null
}
