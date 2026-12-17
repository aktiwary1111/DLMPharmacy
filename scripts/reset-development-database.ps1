[CmdletBinding()]
param()

# Manual, destructive DEVELOPMENT-only utility. Never called by startup or CI.
$ErrorActionPreference = 'Stop'
function Stop-Reset([string]$Message) { throw "DEVELOPMENT RESET REFUSED: $Message" }

if ($env:SPRING_PROFILES_ACTIVE -cne 'dev') { Stop-Reset 'SPRING_PROFILES_ACTIVE must be exactly dev.' }
if ($env:DLM_DATABASE_ENV -cne 'development') { Stop-Reset 'DLM_DATABASE_ENV must be exactly development.' }
if ($env:DLM_ALLOW_DEVELOPMENT_DB_RESET -cne 'true') { Stop-Reset 'Set DLM_ALLOW_DEVELOPMENT_DB_RESET=true explicitly for this operation.' }
if ([string]::IsNullOrWhiteSpace($env:DB_URL) -or [string]::IsNullOrWhiteSpace($env:DB_USERNAME) -or [string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) {
    Stop-Reset 'DB_URL, DB_USERNAME and DB_PASSWORD must all be explicitly set.'
}
if ($env:DB_URL -notmatch '^jdbc:postgresql://(localhost|127\.0\.0\.1)(?::([0-9]+))?/([A-Za-z_][A-Za-z0-9_]*)$') {
    Stop-Reset 'Only a loopback PostgreSQL JDBC URL with a simple database name is allowed.'
}
$port = if ($Matches[2]) { [int]$Matches[2] } else { 5432 }
$database = $Matches[3]
if ($database -match '(?i)(prod|production|live)') { Stop-Reset "Database name '$database' looks production-like." }
if ($database -notmatch '(?i)(dev|development|local|test)') { Stop-Reset "Database name '$database' is not development/test named." }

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
$env:PGUSER = $env:DB_USERNAME
$env:PGPASSWORD = $env:DB_PASSWORD
try {
    $serverCheck = & $psql.Source -X -A -t -v ON_ERROR_STOP=1 -c "SELECT inet_server_addr()::text || '|' || current_setting('server_version_num');"
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace(($serverCheck | Out-String).Trim())) {
        Stop-Reset 'Could not positively identify the local PostgreSQL server.'
    }
    $exists = & $psql.Source -X -A -t -v ON_ERROR_STOP=1 -c "SELECT 1 FROM pg_database WHERE datname = '$database';"
    if ($LASTEXITCODE -ne 0) { Stop-Reset 'Could not inspect the requested database.' }
    if (($exists | Out-String).Trim() -ne '1') { Stop-Reset "Database '$database' does not exist; refusing to create or target an unknown database." }

    Write-Warning "DESTRUCTIVE OPERATION: dropping and recreating '$database'."
    $quoted = '"' + $database.Replace('"','""') + '"'
    $sql = "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$database' AND pid <> pg_backend_pid(); DROP DATABASE $quoted; CREATE DATABASE $quoted;"
    & $psql.Source -X -v ON_ERROR_STOP=1 -c $sql
    if ($LASTEXITCODE -ne 0) { Stop-Reset 'PostgreSQL drop/recreate operation failed.' }
    Write-Host "Development database '$database' was recreated. Apply the reviewed development schema/migrations next." -ForegroundColor Green
}
finally {
    Remove-Item Env:PGHOST,Env:PGPORT,Env:PGDATABASE,Env:PGUSER,Env:PGPASSWORD -ErrorAction SilentlyContinue
}
