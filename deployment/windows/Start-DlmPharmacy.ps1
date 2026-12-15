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
    if (-not (Test-Path $secretPath)) { throw "Encrypted Gmail App Password file not found. Run Install-DlmPharmacyEmail.ps1 again." }
    if (-not (Test-Path $backendDir)) { throw "Backend directory not found: $backendDir" }
    if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) { throw "Maven is not on PATH for this Windows user." }

    # Reuse the datasource defaults already maintained in application.yml.
    # Explicit Process/User/Machine environment values take precedence.
    $applicationYml = Join-Path $backendDir "src\main\resources\application.yml"
    if (-not (Test-Path $applicationYml)) { throw "Datasource configuration file not found: $applicationYml" }
    $yamlText = [System.IO.File]::ReadAllText($applicationYml, [System.Text.Encoding]::UTF8)
    function Set-DatabaseSettingFromYamlDefault([string]$name, [string]$yamlProperty) {
        $existing = [Environment]::GetEnvironmentVariable($name, "Process")
        if (-not $existing) { $existing = [Environment]::GetEnvironmentVariable($name, "User") }
        if (-not $existing) { $existing = [Environment]::GetEnvironmentVariable($name, "Machine") }
        if ($existing) {
            Set-Item -Path ("Env:" + $name) -Value $existing
            return
        }
        $pattern = "(?m)^\s*" + [regex]::Escape($yamlProperty) + ":\s*\$\{" + [regex]::Escape($name) + ":([^}]+)\}\s*$"
        $match = [regex]::Match($yamlText, $pattern)
        if (-not $match.Success) {
            throw "No $name environment value or matching default was found in application.yml."
        }
        Set-Item -Path ("Env:" + $name) -Value $match.Groups[1].Value.Trim()
    }
    Set-DatabaseSettingFromYamlDefault "DB_URL" "url"
    Set-DatabaseSettingFromYamlDefault "DB_USERNAME" "username"
    Set-DatabaseSettingFromYamlDefault "DB_PASSWORD" "password"

    $required = @("DLM_TRUSTED_PROXY_PATTERN", "DLM_TRUSTED_PROXY_ADDRESSES", "DLM_CORS_ALLOWED_ORIGINS")
    $missing = @($required | Where-Object {
        -not [Environment]::GetEnvironmentVariable($_, "User") -and
        -not [Environment]::GetEnvironmentVariable($_, "Machine") -and
        -not [Environment]::GetEnvironmentVariable($_, "Process")
    })
    if ($missing.Count -gt 0) {
        throw ("Missing required production environment variable names: " + ($missing -join ", ") + ". Database settings now come from application.yml; only proxy/CORS settings still need deployment configuration.")
    }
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
    $env:DB_URL = $null
    $env:DB_USERNAME = $null
    $env:DB_PASSWORD = $null
    $smtpPassword = $null
}
