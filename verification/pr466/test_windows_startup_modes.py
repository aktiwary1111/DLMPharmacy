from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
START = (ROOT / "deployment/windows/Start-DlmPharmacy.ps1").read_text(encoding="utf-8")
INSTALL = (ROOT / "deployment/windows/Install-DlmPharmacyEmail.ps1").read_text(encoding="utf-8")
PROD = (ROOT / "backend/src/main/resources/application-prod.yml").read_text(encoding="utf-8")
DOC = (ROOT / "deployment/windows/README.md").read_text(encoding="utf-8")

checks = [
    ("OFFLINE is the default startup mode", 'else {"OFFLINE"}' in START),
    ("startup accepts only OFFLINE or ONLINE", 'ValidateSet("OFFLINE","ONLINE")' in START),
    ("OFFLINE mode does not require or start cloudflared", 'if($Mode -eq "ONLINE")' in START and 'Write-Host "DLM Pharmacy OFFLINE URL' in START),
    ("ONLINE mode requires cloudflared explicitly", 'ONLINE mode requires cloudflared.exe' in START),
    ("ONLINE tunnel origin uses local HTTPS", '"https://127.0.0.1:8081"' in START),
    ("public origin is discovered dynamically", r'trycloudflare\.com' in START and '$publicOrigin' in START),
    ("local HTTPS certificate is generated and trusted per Windows user", 'keytool.Source -genkeypair' in START and 'Cert:\\CurrentUser\\Root' in START),
    ("local HTTPS keystore password is DPAPI protected", 'local-https-keystore-password.dpapi' in START and 'ConvertFrom-SecureString' in START),
    ("startup refuses implicit database URL, username or password defaults", 'DB_URL, DB_USERNAME and DB_PASSWORD must be explicitly configured' in START),
    ("startup never resets, drops or seeds a database", not any(token in START.lower() for token in ("drop database", "truncate table", "delete from", "reset database"))),
    ("Flyway is disabled unless explicit migration approval exists", 'DLM_ALLOW_DATABASE_MIGRATIONS' in START and '$env:SPRING_FLYWAY_ENABLED="false"' in START and '$env:SPRING_FLYWAY_ENABLED="true"' in START),
    ("startup logs migration scripts for separate review", 'Review migration files and approve separately' in START),
    ("SMTP secret remains DPAPI encrypted", 'gmail-app-password.dpapi' in START and 'ConvertTo-SecureString' in START),
    ("scheduled task persists selected startup mode", 'SetEnvironmentVariable("DLM_START_MODE", $Mode, "User")' in INSTALL),
    ("installer defaults scheduled task to OFFLINE", '[string]$Mode = "OFFLINE"' in INSTALL),
    ("production profile makes Flyway opt-in", 'enabled: ${SPRING_FLYWAY_ENABLED:false}' in PROD),
    ("production profile supports local HTTPS keystore", 'enabled: ${SERVER_SSL_ENABLED:false}' in PROD and 'key-store: ${SERVER_SSL_KEY_STORE:}' in PROD),
    ("secure session cookie settings remain enforced", 'secure: true' in PROD and 'http-only: true' in PROD and 'same-site: strict' in PROD),
    ("documentation explains mode switching and migration guard", "OFFLINE mode" in DOC and "ONLINE mode" in DOC and "DLM_ALLOW_DATABASE_MIGRATIONS" in DOC),
]
for name, passed in checks:
    print(f"{'PASS' if passed else 'FAIL'} | {name}")
print(f"RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(ok for _, ok in checks) else 1)
