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
$tunnelProcess = $null
$smtpPassword = $null
try {
    if (-not (Test-Path $secretPath)) { throw "Encrypted Gmail App Password file not found. Run Install-DlmPharmacyEmail.ps1 again." }
    if (-not (Test-Path $backendDir)) { throw "Backend directory not found: $backendDir" }
    if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) { throw "Maven is not on PATH for this Windows user." }

    # Reuse datasource defaults already maintained in application.yml.
    # Explicit Process/User/Machine environment values take precedence.
    $applicationYml = Join-Path $backendDir "src\main\resources\application.yml"
    if (-not (Test-Path $applicationYml)) { throw "Datasource configuration file not found: $applicationYml" }
    $yamlText = [System.IO.File]::ReadAllText($applicationYml, [System.Text.Encoding]::UTF8)
    function Set-DatabaseSettingFromYamlDefault([string]$name, [string]$yamlProperty) {
        $existing = [Environment]::GetEnvironmentVariable($name, "Process")
        if (-not $existing) { $existing = [Environment]::GetEnvironmentVariable($name, "User") }
        if (-not $existing) { $existing = [Environment]::GetEnvironmentVariable($name, "Machine") }
        if ($existing) { Set-Item -Path ("Env:" + $name) -Value $existing; return }
        $placeholder = [regex]::Escape('$' + '{' + $name + ':') + '([^}]+)\}'
        $pattern = "(?m)^\s*" + [regex]::Escape($yamlProperty) + ":\s*" + $placeholder + "\s*$"
        $match = [regex]::Match($yamlText, $pattern)
        if (-not $match.Success) { throw "No $name environment value or matching default was found in application.yml." }
        Set-Item -Path ("Env:" + $name) -Value $match.Groups[1].Value.Trim()
    }
    Set-DatabaseSettingFromYamlDefault "DB_URL" "url"
    Set-DatabaseSettingFromYamlDefault "DB_USERNAME" "username"
    Set-DatabaseSettingFromYamlDefault "DB_PASSWORD" "password"

    # Cloudflare Quick Tunnel terminates public HTTPS and forwards to this loopback origin.
    # The application trusts only the local connector socket, never arbitrary forwarded headers.
    $cloudflared = (Get-Command cloudflared.exe -ErrorAction SilentlyContinue).Source
    if (-not $cloudflared) { $cloudflared = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source }
    $programFilesX86 = [Environment]::GetEnvironmentVariable("ProgramFiles(x86)")
    $cloudflaredCandidates = @(
        (Join-Path $PSScriptRoot "cloudflared.exe"),
        (Join-Path $HOME "Downloads\cloudflared.exe"),
        (Join-Path $HOME "Desktop\cloudflared.exe"),
        (Join-Path $env:ProgramFiles "cloudflared\cloudflared.exe"),
        (Join-Path $programFilesX86 "cloudflared\cloudflared.exe"),
        (Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe")
    ) | Where-Object { $_ -and (Test-Path $_) }
    if (-not $cloudflared -and $cloudflaredCandidates.Count -gt 0) { $cloudflared = $cloudflaredCandidates[0] }
    if (-not $cloudflared) { throw "cloudflared.exe was not found in PATH, Downloads, Desktop, or standard install folders. Put cloudflared.exe in deployment\windows and retry." }

    $tunnelOut = Join-Path $logDir "cloudflared.stdout.log"
    $tunnelErr = Join-Path $logDir "cloudflared.stderr.log"
    Set-Content -Path $tunnelOut -Value "" -Encoding UTF8
    Set-Content -Path $tunnelErr -Value "" -Encoding UTF8

    # Keep cloudflared output in PowerShell job streams. This avoids reading
    # redirected files while the native process holds them open.
    $tunnelJob = Start-Job -ScriptBlock {
        param([string]$Executable)
        try {
            & $Executable tunnel --no-autoupdate --url http://127.0.0.1:8081 2>&1
            $code = $LASTEXITCODE
            if ($code -ne 0) { Write-Output "CLOUDFLARED_EXIT_CODE=$code" }
        }
        catch {
            Write-Output ("CLOUDFLARED_EXCEPTION=" + $_.Exception.Message)
            throw
        }
    } -ArgumentList $cloudflared

    $publicOrigin = $null
    $cloudflaredExited = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        Start-Sleep -Seconds 1
        $outputLines = @(Receive-Job -Job $tunnelJob -ErrorAction SilentlyContinue)
        foreach ($outputLine in $outputLines) {
            $line = $outputLine.ToString()
            Add-Content -Path $tunnelErr -Value $line
            $urlMatch = [regex]::Match($line, "https://[a-z0-9-]+\.trycloudflare\.com")
            if ($urlMatch.Success) { $publicOrigin = $urlMatch.Value }
        }
        if ($publicOrigin) { break }
        if ($tunnelJob.State -in @("Completed","Failed","Stopped")) { $cloudflaredExited = $true; break }
    }
    if (-not $publicOrigin) {
        $remainingLines = @(Receive-Job -Job $tunnelJob -ErrorAction SilentlyContinue)
        foreach ($outputLine in $remainingLines) { Add-Content -Path $tunnelErr -Value $outputLine.ToString() }
        $jobReason = $tunnelJob.ChildJobs[0].JobStateInfo.Reason
        $diagnostic = Get-Content -Path $tunnelErr -Raw -ErrorAction SilentlyContinue
        if (-not $diagnostic -and $jobReason) { $diagnostic = $jobReason.Message }
        if (-not $diagnostic) { $diagnostic = "Cloudflared produced no diagnostic output; job state: $($tunnelJob.State)." }
        if ($cloudflaredExited) { throw "Cloudflare Tunnel exited before issuing a public URL. $diagnostic" }
        throw "Cloudflare Quick Tunnel did not issue a URL within 60 seconds. $diagnostic"
    }
    # Derived from the actual tunnel topology and the URL issued for this run.
    $env:DLM_TRUSTED_PROXY_PATTERN = "127\.0\.0\.1"
    $env:DLM_TRUSTED_PROXY_ADDRESSES = "127.0.0.1"
    $env:DLM_CORS_ALLOWED_ORIGINS = $publicOrigin
    $env:DLM_BILL_EMAIL_SENDER = [Environment]::GetEnvironmentVariable("DLM_BILL_EMAIL_SENDER", "User")
    $env:DLM_BILL_EMAIL_SMTP_HOST = "smtp.gmail.com"
    $env:DLM_BILL_EMAIL_SMTP_PORT = "587"
    $env:DLM_BILL_EMAIL_SMTP_STARTTLS = "true"
    $env:DLM_BILL_EMAIL_SMTP_SSL = "false"
    $encryptedPassword = [System.IO.File]::ReadAllText($secretPath, [System.Text.Encoding]::UTF8).Trim()
    $securePassword = ConvertTo-SecureString -String $encryptedPassword
    $smtpPassword = [System.Net.NetworkCredential]::new("", $securePassword).Password
    $env:DLM_BILL_EMAIL_SMTP_PASSWORD = $smtpPassword
    $env:SPRING_PROFILES_ACTIVE = "prod"
    if (-not $env:DLM_BILL_EMAIL_SENDER) { throw "DLM_BILL_EMAIL_SENDER is not configured for this Windows user." }

    "[$(Get-Date -Format o)] Starting DLM Pharmacy backend with prod profile; public HTTPS origin: $publicOrigin" | Add-Content -Path $logPath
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
    if ($tunnelJob) { Stop-Job -Job $tunnelJob -ErrorAction SilentlyContinue; Remove-Job -Job $tunnelJob -Force -ErrorAction SilentlyContinue }
    if ($tunnelProcess -and -not $tunnelProcess.HasExited) { Stop-Process -Id $tunnelProcess.Id -Force -ErrorAction SilentlyContinue }
}
