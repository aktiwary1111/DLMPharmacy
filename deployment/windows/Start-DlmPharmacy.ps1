[CmdletBinding()]
param()
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$backendDir = Join-Path $repoRoot "backend"
$secretPath = [Environment]::GetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_PASSWORD_FILE", "User")
if (-not $secretPath) { $secretPath = Join-Path $env:LOCALAPPDATA "DLMPharmacy\secrets\gmail-app-password.dpapi" }
$logDir = Join-Path $env:LOCALAPPDATA "DLMPharmacy\logs"
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$logPath = Join-Path $logDir "backend-startup.log"
$smtpPassword = $null
$dbPassword = $null
try {
    $required = @("DB_URL", "DB_USERNAME", "DB_PASSWORD", "DLM_TRUSTED_PROXY_PATTERN", "DLM_TRUSTED_PROXY_ADDRESSES", "DLM_CORS_ALLOWED_ORIGINS")
    $missing = @($required | Where-Object {
        -not [Environment]::GetEnvironmentVariable($_, "User") -and
        -not [Environment]::GetEnvironmentVariable($_, "Machine") -and
        -not [Environment]::GetEnvironmentVariable($_, "Process")
    })
    if ($missing.Count -gt 0) {
        throw ("Missing required production environment variable names: " + ($missing -join ", ") + ". Configure them for Windows; this email installer does not create DB/proxy/CORS settings.")
    }
    if (-not (Test-Path $secretPath)) { throw "Encrypted Gmail App Password file not found. Run Install-DlmPharmacyEmail.ps1 again." }
    $dbSecretPath = Join-Path $env:LOCALAPPDATA "DLMPharmacy\secrets\postgres-db-password.dpapi"
    if (-not (Test-Path $dbSecretPath)) { throw "Encrypted PostgreSQL password file not found. Run Configure-DlmPharmacy.cmd first." }
    if (-not (Test-Path $backendDir)) { throw "Backend directory not found: $backendDir" }
    if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) { throw "Maven is not on PATH for this Windows user." }
    $encryptedDbPassword = [System.IO.File]::ReadAllText($dbSecretPath, [System.Text.Encoding]::UTF8).Trim()
    $secureDbPassword = ConvertTo-SecureString -String $encryptedDbPassword
    $dbPassword = [System.Net.NetworkCredential]::new("", $secureDbPassword).Password
    $env:DB_URL = [Environment]::GetEnvironmentVariable("DB_URL", "User")
    $env:DB_USERNAME = [Environment]::GetEnvironmentVariable("DB_USERNAME", "User")
    $env:DB_PASSWORD = $dbPassword
    $encryptedPassword = [System.IO.File]::ReadAllText($secretPath, [System.Text.Encoding]::UTF8).Trim()
    $securePassword = ConvertTo-SecureString -String $encryptedPassword
    $smtpPassword = [System.Net.NetworkCredential]::new("", $securePassword).Password
    $env:DLM_BILL_EMAIL_SENDER = [Environment]::GetEnvironmentVariable("DLM_BILL_EMAIL_SENDER", "User")
    $env:DLM_BILL_EMAIL_SMTP_HOST = "smtp.gmail.com"
    $env:DLM_BILL_EMAIL_SMTP_PORT = "587"
    $env:DLM_BILL_EMAIL_SMTP_STARTTLS = "true"
    $env:DLM_BILL_EMAIL_SMTP_SSL = "false"
    $env:DLM_BILL_EMAIL_SMTP_PASSWORD = $smtpPassword
    $env:SPRING_PROFILES_ACTIVE = "prod"
    if (-not $env:DLM_BILL_EMAIL_SENDER) { throw "DLM_BILL_EMAIL_SENDER is not configured for this Windows user." }
    "[$(Get-Date -Format o)] Starting DLM Pharmacy backend with prod profile." | Add-Content -Path $logPath
    Set-Location $backendDir
    & mvn -Dspring-boot.run.profiles=prod spring-boot:run 2>&1 | ForEach-Object {
        $line = $_.ToString()
        if ($smtpPassword) { $line = $line.Replace($smtpPassword, "[REDACTED]") }
        Add-Content -Path $logPath -Value $line
    }
    if ($LASTEXITCODE -ne 0) { throw "Maven/Spring Boot exited with code $LASTEXITCODE. See startup log." }
}
catch {
    $safeMessage = $_.Exception.Message
    if ($smtpPassword) { $safeMessage = $safeMessage.Replace($smtpPassword, "[REDACTED]") }
    "[$(Get-Date -Format o)] STARTUP ERROR: $safeMessage" | Add-Content -Path $logPath
    exit 1
}
finally {
    $env:DLM_BILL_EMAIL_SMTP_PASSWORD = $null
    $env:DB_PASSWORD = $null
    $smtpPassword = $null
    $dbPassword = $null
}
