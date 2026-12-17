# DLM Pharmacy Architecture Specification

## Database architecture decision (effective PR468 onward)

DLM Pharmacy has exactly **two database environments**:

1. **DEVELOPMENT** — developer-owned local database. It may be reset deliberately when schema redesign or obsolete test data makes a clean rebuild more efficient.
2. **PRODUCTION** — live business database. It is protected and must never be reset by development tooling.

No separate UAT or staging database is required. CI may create short-lived disposable PostgreSQL service databases for automated tests; these are test resources, not a third managed application environment.

### Environment separation

- Development and production use different database names, credentials, connection URLs and runtime profiles.
- Production credentials must never be available to development reset scripts or CI.
- The production application role must not be a database owner or superuser and must not have permission to drop or recreate the production database.
- No automatic fallback from an invalid or missing database URL is permitted.
- Application startup must not create, drop, truncate or reset an existing database.
- Hibernate remains `ddl-auto: validate`; SQL initialization remains disabled.
- This repository currently configures **Flyway**. Continue using the existing migration mechanism; do not introduce a competing Liquibase changelog system without a separate approved migration-tool decision.

### Development reset policy

A reset is allowed only when explicitly requested and only after all safeguards in `scripts/reset-development-database.ps1` succeed. The script requires:
- `SPRING_PROFILES_ACTIVE=dev`;
- `DLM_DATABASE_ENV=development`;
- `DLM_ALLOW_DEVELOPMENT_DB_RESET=true`;
- an explicitly configured development JDBC URL and database name;
- an exact typed confirmation matching the database name;
- a loopback-only PostgreSQL endpoint;
- an exact database name on the development allowlist, and rejection of production-like names.

The reset helper operates only on the configured development database. It does not read production credentials, select a default database, or run automatically during build/startup. A failed check must stop before destructive SQL. Prefer a smaller table-level cleanup when that is sufficient.

**No database reset has been run as part of PR468.** The reset script is a guarded developer tool, not an instruction to execute it now.

### Production migration and recovery policy

- Production schema changes are incremental, versioned, reviewed migrations. No development reset utility may be used in production.
- Before a production schema change, take an encrypted, verified backup and record the restore point.
- Verify that the backup can be restored to an isolated recovery target before the release is considered safe.
- Review migration SQL against the exact current schema version; rehearse it against representative test data; define rollback or forward-fix steps.
- Apply approved migrations through an explicit DBA/release operation, not ordinary application startup.
- Production configuration defaults migrations OFF. Enabling a migration requires separate release approval and the verified-backup gate.
- Complete and record recovery objectives and a restore drill before go-live.

### Existing data and feature integrity

Development resets may destroy development fixtures and test transactions by design. Preserve regression scenarios as version-controlled synthetic test data. Production customer, billing, payment, inventory, purchase, batch, stock-ledger and accounting records must never be deleted or rewritten as a side effect of schema migration.

The PR468 medicine family/variant and F-080A substitute migration remains additive. It must not be replaced with a destructive schema reset. Family, variant, substitute, branch-availability, pricing and audit behavior remain independent; no stock, batch cost, MRP, PTR, PTS or historical transaction is consolidated by a migration.

## Runtime topology

- Spring Boot backend and PostgreSQL are installed on the Main Server.
- Workstations connect to the configured Main Server; they do not run their own application database.
- Protected invoice/document storage is separate from PostgreSQL.
- Optional remote access uses the approved HTTPS/tunnel path; local/offline operation remains available.
- Business data is Pharmacy-scoped and branch-aware, with authenticated branch context and database row-level security where configured.
- Each frontend page owns its own JS, CSS, rendering, state, events, validation and API interactions.

## PR468 release/acceptance gates

PR468 combines WP1 F-058–F-080 (medicine family, variant, normalized dosage-form/strength masters and catalogue) with F-080A (medicine substitute and alternative mapping). It remains open and unmerged until:
- disposable PostgreSQL migration checks pass, including idempotence and representative legacy records;
- API authorization, pharmacist approval/audit, branch isolation and usable-stock tests pass;
- browser/POS substitution behavior and final dispensing-time stock re-check are covered;
- billing, purchase, stock, returns, reporting and branch-boundary regression tests pass;
- the owner tests the branch in the real local development environment and explicitly accepts it.

The development reset policy is an architectural enablement only; it does not grant permission to run a reset during PR468 acceptance.


### Legacy reset utility retirement

`scripts/pr416-reset-create-database.sql` is retired and contains only a fail-closed exception; it performs no database changes. The guarded PowerShell reset helper requires dedicated development reset-admin credentials distinct from application credentials, a loopback endpoint, explicit dev flags, exact allowlisting and typed confirmation. Production credentials and production database names are rejected. The reset helper is never called by application startup or CI.
