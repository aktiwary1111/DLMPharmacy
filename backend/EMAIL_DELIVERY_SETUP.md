# DLMClinicFlow bill email delivery setup — PR-179

## SMTP settings

SMTP configuration is read from environment-backed Spring properties in `src/main/resources/application.yml`. Credentials are not stored in Java source, YAML, the database, or the browser.

| Environment variable | Default | Purpose |
|---|---|---|
| `DLM_BILL_EMAIL_SMTP_HOST` | `smtp.gmail.com` | SMTP server |
| `DLM_BILL_EMAIL_SMTP_PORT` | `587` | SMTP port |
| `DLM_BILL_EMAIL_SENDER` | `krishnanand37@gmail.com` | Sender account |
| `DLM_BILL_EMAIL_SMTP_PASSWORD` | *(empty; required)* | SMTP/Gmail App Password |
| `DLM_BILL_EMAIL_SMTP_STARTTLS` | `true` | Enable STARTTLS |
| `DLM_BILL_EMAIL_SMTP_SSL` | `false` | Enable implicit SSL instead, if supported by provider |

## Local setup on Windows PowerShell

Use the sender account's **Google App Password**, not the normal account password. Set it in the same terminal used to start Spring Boot:

```powershell
$env:DLM_BILL_EMAIL_SMTP_PASSWORD = "YOUR_GMAIL_APP_PASSWORD"
$env:DLM_BILL_EMAIL_SENDER = "your-sender@gmail.com"
cd backend
mvn spring-boot:run
```

The environment variable is not committed. If Spring Boot is started from an IDE, configure the variables in that run configuration instead. Restart the backend after changing configuration.

When the password is absent, the email endpoint returns HTTP 503 with an explicit setup message. Once configured, delivery failures return an explicit error instead of a success toast. Email with PDF/JPG attaches the generated file; Text sends only the message body.

**Do not put a real app password into source files or commit it to Git.** For shared/production use, prefer the deployment's secret manager.
