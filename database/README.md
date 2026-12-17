# DLM Pharmacy PostgreSQL database policy

## Exactly two managed environments

| Environment | Purpose | Data policy |
|---|---|---|
| DEVELOPMENT | Local development and integration testing | Reset/drop/recreate is allowed when explicitly requested and guarded. No routine backup requirement. Keep synthetic regression fixtures under version control. |
| PRODUCTION | Live pharmacy business operations | Never reset. Verified encrypted backup and recovery gate before schema changes. Incremental reviewed migrations only. |

There is no separately managed UAT or staging database. CI may create short-lived disposable PostgreSQL service databases for automated tests; these are test resources, not persistent application environments.

## Connection and runtime rules

- Set DB_URL, DB_USERNAME and DB_PASSWORD explicitly for every runtime.
- Development uses SPRING_PROFILES_ACTIVE=dev and DLM_DATABASE_ENV=development.
- Production uses SPRING_PROFILES_ACTIVE=prod and DLM_DATABASE_ENV=production.
- Use separate database names, secrets and least-privilege roles. Never share production credentials with local tools or CI.
- Application startup never creates, drops, truncates or resets a database.
- Hibernate remains ddl-auto: validate; SQL initialization remains disabled.
- The repository currently configures Flyway. Continue using the existing migration mechanism; do not introduce a second migration framework without approval.

## Fresh installation vs normal application startup

- **Fresh installation:** the dedicated initializer may create the schema only after it verifies that the target database has zero user tables and all explicit fresh-install safeguards pass. It is not a general startup path.
- **Normal application startup:** connects only to the explicitly configured existing database, validates the schema, and never initializes, resets, drops, truncates or seeds existing data. Schema migrations remain disabled unless separately approved through the release process.

## Guarded development reset

Use only scripts/reset-development-database.ps1 when a full development reset is genuinely needed. It requires:
- SPRING_PROFILES_ACTIVE=dev, DLM_DATABASE_ENV=development and DLM_ALLOW_DEVELOPMENT_DB_RESET=true;
- an explicit loopback-only development DB_URL and an exact DLM_DEVELOPMENT_DB_ALLOWLIST match;
- dedicated DLM_DEV_RESET_DB_USERNAME / DLM_DEV_RESET_DB_PASSWORD reset-admin credentials, distinct from application credentials;
- DLM_DEV_RESET_DB_OWNER naming the development application role;
- a typed confirmation of the exact target database name.

It rejects production-like database names, remote hosts, missing opt-in, an unknown target database and missing owner role. It is never invoked by application startup or CI. The reset-admin credential must be a local development DBA credential only; never provide production credentials to this script.

A reset destroys all contents of the target development database. No automatic backup is made. Confirm the database is disposable and that needed regression scenarios are reproducible from synthetic seed data. Prefer table-level cleanup when that is sufficient.

## Retired legacy reset SQL

scripts/pr416-reset-create-database.sql is retired. It has been replaced with a fail-closed SQL sentinel that raises an exception and performs no DROP, CREATE, TRUNCATE or other database operation. It remains at its historical path only so old references fail safely rather than silently disappearing. Do not restore destructive SQL to that file.

## Production migration and backup

1. Confirm the exact production database, schema version and release commit.
2. Take an encrypted pre-change backup and verify that it can be restored to an isolated recovery target.
3. Review migration SQL, constraints, indexes, row-level security and grants.
4. Rehearse against representative test fixtures.
5. Record rollback or forward-fix steps and obtain release authorization.
6. Apply migration through an explicit DBA/release action, not ordinary app startup.
7. Verify schema validation, critical queries, branch isolation and application smoke tests.

Production startup keeps migrations disabled by default. Migration enablement is a release-only decision after verified backup/recovery. Never execute development reset tools in production.

## PR468

The PR468 F-058–F-080/F-134 migration is additive and must preserve medicine, batch, stock, purchase, sales, ledger and audit data. Test it against a disposable PostgreSQL database and representative synthetic legacy rows. Do not reset the user's populated local database as part of architecture/documentation work. Real-environment testing is a separate owner-controlled acceptance gate.
