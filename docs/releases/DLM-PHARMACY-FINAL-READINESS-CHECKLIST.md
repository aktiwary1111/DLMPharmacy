# DLM Pharmacy — Final Readiness Checklist

**Working branch:** `pr466-employee-branch-rls-integration-tests`  
**Pull request:** [PR #8](https://github.com/aktiwary1111/DLMPharmacy/pull/8)  
**Rule:** PR remains open and unmerged until all required checks and laptop acceptance evidence pass and the owner explicitly approves merge.

Status meanings:
- **PASS** — verified by a successful, relevant test or recorded acceptance evidence.
- **IN PROGRESS** — source change made or validation currently running; not yet accepted.
- **PENDING** — not yet implemented or verified.
- **BLOCKED** — requires a real laptop/account/external action that cannot be proven in CI.

## A. CI and automated verification

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| CI-01 | Real PostgreSQL employee branch RLS integration tests | PASS | PR466 PostgreSQL integration workflow passed on the prior head; rerun on latest head. |
| CI-02 | Backend, security, browser, CSRF, session, SMTP/Mailpit and HTTPS CI | PASS | Runs 49910325271 and 49910325265 reported all required job steps successful; verify latest head again. |
| CI-03 | Windows package build | PASS | Run 49910325280 passed; rerun after source changes. |
| CI-04 | Database startup safety contract tests | IN PROGRESS | Added checks for required DB_URL, DB_USERNAME, DB_PASSWORD and Flyway OFF defaults; latest commit must pass. |
| CI-05 | Required workflows all green on final PR head | PENDING | No skipped required checks; inspect latest run jobs and artifacts. |

## B. Database identity, migration and data safety

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| DB-01 | Remove historical datasource URL fallback | IN PROGRESS | application.yml changed to require DB_URL; verify latest CI and source. |
| DB-02 | Remove historical datasource username fallback | IN PROGRESS | application.yml changed to require DB_USERNAME; verify latest CI and source. |
| DB-03 | Require DB_PASSWORD and fail startup if missing | IN PROGRESS | Existing explicit placeholder retained; verify with startup contract tests. |
| DB-04 | Flyway disabled by default | IN PROGRESS | application.yml uses SPRING_FLYWAY_ENABLED:false; production launcher requires explicit migration opt-in. |
| DB-05 | Validate exact database identity before any migration | PENDING | Implement fail-closed expected host/port/database validation before migration can run. |
| DB-06 | Verify migration opt-in is scoped and removed after use | PENDING | Test launcher behavior, approval parsing and cleanup. |
| DB-07 | Audit all startup/bootstrap/reset scripts for destructive SQL | PENDING | Confirm normal startup cannot invoke bootstrap and no populated DB can be reset. |
| DB-08 | Prove migration and schema tests use disposable PostgreSQL only | IN PROGRESS | CI uses ephemeral PostgreSQL; inspect all workflows and credentials/network boundaries. |
| DB-09 | Backup and restore rehearsal | BLOCKED | Requires isolated backup/restore evidence; never run against laptop/live DB. |

## C. Windows laptop deployment

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| WIN-01 | PowerShell 5.1 compatibility | PENDING | Static review and Windows runner execution. |
| WIN-02 | OFFLINE startup on local HTTPS without Cloudflare | BLOCKED | Verify on the target Windows laptop. |
| WIN-03 | BOTH mode continues locally if tunnel startup fails | PENDING | Add deterministic Windows test or harness, then laptop confirmation. |
| WIN-04 | ONLINE mode fails clearly when tunnel is unavailable | PENDING | Verify error handling and process cleanup. |
| WIN-05 | Scheduled task identity, logon, restart and shutdown | BLOCKED | Target laptop acceptance test. |
| WIN-06 | DPAPI secret storage, ACLs, rotation and recovery | PENDING | Static audit plus Windows account test. |
| WIN-07 | Local HTTPS certificate SAN, trust, renewal and recovery | BLOCKED | Target Windows account test. |
| WIN-08 | Startup logs redact credentials and sensitive values | PENDING | Static review and real log inspection. |

## D. Gmail SMTP and password reset

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| MAIL-01 | Mailpit SMTP integration test | PASS | Prior CI browser/SMTP workflows passed; rerun on final head. |
| MAIL-02 | Gmail SMTP credentials stored with DPAPI, not plaintext | IN PROGRESS | Installer uses DPAPI; audit ACLs, environment lifetime and failure cleanup. |
| MAIL-03 | Actual Gmail SMTP authentication and delivery to a controlled inbox | BLOCKED | Requires real Windows account/Gmail App Password and mailbox; CI Mailpit is not proof. |
| MAIL-04 | Forgot-password email delivered to account email | BLOCKED | Verify using real Gmail delivery and controlled account. |
| MAIL-05 | Reset token is random, hashed at rest, one-time and expires in 30 minutes | IN PROGRESS | Source implements these properties; add/verify integration tests. |
| MAIL-06 | SMTP failure does not leave an active usable reset token | PENDING | Verify transaction rollback and retry behavior with integration tests. |
| MAIL-07 | Password reset invalidates pre-reset sessions | IN PROGRESS | Password-version filter compares stored password hash on each authenticated request; add end-to-end multi-session test. |
| MAIL-08 | Logs do not expose passwords, reset tokens, reset URLs or app passwords | PENDING | Review exception paths and inspect sanitized logs. |
| MAIL-09 | Bill/invoice email with PDF/JPEG attachment | PENDING | Test Gmail delivery, attachment integrity and size limits. |

## E. Authentication, authorization and application security

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| SEC-01 | Login throttling and trusted proxy chain validation | PENDING | Verify source and test spoofed/untrusted forwarded headers. |
| SEC-02 | CSRF protection on every state-changing API | PENDING | Exhaustive POST/PUT/PATCH/DELETE endpoint and browser-flow audit. |
| SEC-03 | Exact production CORS origins; no wildcard/null | PENDING | Review profile, launcher origin construction and negative tests. |
| SEC-04 | Session rotation, logout invalidation and concurrent session behavior | PENDING | End-to-end browser tests. |
| SEC-05 | Password reset/change revokes existing sessions | IN PROGRESS | Password hash version filter exists; verify multiple pre-existing sessions. |
| SEC-06 | Role and page-level VIEW/OPERATE permissions | PENDING | Test every role against every protected page/action. |
| SEC-07 | Branch switching and active-branch enforcement | PENDING | Browser/API integration tests for all branch-scoped operations. |

## F. Branch and tenant isolation

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| RLS-01 | Real PostgreSQL employee RLS isolation | PASS | PR466 real PostgreSQL RLS job passed on prior head; rerun on final head. |
| RLS-02 | Employee CRUD honors active-branch grants | PENDING | Audit controllers/services/filter and add API-level cross-branch tests. |
| RLS-03 | No cross-branch leakage in inventory, billing, suppliers, purchase, reports | PENDING | Test each domain with synthetic multi-branch fixtures. |
| RLS-04 | Branch context cannot be spoofed by request parameters/headers | PENDING | Negative tests for unauthorized branch IDs and forwarded headers. |

## G. Remote access and HTTPS

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| NET-01 | Local HTTPS works with OFFLINE mode | BLOCKED | Target laptop test; no public URL required. |
| NET-02 | BOTH mode local service survives tunnel failure | PENDING | Automated launcher test plus laptop test. |
| NET-03 | Public HTTPS works from an external device/network | BLOCKED | Requires external network and running laptop tunnel. |
| NET-04 | Remote login, CSRF, session and branch isolation | BLOCKED | External-device acceptance test. |
| NET-05 | HTTPS headers, cookies, redirects and trusted proxy behavior | PENDING | CI passed proxy checks; verify actual laptop/tunnel configuration. |
| NET-06 | Tunnel stops cleanly and public URL becomes unavailable | BLOCKED | Target laptop test. |

## H. Operational readiness and release controls

| ID | Acceptance item | Status | Evidence / next action |
|---|---|---|---|
| OPS-01 | Health checks, restart recovery and graceful shutdown | PENDING | Windows laptop test. |
| OPS-02 | Laptop power/awake and internet dependency documented | PASS | Deployment README documents laptop availability dependency. |
| OPS-03 | Backup schedule and verified restore evidence | BLOCKED | Owner must approve and complete isolated restore rehearsal. |
| OPS-04 | Secrets, logs and local certificate recovery procedure | PENDING | Document and test recovery without exposing secrets. |
| REL-01 | All required CI checks green on latest PR head | PENDING | Recheck after final changes. |
| REL-02 | Laptop acceptance checklist completed | BLOCKED | Requires user-laptop evidence. |
| REL-03 | Production database identity and schema explicitly confirmed | BLOCKED | Confirm only at deployment time; no automated connection to laptop DB by assistant. |
| REL-04 | Final review and explicit merge approval | PENDING | Keep PR open and unmerged until owner approves. |

## Working sequence

1. Finish database fail-closed defaults and database identity guard.
2. Audit bootstrap/reset scripts and add negative/positive disposable-PostgreSQL tests.
3. Validate Windows launcher, PowerShell compatibility and secret lifecycle.
4. Run Mailpit CI regression, then real Gmail delivery and password-reset acceptance.
5. Complete authentication, CSRF, CORS, sessions, permissions and branch-isolation tests.
6. Complete local HTTPS, remote tunnel and external-device acceptance.
7. Verify backup/restore evidence, all required checks, and obtain explicit release approval.

## Safety constraints

- Never connect CI to the user's laptop-hosted PostgreSQL database.
- Never reset, drop, truncate, recreate, migrate or seed a populated/live database without explicit approval.
- Use disposable synthetic PostgreSQL for automated tests.
- Do not claim Gmail delivery based only on Mailpit.
- Do not claim production readiness based only on CI.
- Do not merge PR #8 without explicit user approval.
