# DLM Pharmacy email delivery

## Windows laptop deployment

For the persistent Windows laptop deployment, use the DPAPI-protected setup in
[deployment/windows/README.md](../deployment/windows/README.md).

The one-time installer:
- asks for the Gmail App Password without echoing it;
- encrypts it with Windows DPAPI for the current Windows user;
- stores the encrypted secret outside the repository;
- persists only non-secret SMTP metadata; and
- registers the backend to start at that user's Windows logon.

Configured Gmail sender: aktiwary1111@gmail.com
SMTP host: smtp.gmail.com
SMTP port: 587
STARTTLS: true
Implicit SSL: false

Do not set the real App Password in a plaintext PowerShell command, application YAML,
the database, source control, Task Scheduler arguments, or chat. Do not enable JavaMail
debug logging in production.

## Spring environment contract

The backend reads these environment-backed Spring properties:

| Variable | Purpose |
|---|---|
| DLM_BILL_EMAIL_SMTP_HOST | SMTP host |
| DLM_BILL_EMAIL_SMTP_PORT | SMTP port |
| DLM_BILL_EMAIL_SENDER | Sender account |
| DLM_BILL_EMAIL_SMTP_PASSWORD | SMTP/Gmail App Password; process environment only |
| DLM_BILL_EMAIL_SMTP_STARTTLS | Enable STARTTLS |
| DLM_BILL_EMAIL_SMTP_SSL | Enable implicit SSL |

For non-Windows deployments, supply the password from the platform's secret manager and
inject it only into the backend process at runtime. Never commit a real secret.

## Production acceptance

A successful build or Mailpit CI test does not prove delivery through Gmail. Before
marking email production-ready, test a real forgot-password email to a controlled mailbox,
confirm the 30-minute token expiry and single-use behavior, complete a password reset,
verify the old password is rejected, and inspect backend logs for SMTP credentials,
reset tokens, or reset-token URLs. See the Windows deployment README for the full
laptop acceptance checklist.
