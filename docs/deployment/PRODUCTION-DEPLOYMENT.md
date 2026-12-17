# DLM Pharmacy — Production Deployment Runbook

Status: deployment procedure and release gates. This document does not certify a production release.

## 1. Required deployment architecture

- Deploy the Spring Boot application behind a TLS-terminating reverse proxy or managed HTTPS load balancer.
- Use a managed PostgreSQL instance or a separately administered PostgreSQL server. Do not expose PostgreSQL to the public internet.
- Keep application instances private; expose only HTTPS through the approved ingress.
- Use a persistent/shared session store before running more than one application instance. The current in-memory authentication throttle is per-instance and is not a distributed control.
- Store uploaded invoices and generated documents in durable, access-controlled storage with retention and backup policies. Do not rely on an instance's local filesystem for durable user files.

## 2. Production secrets and environment

Activate the production profile with `SPRING_PROFILES_ACTIVE=prod`. Inject these values from the hosting platform's secret manager; never commit real values or place them in source-controlled YAML:

| Variable | Required value |
|---|---|
| `DB_URL` | JDBC URL for the production Pharmacy database |
| `DB_USERNAME` | Dedicated least-privilege application DB role |
| `DB_PASSWORD` | Secret for that role |
| `DLM_CORS_ALLOWED_ORIGINS` | Exact HTTPS frontend origin(s), comma-separated; no wildcard |
| `DLM_BILL_EMAIL_SENDER` | Verified sender mailbox |
| `DLM_BILL_EMAIL_SMTP_HOST` | Approved SMTP host |
| `DLM_BILL_EMAIL_SMTP_PORT` | Approved SMTP port |
| `DLM_BILL_EMAIL_SMTP_PASSWORD` | SMTP credential / app password |
| `SERVER_PORT` | Port bound by the application, if required by the platform |

Confirm the SMTP environment variable names against the deployed configuration before rollout. Do not assume a platform automatically loads a local `.env` file.

For a local Windows CMD session, set the database values in that terminal session only. Do not paste credentials into chat, tickets, source code, or Git. Use a secret manager in production.

## 3. Database release procedure

1. Provision a new, dedicated Pharmacy production database and dedicated application role. Do not reuse a developer account or another application's database.
2. Take a verified pre-change backup and record the restore point.
3. Review every pending SQL migration against the exact deployed schema version. Confirm it is additive or has a reviewed rollback/forward-fix plan.
4. Apply migrations through a controlled DBA/release job, not automatically at application startup.
5. Verify migration completion, constraints, indexes, branch row-level security policies, and least-privilege grants.
6. Deploy with Hibernate schema validation enabled and SQL initialization disabled.
7. Run read/write smoke tests using a non-production test branch and test accounts. Confirm branch isolation and VIEW/OPERATE permission enforcement.
8. Never run reset, drop, truncate, seed, or first-run setup scripts against production.

The PR460 password-reset migration must be applied once, after confirming the target schema contains the expected `app_users` table and UUID key. Back up first. Do not run it blindly against an unknown or older schema.

## 4. HTTPS, cookies, CORS, and ingress

- Terminate HTTPS and redirect all HTTP requests to HTTPS.
- Keep production session cookies `Secure`, `HttpOnly`, and `SameSite=Strict`; validate login, logout, session expiry, and CSRF behavior through the real HTTPS domain.
- Set CORS to exact trusted frontend origins. Never use wildcard origins with credentials.
- Trust forwarded headers only from the controlled reverse proxy/load balancer; block direct public access to the application port.
- Restrict ingress to required routes and methods. Do not expose actuator endpoints other than the explicitly approved health/info endpoints.
- Confirm TLS certificate renewal and expiry alerting.

## 5. Identity, email, and abuse controls

- Disable first-run/platform-admin setup in production. Create the initial administrator through a documented, authenticated, audited provisioning procedure.
- Enforce unique individual accounts, least privilege, branch scoping, and prompt removal of leavers.
- Verify password reset messages are delivered to the registered account email, tokens expire, are single-use, and are not logged.
- Test password policy and account recovery end-to-end before enabling the feature.
- Put shared rate limiting/WAF/API-gateway limits in front of all instances. The current in-process limiter is only a per-instance fallback and does not protect a multi-instance deployment by itself.
- Configure SMTP credentials through secrets and test bill email and password recovery using controlled mailboxes.

