[CmdletBinding()]
param()

# Manual, destructive DEVELOPMENT-only utility. Never called by startup or CI.
# Uses dedicated local reset-admin credentials, never application/production credentials.
$ErrorActionPreference = 'Stop'
function Stop-Reset([string]$Message) { throw "DEVELOPMENT RESET REFUSED: $Message" }

if ($env:SPRING_PROFILES_ACTIVE -cne 'dev') { Stop-Reset 'SPRING_PROFILES_ACTIVE must be exactly dev.' }
if ($env:DLM_DATABASE_ENV -cne 'development') { Stop-Reset 'DLM_DATABASE_ENV must be exactly development.' }
if ($env:DLM_ALLOW_DEVELOPMENT_DB_RESET -cne 'true') { Stop-Reset 'Set DLM_ALLOW_DEVELOPMENT_DB_RESET=true explicitly for this operation.' }
if ([string]::IsNullOrWhiteSpace($env:DB_URL)) { Stop-Reset 'DB_URL must explicitly identify the development target.' }
if ([string]::IsNullOrWhiteSpace($env:DLM_DEV_RESET_DB_USERNAME) -or [string]::IsNullOrWhiteSpace($env:DLM_DEV_RESET_DB_PASSWORD)) {
    Stop-Reset 'Dedicated DLM_DEV_RESET_DB_USERNAME and DLM_DEV_RESET_DB_PASSWORD are required; application credentials are not accepted.'
}
if ([string]::IsNullOrWhiteSpace($env:DLM_DEV_RESET_DB_OWNER)) { Stop-Reset 'DLM_DEV_RESET_DB_OWNER must name the development application role that will own the recreated database.' }
if ($env:DLM_DEV_RESET_DB_USERNAME -eq $env:DB_USERNAME) { Stop-Reset 'The reset-admin role must be distinct from the application role.' }
if ($env:DB_URL -notmatch '^jdbc:postgresql://(localhost|127\.0\.0\.1)(?::([0-9]+))?/([A-Za-z_][A-Za-z0-9_]*)$') {
    Stop-Reset 'Only a loopback PostgreSQL JDBC URL with a simple database name is allowed.'
}
$port = if ($Matches[2]) { [int]$Matches[2] } else { 5432 }
$database = $Matches[3]
$owner = $env:DLM_DEV_RESET_DB_OWNER
$admin = $env:DLM_DEV_RESET_DB_USERNAME
if ($database -match '(?i)(prod|production|live)') { Stop-Reset "Database name '$database' looks production-like." }
if ($database -notmatch '(?i)(dev|development|local|test)') { Stop-Reset "Database name '$database' is not development/test named." }
if ($owner -notmatch '^[A-Za-z_][A-Za-z0-9_]*$' -or $admin -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') {
    Stop-Reset 'Reset admin and database owner role names must be simple PostgreSQL identifiers.'
}

$allowlist = @()
if ($env:DLM_DEVELOPMENT_DB_ALLOWLIST) {
    $allowlist = @($env:DLM_DEVELOPMENT_DB_ALLOWLIST -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
}
if ($allowlist.Count -eq 0 -or $database -cnotin $allowlist) { Stop-Reset 'Database must appear in DLM_DEVELOPMENT_DB_ALLOWLIST as an exact name.' }

$psql = Get-Command psql.exe -ErrorAction SilentlyContinue
if (-not $psql) { $psql = Get-Command psql -ErrorAction SilentlyContinue }
if (-not $psql) { Stop-Reset 'PostgreSQL psql client was not found.' }

$confirmation = Read-Host "This permanently deletes ALL data in development database '$database'. Type the exact database name to continue"
if ($confirmation -cne $database) { Stop-Reset 'Typed database confirmation did not match.' }

$env:PGHOST = '127.0.0.1'
$env:PGPORT = [string]$port
$env:PGDATABASE = 'postgres'
$env:PGUSER = $admin
$env:PGPASSWORD = $env:DLM_DEV_RESET_DB_PASSWORD
try {
    $serverCheck = & $psql.Source -X -A -t -v ON_ERROR_STOP=1 -c "SELECT inet_server_addr()::text || '|' || current_setting('server_version_num');"
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace(($serverCheck | Out-String).Trim())) {
        Stop-Reset 'Could not positively identify the local PostgreSQL server.'
    }

    $exists = & $psql.Source -X -A -t -v ON_ERROR_STOP=1 -c "SELECT 1 FROM pg_database WHERE datname = '$database';"
    if ($LASTEXITCODE -ne 0) { Stop-Reset 'Could not inspect the requested database.' }
    if (($exists | Out-String).Trim() -ne '1') { Stop-Reset "Database '$database' does not exist; refusing to create or target an unknown database." }

    $ownerExists = & $psql.Source -X -A -t -v ON_ERROR_STOP=1 -c "SELECT 1 FROM pg_roles WHERE rolname = '$owner';"
    if ($LASTEXITCODE -ne 0 -or ($ownerExists | Out-String).Trim() -ne '1') { Stop-Reset "Development database owner role '$owner' does not exist." }

    $quotedDatabase = '"' + $database + '"'
    $quotedOwner = '"' + $owner + '"'
    Write-Warning "DESTRUCTIVE OPERATION: dropping and recreating development database '$database'."

    # Each command is a separate psql invocation: DROP/CREATE DATABASE cannot run inside a transaction.
    & $psql.Source -X -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$database' AND pid <> pg_backend_pid();"
    if ($LASTEXITCODE -ne 0) { Stop-Reset 'Could not terminate sessions connected to the development database.' }

    & $psql.Source -X -v ON_ERROR_STOP=1 -c "DROP DATABASE $quotedDatabase;"
    if ($LASTEXITCODE -ne 0) { Stop-Reset 'PostgreSQL refused to drop the allowlisted development database.' }

    & $psql.Source -X -v ON_ERROR_STOP=1 -c "CREATE DATABASE $quotedDatabase OWNER $quotedOwner ENCODING 'UTF8';"
    if ($LASTEXITCODE -ne 0) { Stop-Reset 'PostgreSQL failed to recreate the development database.' }

    Write-Host "Development database '$database' was recreated with owner '$owner'. Apply the reviewed development schema/migrations next." -ForegroundColor Green
}
finally {
    Remove-Item Env:PGHOST,Env:PGPORT,Env:PGDATABASE,Env:PGUSER,Env:PGPASSWORD -ErrorAction SilentlyContinue
}
