[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Backend = Join-Path $Root 'backend'
$mvn = Get-Command mvn.cmd -ErrorAction SilentlyContinue
if (-not $mvn) { $mvn = Get-Command mvn -ErrorAction SilentlyContinue }
if (-not $mvn) { throw 'Maven was not found in PATH. Install/configure Maven, then run this launcher again.' }

Write-Host 'DLM Pharmacy - normal startup (existing database and schema only)' -ForegroundColor Cyan
Write-Host 'This launcher never creates databases/roles or initializes/resets schema.' -ForegroundColor Yellow
$securePassword = Read-Host 'Enter PostgreSQL application-role password' -AsSecureString
if ($null -eq $securePassword -or $securePassword.Length -eq 0) { throw 'A PostgreSQL application-role password is required. Startup cancelled.' }
$pointer = [IntPtr]::Zero
$hadPassword = Test-Path Env:DB_PASSWORD; $previousPassword = $env:DB_PASSWORD
$hadProfile = Test-Path Env:SPRING_PROFILES_ACTIVE; $previousProfile = $env:SPRING_PROFILES_ACTIVE
try {
    if ($hadProfile -and $previousProfile -match '(^|,)bootstrap(,|$)') { throw 'The bootstrap profile is not permitted by the normal launcher. Use INITIALIZE-EMPTY-PR416-DATABASE.ps1 only for an empty database.' }
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if (-not $env:DB_URL) { $env:DB_URL = 'jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416' }
    if (-not $env:DB_USERNAME) { $env:DB_USERNAME = 'dlmclinicflow_pr17_app' }
    Remove-Item Env:SPRING_PROFILES_ACTIVE -ErrorAction SilentlyContinue
    Push-Location $Backend
    try {
        & $mvn.Source spring-boot:run
        if ($LASTEXITCODE -ne 0) { throw "Backend startup failed (Maven exit code $LASTEXITCODE). Confirm the existing schema is compatible; no schema initializer ran." }
    } finally { Pop-Location }
} finally {
    if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    if ($hadPassword) { $env:DB_PASSWORD = $previousPassword } else { Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue }
    if ($hadProfile) { $env:SPRING_PROFILES_ACTIVE = $previousProfile }
    $securePassword.Dispose()
}
