[CmdletBinding()]
param(
 [string]$SenderEmail="aktiwary1111@gmail.com",
 [ValidateSet("OFFLINE","ONLINE","BOTH")][string]$Mode="BOTH",
 [switch]$RotateGmailPassword,
 [string]$PublicHostname,
 [string]$CloudflareTunnelName,
 [string]$CloudflareCredentialsFile,
 [string]$LanDnsNames,
 [string]$LanIpAddresses
)
$ErrorActionPreference="Stop"
if(-not $env:LOCALAPPDATA){throw "LOCALAPPDATA is unavailable. Run from the target Windows account."}
if($SenderEmail -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$'){throw "Invalid sender email."}
if(-not $PSBoundParameters.ContainsKey("Mode")){
 Write-Host ""
 Write-Host "DLM Pharmacy startup mode"
 Write-Host "  1. BOTH    - local HTTPS + Cloudflare remote access (recommended)"
 Write-Host "  2. OFFLINE - local HTTPS only"
 Write-Host "  3. ONLINE  - require Cloudflare remote access"
 $choice=Read-Host "Select 1, 2, or 3 [default: 1]"
 switch($choice){"2"{$Mode="OFFLINE"}"3"{$Mode="ONLINE"}default{$Mode="BOTH"}}
}
$repoRoot=(Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$startScript=Join-Path $PSScriptRoot "Start-DlmPharmacy.ps1"
if(-not(Test-Path $startScript)){throw "Missing startup script: $startScript"}
$secretDir=Join-Path $env:LOCALAPPDATA "DLMPharmacy\secrets"
New-Item -ItemType Directory -Path $secretDir -Force|Out-Null
$secretPath=Join-Path $secretDir "gmail-app-password.dpapi"
if($RotateGmailPassword -or -not(Test-Path $secretPath)){
 $securePassword=Read-Host "Enter the Google App Password for $SenderEmail" -AsSecureString
 if($securePassword.Length -lt 12){throw "App Password input appears incomplete. Nothing was saved."}
 $encryptedPassword=ConvertFrom-SecureString -SecureString $securePassword
 [IO.File]::WriteAllText($secretPath,$encryptedPassword,[Text.Encoding]::UTF8)
 Write-Host "Gmail App Password encrypted using Windows DPAPI."
}else{Write-Host "Existing DPAPI-encrypted Gmail App Password retained. Use -RotateGmailPassword to replace it."}
$identity=[Security.Principal.WindowsIdentity]::GetCurrent().Name
$acl=Get-Acl $secretDir
$acl.SetAccessRuleProtection($true,$false)
foreach($rule in @($acl.Access)){[void]$acl.RemoveAccessRule($rule)}
$inheritance=[Security.AccessControl.InheritanceFlags]"ContainerInherit, ObjectInherit"
$propagation=[Security.AccessControl.PropagationFlags]::None
$allow=[Security.AccessControl.AccessControlType]::Allow
$userRule=New-Object Security.AccessControl.FileSystemAccessRule($identity,"FullControl",$inheritance,$propagation,$allow)
$systemRule=New-Object Security.AccessControl.FileSystemAccessRule("SYSTEM","FullControl",$inheritance,$propagation,$allow)
$acl.AddAccessRule($userRule);$acl.AddAccessRule($systemRule);Set-Acl -Path $secretDir -AclObject $acl
$fileAcl=Get-Acl $secretPath;$fileAcl.SetAccessRuleProtection($true,$false)
foreach($rule in @($fileAcl.Access)){[void]$fileAcl.RemoveAccessRule($rule)}
$fileUserRule=New-Object Security.AccessControl.FileSystemAccessRule($identity,"FullControl",$allow)
$fileSystemRule=New-Object Security.AccessControl.FileSystemAccessRule("SYSTEM","FullControl",$allow)
$fileAcl.AddAccessRule($fileUserRule);$fileAcl.AddAccessRule($fileSystemRule);Set-Acl -Path $secretPath -AclObject $fileAcl
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SENDER",$SenderEmail,"User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_HOST","smtp.gmail.com","User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_PORT","587","User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_STARTTLS","true","User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_SSL","false","User")
[Environment]::SetEnvironmentVariable("DLM_BILL_EMAIL_SMTP_PASSWORD_FILE",$secretPath,"User")
[Environment]::SetEnvironmentVariable("DLM_START_MODE",$Mode,"User")
[Environment]::SetEnvironmentVariable("DLM_PUBLIC_HOSTNAME",$PublicHostname,"User")
[Environment]::SetEnvironmentVariable("DLM_CLOUDFLARE_TUNNEL_NAME",$CloudflareTunnelName,"User")
[Environment]::SetEnvironmentVariable("DLM_CLOUDFLARE_CREDENTIALS_FILE",$CloudflareCredentialsFile,"User")
if($PSBoundParameters.ContainsKey("LanDnsNames")){[Environment]::SetEnvironmentVariable("DLM_LAN_DNS_NAMES",$LanDnsNames,"User")}
if($PSBoundParameters.ContainsKey("LanIpAddresses")){[Environment]::SetEnvironmentVariable("DLM_LAN_IPS",$LanIpAddresses,"User")}
$taskName="DLM Pharmacy Backend"
$powerShell=Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$arguments='-NoProfile -ExecutionPolicy Bypass -File "'+$startScript+'"'
$action=New-ScheduledTaskAction -Execute $powerShell -Argument $arguments -WorkingDirectory $repoRoot
$trigger=New-ScheduledTaskTrigger -AtLogOn -User $identity
$principal=New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 2) -ExecutionTimeLimit ([TimeSpan]::Zero)
$task=New-ScheduledTask -Action $action -Trigger $trigger -Principal $principal -Settings $settings
Register-ScheduledTask -TaskName $taskName -InputObject $task -Force|Out-Null
Write-Host "Scheduled task '$taskName' saved in $Mode mode for this Windows user."
Write-Host "Local access: https://localhost:8081"
if($LanDnsNames -or $LanIpAddresses){Write-Host "LAN HTTPS names/IPs saved. Install the generated certificate on each authorized workstation."}
if($Mode -ne "OFFLINE"){Write-Host "Remote access: Cloudflare Quick Tunnel (temporary URL printed by startup)."}
Write-Host "Rerun this installer to change modes. Existing Gmail secret is retained."
