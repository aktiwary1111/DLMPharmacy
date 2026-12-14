[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) {
    throw "Maven (mvn) was not found on PATH. Install/configure Maven, then run this script again."
}

if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) {
    throw "DB_PASSWORD is required. Use scripts/START-PR416-CLEAN.ps1 for a secure password prompt, or inject DB_PASSWORD through your environment/secret manager."
}
if ($env:SPRING_PROFILES_ACTIVE -match '(^|,)bootstrap(,|$)') {
    throw "The bootstrap profile is not permitted by this normal launcher. Use scripts/INITIALIZE-EMPTY-PR416-DATABASE.ps1 only for an empty database."
}

Write-Host "Starting DLM Pharmacy against an existing database and schema. SQL initialization is disabled."
& mvn spring-boot:run
if ($LASTEXITCODE -ne 0) {
    throw "Backend startup failed (Maven exit code $LASTEXITCODE). Review the first database/application error above."
}
