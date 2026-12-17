# Windows laptop deployment — BOTH, OFFLINE and ONLINE modes

DLM Pharmacy runs as one backend process connected to one configured PostgreSQL database.
BOTH mode is the default: a laptop user can use local HTTPS while another authorized user
connects through the temporary Cloudflare HTTPS URL. Both are network paths to the same
application and database, not separate deployments.

## Setup

1. Configure Windows User environment variables DB_URL, DB_USERNAME and DB_PASSWORD for
   the intended Pharmacy PostgreSQL database.
2. Double-click Install-DlmPharmacyEmail.cmd and select a mode. BOTH is the default.
   On first setup enter the Gmail App Password at the secure prompt. It is stored as a
   Windows DPAPI CurrentUser-encrypted file under %LOCALAPPDATA%\DLMPharmacy\secrets.
3. The installer registers the DLM Pharmacy Backend scheduled task. Re-running it changes
   the mode without re-entering Gmail credentials. Use -RotateGmailPassword to replace it.
4. Startup refuses to proceed without explicit database credentials; it never falls back
   to historical application.yml database defaults.

Never commit, paste into chat, put in YAML, or store the Gmail App Password in plaintext.

## BOTH mode (default)

- Starts the backend and waits for https://127.0.0.1:8081/actuator/health to return HTTP 200 before attempting Cloudflare.
- After the backend is healthy, attempts a Cloudflare Quick Tunnel to that same backend and prints the temporary public URL. For a Quick Tunnel, the backend is restarted once (never concurrently) after the hostname is known so exact-origin CORS can be configured.
- Allows local and remote authorized users to work concurrently against the same backend
  and same configured PostgreSQL database.
- Adds both local browser origins and the exact temporary public origin to CORS.
- If cloudflared is missing or tunnel startup fails, the backend still starts locally.
- If the tunnel later exits or internet is lost, local access continues; remote access does not.
  Restart the scheduled task to establish a new temporary URL.

The laptop must remain powered on and awake for remote access. Remote users still require
normal authentication, branch authorization, CSRF protection and session controls.

## Your own hostname (optional)

The default BOTH mode uses a temporary trycloudflare.com URL. When you own a domain, use
a Cloudflare-managed DNS zone and a named Cloudflare Tunnel for a stable hostname. You will
not need to change the backend code or database connection.

1. Add your domain to Cloudflare and activate its DNS/nameservers.
2. Create a named tunnel in Cloudflare Zero Trust and download its credentials JSON to this laptop.
3. Route the hostname (for example pharmacy.example.com) to that named tunnel using the Cloudflare DNS route command or dashboard. Do not expose port 8081 directly.
4. Run the installer with the hostname, tunnel name and credentials-file path:

       .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode BOTH -PublicHostname "pharmacy.example.com" -CloudflareTunnelName "dlm-pharmacy" -CloudflareCredentialsFile "$env:USERPROFILE\.cloudflared\TUNNEL-UUID.json"

The startup script then uses the named tunnel and adds the exact https:// hostname to CORS.
If no custom hostname is supplied, BOTH continues using a temporary Quick Tunnel URL.
If the named tunnel is misconfigured, BOTH keeps local HTTPS available and logs the remote failure.
Keep the tunnel credentials JSON private; never commit it.

## OFFLINE mode

Starts local HTTPS at https://localhost:8081 and configured LAN names/IPs. Does not start Cloudflare or publish a URL.

## ONLINE mode

Requires Cloudflare Quick Tunnel to start successfully. The local HTTPS address also remains
available. ONLINE does not create a second backend or database.

## Select or switch modes

Double-click deployment\windows\Install-DlmPharmacyEmail.cmd and select:
1. BOTH (recommended/default)
2. OFFLINE
3. ONLINE

PowerShell alternatives:
    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode BOTH
    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode OFFLINE
    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode ONLINE
    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode BOTH -RotateGmailPassword

The selected mode is saved for this Windows user and used by the scheduled task at logon.
Restart the task or sign out and back in to apply a changed selection.

Task status:
    Get-ScheduledTask -TaskName "DLM Pharmacy Backend" | Get-ScheduledTaskInfo

Logs: %LOCALAPPDATA%\DLMPharmacy\logs\backend-startup.log and cloudflared stdout/stderr logs.

## Local and LAN HTTPS certificate

First startup creates a self-signed HTTPS certificate using Java keytool, stores its
SAN-specific PKCS12 keystore and DPAPI-encrypted password under
%LOCALAPPDATA%\DLMPharmacy\secrets, and adds it to the host Windows user's Trusted Root
store. By default it covers localhost, 127.0.0.1 and ::1 only.

For LAN access, configure the exact DNS names and/or static LAN IP addresses before startup:

    .\deployment\windows\Install-DlmPharmacyEmail.ps1 -Mode BOTH -LanDnsNames "pharmacy-host,pharmacy-host.local" -LanIpAddresses "192.168.1.20"

Use only names/IPs assigned to the host and reachable from authorized workstations. The
installer persists these values for the current Windows user. A SAN-specific certificate is
generated; changing the configured SAN set creates a separate certificate rather than
overwriting an existing keystore. The startup log prints the certificate path.

On each authorized workstation, transfer only the exported .cer file through a trusted,
authenticated channel, verify the SHA-256 fingerprint printed in the host startup log with the host administrator, then run
PowerShell as the intended workstation user:

    Import-Certificate -FilePath "C:\secure-transfer\dlm-pharmacy-local-https-<SAN-HASH>.cer" -CertStoreLocation Cert:\CurrentUser\Root

Browse using the exact DNS name or IP covered by the certificate, for example
https://pharmacy-host.local:8081. Do not distribute the PKCS12 keystore or DPAPI password.
Do not disable browser certificate validation. LAN access is limited to the configured
SANs and corresponding exact HTTPS CORS origins; do not expose port 8081 directly to the
public internet.

If Windows Defender Firewall blocks workstation access, create a private-network-only rule
on the host after confirming the network is trusted:

    New-NetFirewallRule -DisplayName "DLM Pharmacy LAN HTTPS" -Direction Inbound -Protocol TCP -LocalPort 8081 -Profile Private -RemoteAddress LocalSubnet -Action Allow

Do not enable this rule for Public profiles or expose TCP 8081 through router port forwarding.


## Database safety

Flyway is disabled by default. Startup lists migration scripts but does not apply them.
The existing database must already have the schema expected by the application, including
Spring Session tables. Do not set DLM_ALLOW_DATABASE_MIGRATIONS unless DB_URL is confirmed,
migrations and Flyway history are reviewed, a restorable backup is verified, and migration
is explicitly approved. Remove the setting after the approved migration. Never reset, drop,
truncate or seed a populated database. CI uses only synthetic ephemeral PostgreSQL.

## Gmail

Gmail SMTP uses smtp.gmail.com:587 with STARTTLS. The App Password is DPAPI-encrypted at rest
and decrypted only for the backend process. Email delivery requires internet even in OFFLINE
application mode; other local app functions can continue without internet.

## Laptop acceptance checks

Do not call deployment production-ready until:
1. BOTH starts and local HTTPS loads without a certificate warning.
2. A temporary public URL is printed and verified from an external device/network.
3. Separate authorized users sign in locally and remotely and branch isolation is verified.
4. Login, branch switching, sessions, CSRF writes and logout pass.
5. The intended database/schema is confirmed and Flyway did not run unless approved.
6. Stopping the task makes the public URL unavailable.
7. A real Gmail test email is delivered.
8. Logs contain no passwords, reset tokens or sensitive values.

CI does not prove laptop database safety, Gmail delivery, certificate trust or external access.
