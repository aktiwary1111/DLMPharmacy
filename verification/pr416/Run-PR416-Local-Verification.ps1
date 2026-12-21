[CmdletBinding()]
param(
    [string]$HostName = '127.0.0.1',
    [int]$Port = 5433,
    [string]$AdminUser = 'postgres',
    [string]$MaintenanceDatabase = 'postgres'
)
$ErrorActionPreference = 'Stop'
$schemaFile = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\backend\src\main\resources\db\pr416-clean-branch-schema.sql'))
$assertFile = Join-Path $PSScriptRoot 'assert-clean-bootstrap.sql'
$branchRlsFile = Join-Path $PSScriptRoot 'assert-branch-rls.sql'
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$database = "dlm_pharmacy_pr416_verify_$stamp"
$logFile = Join-Path $logDir "verification-$stamp.log"
$psqlSchemaFile = Join-Path $env:TEMP "dlm-pr471-bootstrap-$stamp.sql"

function Write-Log([string]$Message) {
    $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message"
    Write-Host $line
    Add-Content -LiteralPath $logFile -Value $line
}
function Invoke-Psql([string[]]$Arguments, [string]$Description) {
    Write-Log $Description
    & psql @Arguments 2>&1 | Tee-Object -FilePath $logFile -Append
    if ($LASTEXITCODE -ne 0) { throw "$Description failed (psql exit $LASTEXITCODE). See $logFile" }
}

if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
    throw 'PostgreSQL client psql was not found. Install PostgreSQL command-line tools and rerun this script.'
}
if (-not (Test-Path $schemaFile)) { throw "Canonical bootstrap schema not found: $schemaFile" }
if (-not (Test-Path $assertFile)) { throw "Assertion SQL not found: $assertFile" }
if (-not (Test-Path $branchRlsFile)) { throw "Branch RLS assertion SQL not found: $branchRlsFile" }

Write-Host "PR471 business/branch bootstrap verification"
Write-Host "Server: $HostName`:$Port | Admin user: $AdminUser"
Write-Host "A NEW disposable database will be created: $database"
Write-Host 'The script will NOT connect to or modify your configured application database (legacy or PR471 target).'
$confirmation = Read-Host 'Type CREATE to continue'
if ($confirmation -cne 'CREATE') { throw 'Cancelled; no database was created.' }
$secure = Read-Host "Password for PostgreSQL user '$AdminUser' (input hidden)" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
$oldPgPassword = $env:PGPASSWORD
try {
    $env:PGPASSWORD = $plain
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $ptr = [IntPtr]::Zero
    $plain = $null

    $common = @('-X','-h',$HostName,'-p',"$Port",'-U',$AdminUser,'-d',$MaintenanceDatabase,'-v','ON_ERROR_STOP=1')
    $schemaSql = Get-Content -LiteralPath $schemaFile -Raw
    $schemaSql = $schemaSql -replace '@@', ";`r`n"
    [IO.File]::WriteAllText($psqlSchemaFile, $schemaSql, [Text.UTF8Encoding]::new($false))
    Invoke-Psql ($common + @('-c', "CREATE DATABASE `"$database`"")) "Creating disposable database $database"
    $target = @('-X','-h',$HostName,'-p',"$Port",'-U',$AdminUser,'-d',$database,'-v','ON_ERROR_STOP=1')
    Invoke-Psql ($target + @('-f',$psqlSchemaFile)) 'Applying the actual Spring Boot fresh-install bootstrap schema'
    Invoke-Psql ($target + @('-f',$assertFile)) 'Running schema integrity and clean-bootstrap assertions'
    $roleExists = & psql @common -tA -c 'SELECT 1 FROM pg_roles WHERE rolname=''dlmclinicflow_pr17_app'''
    if ($LASTEXITCODE -ne 0) { throw 'Could not inspect PostgreSQL test role' }
    if ([string]$roleExists -ne '1') { Invoke-Psql ($common + @('-c','CREATE ROLE dlmclinicflow_pr17_app NOLOGIN')) 'Creating the non-login application test role' }
    Invoke-Psql ($target + @('-c','GRANT USAGE ON SCHEMA public TO dlmclinicflow_pr17_app; GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO dlmclinicflow_pr17_app; GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO dlmclinicflow_pr17_app;') ) 'Granting the app role test privileges'
    Invoke-Psql ($target + @('-f',$branchRlsFile)) 'Running active-branch RLS and cross-branch foreign-key assertions as the non-superuser app role'

    Write-Log "SUCCESS: canonical bootstrap schema and SQL assertions passed in disposable database $database."
    Write-Log 'Database is intentionally retained for optional Spring/API smoke tests; drop it manually only after reviewing the logs.'
    Write-Host "`nVerification complete. Log: $logFile"
    Write-Host "Disposable database retained: $database"
} catch {
    Write-Log "FAILED: $($_.Exception.Message)"
    Write-Host "`nVerification failed. Log: $logFile"
    throw
} finally {
    if ($null -ne $ptr -and $ptr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
    if (Test-Path $psqlSchemaFile) { Remove-Item -LiteralPath $psqlSchemaFile -Force }
    $env:PGPASSWORD = $oldPgPassword
    $secure = $null; $plain = $null
}
