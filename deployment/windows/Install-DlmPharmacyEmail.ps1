[CmdletBinding()]
param([string]$SenderEmail = "aktiwary1111@gmail.com")
$ErrorActionPreference = "Stop"
if (-not $env:LOCALAPPDATA) { throw "LOCALAPPDATA is unavailable. Run from the target Windows account." }
if ($SenderEmail -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') { throw "Invalid sender email." }
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$startScript = Join-Path $PSScriptRoot "Start-DlmPharmacy.ps1"
if (-not (Test-Path $startScript)) { throw "Missing startup script: $startScript" }
$secretDir = Join-Path $env:LOCALAPPDATA "DLMPharmacy\secrets"
New-Item -ItemType Directory -Path $secretDir -Force | Out-Null
$secretPath = Join-Path $secretDir "gmail-app-password.dpapi"
$securePassword = Read-Host "Enter the Google App Password for $SenderEmail" -AsSecureString
if ($securePassword.Length -lt 12) { throw "App Password input appears incomplete. Nothing was saved." }
$encryptedPassword = ConvertFrom-SecureString -SecureString $securePassword
[System.IO.File]::WriteAllText($secretPath, $encryptedPassword, [System.Text.Encoding]::UTF8)
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$acl = Get-Acl $secretDir
$acl.SetAccessRuleProtection($true, $false)
foreach ($rule in @($acl.Access)) { [void]$acl.RemoveAccessRule($rule) }
$inheritance = [System.Security.AccessControl.InheritanceFlags]"ContainerInherit, ObjectInherit"
$propagation = [System.Security.AccessControl.PropagationFlags]::None
$allow = [System.Security.AccessControl.AccessControlType]::Allow
$userRule = New-Object System.Security.AccessControl.FileSystemAccessRule($identity, "FullControl", $inheritance, $propagation, $allow)
$systemRule = New-Object System.Security.AccessControl.FileSystemAccessRule("SYSTEM", "FullControl", $inheritance, $propagation, $allow)
$acl.AddAccessRule($userRule)
$acl.AddAccessRule($systemRule)
Set-Acl -Path $secretDir -AclObject $acl

# Apply a file-specific protected ACL rather than reusing directory inheritance flags.
$fileAcl = Get-Acl $secretPath
$fileAcl.SetAccessRuleProtection($true, $false)
foreach ($rule in @($fileAcl.Access)) { [void]$fileAcl.RemoveAccessRule($rule) }
$fileUserRule = New-Object System.Security.AccessControl.FileSystemAccessRule($identity, "FullControl", $allow)
$fileSystemRule = New-Object System.Security.AccessControl.FileSystemAccessRule("SYSTEM", "FullControl", $allow)
$fileAcl.AddAccessRule($fileUserRule)
$fileAcl.AddAccessRule($fileSystemRule)
Set-Acl -Path $secretPath -AclObject $fileAcl
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SENDER", $SenderEmail, "User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_HOST", "smtp.gmail.com", "User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_PORT", "587", "User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_STARTTLS", "true", "User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_SSL", "false", "User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_PASSWORD_FILE", $secretPath, "User")
$taskName = "DLM Pharmacy Backend"
$powerShell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $startScript + '"'
$action = New-ScheduledTaskAction -Execute $powerShell -Argument $arguments -WorkingDirectory $repoRoot
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 2) -ExecutionTimeLimit ([TimeSpan]::Zero)
$task = New-ScheduledTask -Action $action -Trigger $trigger -Principal $principal -Settings $settings
Register-ScheduledTask -TaskName $taskName -InputObject $task -Force | Out-Null
Write-Host "Persistent Gmail SMTP saved for $SenderEmail."
Write-Host "Secret encrypted with Windows DPAPI under $secretDir; it is not stored in Git or plaintext environment variables."
Write-Host "Scheduled task '$taskName' will start the backend when this Windows user signs in."
Write-Host "The startup task will discover the Cloudflare Quick Tunnel URL and configure proxy/CORS settings automatically."
