# Production edge and rate-limit deployment

## Required topology

All Spring Boot replicas must sit behind one logical, shared edge enforcement point. The supplied Nginx OSS configuration uses shared-memory `limit_req_zone` buckets at that edge (10 login requests/minute and 5 password-recovery requests/minute, per client IP), so every application replica behind it receives the same quotas. The application filter remains a stricter per-instance emergency backstop (10 login and 5 recovery requests per 15-minute window); it is not the cluster-wide control.

- Copy `deployment/nginx/dlm-pharmacy-edge.conf` into the Nginx `http {}` context for the two `limit_req_zone` declarations and the HTTPS/HTTP server blocks.
- Create `/etc/nginx/snippets/dlm-pharmacy-proxy-headers.conf` with:
  ```nginx
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $remote_addr;
  proxy_set_header X-Forwarded-Proto https;
  proxy_set_header Connection "";
  ```
  This deliberately replaces, rather than blindly forwards, a client-supplied X-Forwarded-For value. If a load balancer precedes Nginx, configure the Nginx real-IP module with only that load balancer's exact source CIDRs before using the snippet.
- Replace the sample hostname, certificate paths, and upstream list with deployment values. Do not expose the Spring Boot ports publicly.
- Set `DLM_TRUSTED_PROXY_ADDRESSES` to the exact private socket IP address(es) from which the application receives connections from this gateway. Do not use broad private-network ranges or `0.0.0.0/0`.
- Set `DLM_TRUSTED_PROXY_PATTERN` to a Java-regex alternation of those exact socket IPs, escaping dots (for example, `10\.0\.0\.10|10\.0\.0\.11`). This is consumed by Tomcat's native `RemoteIpValve`; the production profile fails startup if it is not supplied.
- Keep Spring's production forwarded-header strategy set to `native`. Tomcat validates the socket peer against `DLM_TRUSTED_PROXY_PATTERN` before rewriting the client address. The application rate limiter uses Tomcat's resolved address only after that validation, and falls back to the raw peer for untrusted connections.

## Browser CORS origin allowlist

The application uses credentialed browser requests, so configure an explicit origin allowlist. An origin is the exact scheme, hostname, and optional port only; do not include a path, and do not use a wildcard origin.

- Production must set `DLM_CORS_ALLOWED_ORIGINS` to the comma-separated exact public browser origins (for example, `https://pharmacy.example.com`). This is mandatory in `application-prod.yml`; keep it aligned with the public hostname served by the edge.
- Local/development runs may set `DLM_SECURITY_CORS_ALLOWED_ORIGINS` to the comma-separated exact origins. The default remains limited to localhost, 127.0.0.1, file-based development, and the literal null origin.
- For a Cloudflare Quick Tunnel test, set `DLM_SECURITY_CORS_ALLOWED_ORIGINS` to the exact current origin, such as `https://<current-name>.trycloudflare.com`, before starting Spring Boot. Quick Tunnel hostnames are temporary and can change on the next run; update the value to the newly issued hostname and restart the application. Do not commit a Quick Tunnel hostname as a default or production allowlist entry.
- Never use `*` for credentialed CORS. Keep the allowlist restricted to origins controlled by the deployment.

Example PowerShell for a local Quick Tunnel (replace the hostname with the URL printed by the running tunnel):

```powershell
$env:DLM_SECURITY_CORS_ALLOWED_ORIGINS = "http://localhost:*,http://127.0.0.1:*,file://*,null,https://your-current-name.trycloudflare.com"
mvn spring-boot:run
```

Restart the backend after changing the environment variable; changing it in an already-running process does not update the CORS policy.

## Shared session store across application replicas

The production profile uses Spring Session JDBC with the same PostgreSQL database, so the `JSESSIONID` resolves to a shared session on every application replica. Apply `backend/src/main/resources/db/migrations/PR462_SHARED_SESSION_STORE.sql` to an existing Pharmacy database before enabling the production profile; fresh databases also receive these tables from `db/schema.sql`. Keep all replicas pointed at the same database and do not set `spring.session.jdbc.initialize-schema` to create/overwrite production tables automatically. The application checks the persisted password hash on each authenticated request, so a password reset/change invalidates the shared session when any replica next receives it. CI verifies this against two independently started application processes.

## Production SMTP requirement

The production profile requires explicit `DLM_BILL_EMAIL_SMTP_HOST`, `DLM_BILL_EMAIL_SENDER`, and `DLM_BILL_EMAIL_SMTP_PASSWORD` values; the port defaults to 587. Use exactly one encrypted transport: STARTTLS (`DLM_BILL_EMAIL_SMTP_STARTTLS=true`, default) or implicit SSL (`DLM_BILL_EMAIL_SMTP_SSL=true`). Startup fails if credentials are missing, both transport modes are enabled, or plaintext SMTP is selected without the explicit test-only override. Keep `DLM_BILL_EMAIL_ALLOW_INSECURE_SMTP=false` in production. CI sets that override only for its isolated Mailpit test service.

## Multi-node edge requirement

Nginx OSS shared-memory zones are shared across workers on one Nginx host, not across independent gateway pods/VMs. If the edge tier itself has multiple active nodes, do not rely on these local zones for a cluster-wide quota. Configure the cloud provider's shared WAF/API-gateway rate-based rule (aggregated by source IP) in front of every edge node, and retain the Nginx/app limits as additional layers. A deployment is not production-ready until that shared policy is attached to the public entry point and its effective policy has been tested.

## Validation

Run `nginx -t`, confirm HTTP returns 308 to HTTPS, verify TLS 1.2/1.3 and a publicly trusted certificate, verify HSTS and secure/HttpOnly/SameSite=Strict session cookies, and exercise login/forgot/reset throttling from the public entry point. The CI self-signed localhost test validates proxy wiring only; it does not establish public certificate trust, DNS, firewall, load-balancer attachment, or the real staging/production WAF policy. Those must be verified against the actual deployment URL.
