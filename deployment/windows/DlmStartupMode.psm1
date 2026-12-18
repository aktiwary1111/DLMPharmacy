function Get-DlmStartupModePolicy {
  [CmdletBinding()]
  param([Parameter(Mandatory)][ValidateSet("OFFLINE","ONLINE","BOTH")][string]$Mode)
  switch($Mode){
    "OFFLINE" { return [pscustomobject]@{Mode=$Mode;StartTunnel=$false;FailOnTunnelFailure=$false;LocalAvailable=$true;RemoteRequired=$false} }
    "ONLINE"  { return [pscustomobject]@{Mode=$Mode;StartTunnel=$true;FailOnTunnelFailure=$true;LocalAvailable=$true;RemoteRequired=$true} }
    "BOTH"    { return [pscustomobject]@{Mode=$Mode;StartTunnel=$true;FailOnTunnelFailure=$false;LocalAvailable=$true;RemoteRequired=$false} }
  }
}
Export-ModuleMember -Function Get-DlmStartupModePolicy
