from pathlib import Path
root=Path(__file__).resolve().parents[2]
start=(root/"deployment/windows/Start-DlmPharmacy.ps1").read_text(encoding="utf-8")
install=(root/"deployment/windows/Install-DlmPharmacyEmail.ps1").read_text(encoding="utf-8")
cert=start.index("Get-OrCreateLocalHttpsCertificate")
health=start.index('https://127.0.0.1:8081/actuator/health')
tunnel=start.index('Start-Process -FilePath $cloudflaredPath')
assert cert < health < tunnel, "Backend health must be confirmed before Cloudflare starts."
assert "Get-DlmStartupModePolicy -Mode $Mode" in start
assert "$modePolicy.StartTunnel" in start
assert "$modePolicy.FailOnTunnelFailure" in start
assert "DLM_LAN_DNS_NAMES" in start and "DLM_LAN_IPS" in start
assert '$san="SAN="+($sanParts -join ",")' in start and "Cert:\\CurrentUser\\Root" in start
assert "DLM_CORS_ALLOWED_ORIGINS=\"$localOrigins,$publicOrigin\"" in start
assert "DLM_LAN_DNS_NAMES" in install and "DLM_LAN_IPS" in install
assert "DLM_ALLOW_DATABASE_MIGRATIONS" in start
assert "drop database" not in start.lower() and "truncate table" not in start.lower()
print("PASS | backend readiness precedes Cloudflare startup")
print("PASS | startup policy is wired into launcher")
print("PASS | LAN SAN and exact CORS origin configuration")
print("PASS | DB migration remains opt-in; no destructive DB operation")
