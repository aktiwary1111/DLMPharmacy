[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Backend = Join-Path $Root 'backend'
$mvn = Get-Command mvn.cmd -ErrorAction SilentlyContinue
if (-not $mvn) { $mvn = Get-Command mvn -ErrorAction SilentlyContinue }
if (-not $mvn) { throw 'Maven was not found in PATH. Install/configure Maven before initializing the database.' }
$psql = Get-Command psql.exe -ErrorAction SilentlyContinue
if (-not $psql) { $psql = Get-Command psql -ErrorAction SilentlyContinue }
if (-not $psql) { throw 'PostgreSQL psql was not found in PATH. Install PostgreSQL client tools before initialization.' }

$dbUrl = if ($env:DB_URL) { $env:DB_URL } else { 'jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416' }
$dbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } else { 'dlmclinicflow_pr17_app' }
if ($dbUrl -notmatch '^jdbc:postgresql://([^:/?]+)(?::([0-9]+))?/([^?]+)') { throw 'DB_URL must be a PostgreSQL JDBC URL with host, optional port, and database name.' }
$hostName = $Matches[1]; $port = if ($Matches[2]) { $Matches[2] } else { '5432' }; $database = ($Matches[3] -split '\?')[0]
if ($database -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') { throw 'The database name contains unsupported characters.' }

$securePassword = Read-Host 'Enter PostgreSQL application-role password for the empty target database' -AsSecureString
if ($null -eq $securePassword -or $securePassword.Length -eq 0) { throw 'A PostgreSQL application-role password is required. Initialization cancelled.' }
$pointer = [IntPtr]::Zero
$hadPassword = Test-Path Env:DB_PASSWORD; $previousPassword = $env:DB_PASSWORD
$hadProfile = Test-Path Env:SPRING_PROFILES_ACTIVE; $previousProfile = $env:SPRING_PROFILES_ACTIVE
try {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    $env:PGPASSWORD = $env:DB_PASSWORD
    $env:PGHOST = $hostName; $env:PGPORT = $port; $env:PGDATABASE = $database; $env:PGUSER = $dbUser
    $tableCountRaw = & $psql.Source -X -A -t -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema') AND table_type='BASE TABLE';"
    if ($LASTEXITCODE -ne 0) { throw "Could not inspect target database '$database'. Confirm it already exists and the application role can connect." }
    $tableCount = 0
    if (-not [int]::TryParse(($tableCountRaw | Out-String).Trim(), [ref]$tableCount)) { throw 'Could not parse the target database table count. Initialization refused.' }
    if ($tableCount -ne 0) { throw "Initialization refused: database '$database' already contains $tableCount user tables. This script only initializes an empty database and never resets existing data." }

    Write-Host "Verified '$database' contains zero user tables. Running the one-time PR416 schema initializer." -ForegroundColor Yellow
    $env:SPRING_PROFILES_ACTIVE = 'bootstrap'
    Push-Location $Backend
    try {
        & $mvn.Source spring-boot:run
        if ($LASTEXITCODE -ne 0) { throw "Schema initialization failed (Maven exit code $LASTEXITCODE). Inspect the first SQL error before retrying." }
    } finally { Pop-Location }
} finally {
    if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    Remove-Item Env:PGPASSWORD,Env:PGHOST,Env:PGPORT,Env:PGDATABASE,Env:PGUSER -ErrorAction SilentlyContinue
    if ($hadPassword) { $env:DB_PASSWORD = $previousPassword } else { Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue }
    if ($hadProfile) { $env:SPRING_PROFILES_ACTIVE = $previousProfile } else { Remove-Item Env:SPRING_PROFILES_ACTIVE -ErrorAction SilentlyContinue }
    $securePassword.Dispose()
}
