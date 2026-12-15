# Windows laptop deployment — persistent Gmail SMTP

This setup keeps the Gmail App Password outside the repository and outside plaintext
Windows environment variables. Windows DPAPI encrypts the password for the installing
Windows user on this laptop. Re-run the installer on another Windows account or machine.

## Configured sender

- Sender: aktiwary1111@gmail.com
- SMTP host: smtp.gmail.com
- Port: 587
- STARTTLS: enabled
- Implicit SSL: disabled

## One-time installation on the laptop

1. Check out this branch/PR and sign in to Windows as the same user that will run DLM Pharmacy.
2. From File Explorer, open the repository's deployment\windows folder and double-click
   Install-DlmPharmacyEmail.cmd. You do not need to open PowerShell or enter a command.
3. Enter the Google App Password at the secure prompt. It is not echoed and is stored as
   a DPAPI CurrentUser-encrypted file under:
   %LOCALAPPDATA%\DLMPharmacy\secrets\gmail-app-password.dpapi
4. The installer restricts the secret directory ACL to that Windows user and LocalSystem,
   persists only non-secret SMTP metadata in the user's environment, and registers the
   "DLM Pharmacy Backend" scheduled task to start at that user's logon.

The App Password must never be committed, pasted into chat, put in YAML, passed as a
Task Scheduler argument, or stored as a plaintext environment variable.

## Production startup prerequisites

The scheduled task starts the backend with the Spring prod profile. The following
production variables must already be configured persistently for the same Windows user
(or machine environment) before the task runs:

- DB_URL, DB_USERNAME, DB_PASSWORD
- DLM_TRUSTED_PROXY_PATTERN, DLM_TRUSTED_PROXY_ADDRESSES
- DLM_CORS_ALLOWED_ORIGINS

The installer intentionally does not create or change database credentials, proxy trust,
CORS, Cloudflare Tunnel, firewall rules, or database schema. It does not reset or migrate
the database. If prerequisites are missing, startup stops and logs only the missing
variable names. Maven and Java 21 must be installed and available on the scheduled task's
PATH.

The task runs when this Windows user signs in after a restart; it does not configure
Windows automatic logon. Check task status with:

   powershell
   Get-ScheduledTask -TaskName "DLM Pharmacy Backend" | Get-ScheduledTaskInfo

Startup log:
%LOCALAPPDATA%\DLMPharmacy\logs\backend-startup.log

The startup wrapper redacts the exact SMTP password if it appears in process output.
Do not enable Spring mail debug logging in production.

## Rotate the App Password

Run the installer again and enter the newly generated Google App Password. The encrypted
file is replaced and the scheduled task definition is refreshed. Restart the task after
rotation:

   powershell
   Stop-ScheduledTask -TaskName "DLM Pharmacy Backend" -ErrorAction SilentlyContinue
   Start-ScheduledTask -TaskName "DLM Pharmacy Backend"

## Required release verification

Do not mark email production-ready until all checks below pass on the laptop using the
real Gmail account and a real recipient mailbox:

1. Start the scheduled task and confirm the backend reaches healthy startup.
2. Use the Forgot Password screen for a test account whose registered email you control;
   confirm the message arrives in Inbox (check Spam only if absent).
3. Confirm the reset link/token works once, then a second use is rejected.
4. Confirm an expired token is rejected (the application currently uses a 30-minute
   token lifetime).
5. Complete a password reset, log in with the new password, and confirm the old password
   no longer works.
6. Inspect application logs for SMTP credentials, raw reset tokens, and reset URLs. None
   may appear. Do not share mailbox contents, passwords, or tokens in issue comments.

PR462 CI previously exercised the reset-token lifecycle and SMTP delivery against Mailpit,
an isolated test SMTP server. That is not proof of delivery through this real Gmail account.
This laptop run is the required real-provider acceptance test.

## Security note

The repository currently has a local-development datasource password default in
backend/src/main/resources/application.yml. Production must always set explicit
DB_URL, DB_USERNAME, and DB_PASSWORD; remove that development default in a separate
reviewed security change before distributing the application. Never use the development
profile for a public deployment.

## CI coverage added in PR463

The integration workflow now also forces a synthetic reset token to an expired timestamp in the isolated CI database, verifies the expired token is rejected, and checks both application instance logs for the synthetic SMTP password, reset tokens, and reset-token URLs. These checks do not use the real Gmail App Password or any live Pharmacy database.
