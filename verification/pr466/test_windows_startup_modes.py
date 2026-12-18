from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
START = (ROOT / "deployment/windows/Start-DlmPharmacy.ps1").read_text(encoding="utf-8")
INSTALL = (ROOT / "deployment/windows/Install-DlmPharmacyEmail.ps1").read_text(encoding="utf-8")
CMD = (ROOT / "deployment/windows/Install-DlmPharmacyEmail.cmd").read_text(encoding="utf-8")
PROD = (ROOT / "backend/src/main/resources/application-prod.yml").read_text(encoding="utf-8")
APP = (ROOT / "backend/src/main/resources/application.yml").read_text(encoding="utf-8")
DOC = (ROOT / "deployment/windows/README.md").read_text(encoding="utf-8")
checks = [
 ("BOTH is default startup mode", 'else {"BOTH"}' in START),
 ("startup accepts all three modes", 'ValidateSet("OFFLINE","ONLINE","BOTH")' in START),
 ("OFFLINE skips tunnel startup", '$modePolicy.StartTunnel' in START and 'OFFLINE' in (ROOT / "deployment/windows/DlmStartupMode.psm1").read_text(encoding="utf-8")),
 ("ONLINE requires tunnel success", '$Mode -eq "ONLINE"' in START and 'ONLINE mode could not establish its required Cloudflare tunnel' in START),
 ("BOTH continues locally on tunnel failure", 'BOTH mode continuing locally' in START),
 ("tunnel targets one local HTTPS backend", '"https://127.0.0.1:8081"' in START),
 ("temporary public URL discovered dynamically", r'trycloudflare\.com' in START and '$publicOrigin' in START),
 ("owned hostname uses a named Cloudflare tunnel", 'DLM_PUBLIC_HOSTNAME' in START and 'DLM_CLOUDFLARE_TUNNEL_NAME' in START and 'credentials-file:' in START),
 ("custom hostname is persisted by installer", '$PublicHostname' in INSTALL and 'DLM_CLOUDFLARE_CREDENTIALS_FILE' in INSTALL),
 ("local and remote origins both allowed", '$env:DLM_CORS_ALLOWED_ORIGINS="$localOrigins,$publicOrigin"' in START),
 ("local certificate generated and trusted for current user", 'keytool.Source -genkeypair' in START and r'Cert:\CurrentUser\Root' in START),
 ("local keystore password DPAPI protected", 'local-https-keystore-password-$sanKey.dpapi' in START and 'ConvertFrom-SecureString' in START),
 ("explicit DB credentials required", 'DB_URL, DB_USERNAME and DB_PASSWORD must be explicitly configured' in START),
 ("no destructive DB commands", not any(x in START.lower() for x in ("drop database","truncate table","delete from","reset database"))),
 ("Flyway requires explicit approval", 'DLM_ALLOW_DATABASE_MIGRATIONS' in START and '$env:SPRING_FLYWAY_ENABLED="false"' in START and '$env:SPRING_FLYWAY_ENABLED="true"' in START),
 ("SMTP secret DPAPI protected", 'gmail-app-password.dpapi' in START and 'ConvertTo-SecureString' in START),
 ("installer has interactive mode menu", 'DLM Pharmacy startup mode' in INSTALL and 'Select 1, 2, or 3' in INSTALL),
 ("installer menu defaults to BOTH", 'default: 1' in INSTALL and '$Mode="BOTH"' in INSTALL),
 ("installer persists mode", 'SetEnvironmentVariable("DLM_START_MODE",$Mode,"User")' in INSTALL),
 ("installer preserves Gmail secret unless rotated", 'RotateGmailPassword' in INSTALL and 'Existing DPAPI-encrypted Gmail App Password retained' in INSTALL),
 ("CMD invokes installer", 'Install-DlmPharmacyEmail.ps1' in CMD),
 ("Flyway remains opt-in in prod profile", 'enabled: ${SPRING_FLYWAY_ENABLED:false}' in PROD),
 ("default datasource requires explicit DB_URL, DB_USERNAME and DB_PASSWORD", all(x in APP for x in ("url: ${DB_URL}", "username: ${DB_USERNAME}", "password: ${DB_PASSWORD}"))),
 ("default datasource has no historical PR416 URL or username fallback", "dlm_pharmacy_pr416" not in APP and "dlmclinicflow_pr17_app" not in APP),
 ("default Flyway is disabled unless explicitly approved", "enabled: ${SPRING_FLYWAY_ENABLED:false}" in APP),
 ("production profile supports local HTTPS", 'enabled: ${SERVER_SSL_ENABLED:false}' in PROD and 'key-store: ${SERVER_SSL_KEY_STORE:}' in PROD),
 ("secure session cookie settings remain", 'secure: true' in PROD and 'http-only: true' in PROD and 'same-site: strict' in PROD),
 ("docs describe same backend/database and migration guard", "same backend" in DOC and "same configured PostgreSQL database" in DOC and "DLM_ALLOW_DATABASE_MIGRATIONS" in DOC),
]
for name, passed in checks:
 print(f"{'PASS' if passed else 'FAIL'} | {name}")
print(f"RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(ok for _, ok in checks) else 1)
