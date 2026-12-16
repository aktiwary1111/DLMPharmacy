# Windows laptop deployment — OFFLINE and ONLINE modes

DLM Pharmacy runs on this Windows laptop and uses the configured PostgreSQL database.
The application is local in both modes; ONLINE mode adds an optional public HTTPS tunnel.
The scheduled task uses the mode saved by the installer.

## One-time setup

1. Check out the approved branch and sign in as the Windows user who will run the app.
2. Configure these Windows **User** environment variables with the connection details for the intended Pharmacy database:
   - DB_URL (full jdbc:postgresql:// URL)
   - DB_USERNAME
   - DB_PASSWORD
3. Do not use the historical application.yml database defaults. Startup refuses to continue if any of the three explicit values is missing.
4. Run Install-DlmPharmacyEmail.cmd and enter the Gmail App Password at the secure prompt.
   The installer stores it as a Windows DPAPI CurrentUser-encrypted file under:
   %LOCALAPPDATA%\DLMPharmacy\secrets\gmail-app-password.dpapi
5. The installer registers the "DLM Pharmacy Backend" scheduled task for the current Windows user.
   It defaults to OFFLINE mode. The secret directory is ACL-restricted to that user and SYSTEM.

The Gmail App Password must never be committed, pasted into chat, placed in YAML, passed
as a Task Scheduler argument, or stored as a plaintext environment variable.

## OFFLINE mode (default)

OFFLINE mode:
- Starts the backend with HTTPS at https://localhost:8081.
- Does not start Cloudflare, ngrok, localhost.run, or another tunnel.
- Does not publish a public URL.
- Keeps the database on the configured PostgreSQL endpoint.
- Retains production authentication, CSRF, secure HttpOnly SameSite=Strict session cookies,
  CORS allowlisting and branch-level authorization.

The first startup creates a localhost certificate using Java keytool, stores its PKCS12
keystore and DPAPI-encrypted keystore password under %LOCALAPPDATA%\DLMPharmacy\secrets,
and adds the certificate to the current Windows user's Trusted Root store. This is a
device-local certificate for localhost/127.0.0.1, not a publicly trusted certificate.
Use https://localhost:8081 in the browser. Do not share the local certificate or keystore.

## ONLINE mode (optional)

ONLINE mode starts a Cloudflare Quick Tunnel to the local HTTPS backend and prints the
temporary public HTTPS URL. It dynamically adds that exact URL to the CORS allowlist.
Cloudflare is not required for OFFLINE mode.

Quick Tunnel URLs are temporary and can change at every start. The app is reachable remotely
only while this laptop is powered on, awake, connected to the internet, and the backend and
tunnel are running. A public tunnel is not a substitute for authentication or authorization.
The origin connection uses the local self-signed certificate; cloudflared is configured to
skip origin certificate verification for this loopback-only connection. Public TLS is
terminated at Cloudflare.

## Select or switch modes

To install/update the scheduled task in OFFLINE mode (the default), run from PowerShell:

    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode OFFLINE

For ONLINE mode:

    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode ONLINE

The installer securely prompts for the Gmail App Password again and updates the scheduled
task and selected mode. Sign out and back in, or restart the task, to apply the selection.
The task runs at this Windows user's logon; Windows automatic logon is not configured.

Task status:

    Get-ScheduledTask -TaskName "DLM Pharmacy Backend" | Get-ScheduledTaskInfo

Startup log:
%LOCALAPPDATA%\DLMPharmacy\logs\backend-startup.log

Cloudflare stdout/stderr logs are stored separately in the same logs directory.

## Database safety — mandatory

Normal Windows startup requires explicit DB_URL, DB_USERNAME and DB_PASSWORD. It never
falls back to the old database URL or username in application.yml.

Flyway is DISABLED by default for this Windows deployment. Startup lists the migration
scripts present in backend/src/main/resources/db/migration for review and does not apply
them. This is intentionally fail-closed: the existing database must already have the
schema expected by this application, including the shared Spring Session tables.

Do not set DLM_ALLOW_DATABASE_MIGRATIONS unless all of the following have happened:
1. Confirm DB_URL points to the intended database and not a live or unrelated database.
2. Review each migration against the actual schema and Flyway history.
3. Take and verify a restorable backup.
4. Explicitly approve the migration operation.

Only then set the Windows User variable DLM_ALLOW_DATABASE_MIGRATIONS=true and restart.
Remove that variable immediately after the approved migration. Never reset, drop, truncate,
or seed a populated database. If the schema is not ready while migrations are disabled,
stop and resolve the migration plan separately; do not bypass this guard.

Important: the startup script enumerates available migration files; it does not independently
prove which are pending in your database. Pending/applied status must be checked against
that database's Flyway history before approval. No laptop database is touched by CI.

## Gmail and recovery

Gmail SMTP uses smtp.gmail.com:587 with STARTTLS. The App Password remains DPAPI-encrypted
at rest and is decrypted only for the backend process. Email delivery requires internet
connectivity even in OFFLINE application mode. With no internet, local application functions
can still work but email cannot be delivered until connectivity returns.

To rotate the Gmail App Password, rerun the installer and enter the new password. The
encrypted file is replaced and the scheduled task is refreshed.

## Required laptop acceptance checks

Do not call the deployment production-ready until these checks pass on the laptop:
1. Start OFFLINE mode and confirm https://localhost:8081 loads without a certificate warning.
2. Confirm login, branch switching, session persistence, CSRF-protected writes and logout.
3. Confirm the configured PostgreSQL database and schema are the intended ones.
4. Confirm startup did not run Flyway unless a separately approved migration was intended.
5. Start ONLINE mode and verify the printed URL from an external network/device.
6. Confirm remote login and branch isolation; stop the task and confirm the public URL stops working.
7. Send a real password-reset or test email to a mailbox you control and confirm delivery.
8. Inspect logs for passwords, reset tokens and sensitive URLs. None may appear.

CI uses synthetic PostgreSQL fixtures and Mailpit. CI success does not prove laptop database
safety, real Gmail delivery, local certificate trust, or remote access from your network.
