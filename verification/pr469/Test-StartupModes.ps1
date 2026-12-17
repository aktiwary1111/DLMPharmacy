$ErrorActionPreference="Stop"
Import-Module (Join-Path $PSScriptRoot "..\..\deployment\windows\DlmStartupMode.psm1") -Force
$cases=@(
  @{Mode="OFFLINE";Tunnel=$false;Fail=$false;Local=$true;Remote=$false},
  @{Mode="ONLINE";Tunnel=$true;Fail=$true;Local=$true;Remote=$true},
  @{Mode="BOTH";Tunnel=$true;Fail=$false;Local=$true;Remote=$false}
)
foreach($case in $cases){
  $policy=Get-DlmStartupModePolicy -Mode $case.Mode
  if($policy.StartTunnel -ne $case.Tunnel -or $policy.FailOnTunnelFailure -ne $case.Fail -or $policy.LocalAvailable -ne $case.Local -or $policy.RemoteRequired -ne $case.Remote){
    throw "Mode policy failed for $($case.Mode)."
  }
  Write-Host "PASS | $($case.Mode) mode policy"
}
$offline=Get-DlmStartupModePolicy -Mode OFFLINE
$online=Get-DlmStartupModePolicy -Mode ONLINE
$both=Get-DlmStartupModePolicy -Mode BOTH
if($offline.StartTunnel){throw "OFFLINE must never start Cloudflare."}
if(-not $online.FailOnTunnelFailure){throw "ONLINE must fail when remote tunnel setup fails."}
if($both.FailOnTunnelFailure -or -not $both.LocalAvailable){throw "BOTH must preserve local service after tunnel failure."}
Write-Host "PASS | OFFLINE never starts tunnel"
Write-Host "PASS | ONLINE requires remote tunnel"
Write-Host "PASS | BOTH retains local availability on tunnel failure"