## 6. Backups, recovery, and operations

- Configure automated encrypted PostgreSQL backups and point-in-time recovery where supported.
- Define RPO/RTO with the business owner; run and record a restore drill before go-live and periodically thereafter.
- Back up uploaded invoices/documents and any other persistent file store consistently with the database.
- Centralize structured application and proxy logs. Redact passwords, session IDs, reset tokens, SMTP credentials, and personal/payment data.
- Monitor application health, database availability/connections, disk, memory, error rate, latency, failed logins, 429 responses, mail delivery failures, backup success, and certificate expiry.
- Configure alert routing, on-call ownership, incident response, and a tested rollback/forward-fix procedure.
- Keep production access audited and restricted; rotate credentials on staff changes or suspected exposure.

## 7. Pharmacy business and compliance sign-off

Before go-live, the business owner and qualified compliance/accounting stakeholders must validate the applicable Indian pharmacy requirements, drug licence details, GST/tax invoice configuration, prescription/controlled-drug handling where applicable, batch/expiry traceability, recalls, supplier records, audit retention, privacy, and customer data handling. This software checklist is not legal or regulatory certification.

## 8. Mandatory release gates

A production release is blocked until every item below has recorded evidence:

- [ ] Clean build and automated tests pass on the exact release commit.
- [ ] Security review covers every API route, authorization boundary, branch isolation, CSRF, CORS, session handling, and secrets.
- [ ] Real browser end-to-end tests pass over HTTPS for login, logout, branch selection, all critical pages, billing, inventory, purchase/returns, employee permissions, and password recovery.
- [ ] Database migration is rehearsed on a production-like copy; schema validation passes; rollback/forward-fix is documented.
- [ ] Cross-branch access and VIEW-versus-OPERATE negative tests pass.
- [ ] Email, invoice/PDF, uploads, and any external integrations pass using production-equivalent configuration.
- [ ] Backup restore drill passes and RPO/RTO are accepted.
- [ ] Monitoring, alerting, audit logs, support ownership, and incident/rollback procedures are active.
- [ ] Pharmacy, tax, privacy, and operational compliance sign-offs are recorded.
- [ ] Business owner approves the go-live.

## 9. Current known PR460 limitations requiring closure

- Authentication rate limiting is in-memory and per application instance; add shared edge/gateway controls before multi-instance production.
- A real production HTTPS browser test, live SMTP delivery test, target-database migration rehearsal, backup/restore drill, and compliance sign-off have not been evidenced by the repository CI result.
- CI success is not proof of production deployment readiness. Do not mark the release production-ready until the gates above are evidenced.

## 10. Two-environment database policy (PR468 onward)

DLM Pharmacy has exactly two managed database environments: **DEVELOPMENT** and **PRODUCTION**. No persistent UAT or staging database is required. CI may use short-lived disposable PostgreSQL service databases strictly for automated tests; these are not additional managed application environments.

- **DEVELOPMENT:** May be intentionally reset when needed. Routine backups are not required. The reset helper is `scripts/reset-development-database.ps1`; it requires explicit dev environment flags, loopback PostgreSQL, an exact database allowlist and typed confirmation. It must never be run against a populated or production database.
- **PRODUCTION:** Never reset. Incremental reviewed migrations only. Before schema changes, require an encrypted backup, restore verification, migration rehearsal and rollback/forward-fix plan.
- Application startup never creates, drops, truncates or resets a database. Hibernate remains schema-validation-only and SQL initialization remains disabled.
- Continue using the repository's existing Flyway migration mechanism. Do not introduce Liquibase in parallel without a separately approved migration-tool decision.
- Never provide production credentials to development scripts or CI. Use separate database names and least-privilege roles.
- This PR does not execute a database reset or migrate a live database.

The PR468 medicine-family/variant and F-134 migration remains additive and must preserve medicine, batch, purchase, sales, stock, ledger and audit data.


- The historical `scripts/pr416-reset-create-database.sql` file is retired and replaced by a fail-closed exception; it no longer drops or creates any database. Do not execute it as a provisioning step.
- The development reset helper requires dedicated local reset-admin credentials separate from the application role. Never inject production secrets into development scripts.
