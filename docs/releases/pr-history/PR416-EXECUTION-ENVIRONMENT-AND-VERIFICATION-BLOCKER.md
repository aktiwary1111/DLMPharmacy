# PR416 — Disposable PostgreSQL Execution and Verification Status

## User direction
The user asked the assistant to execute the exact Pharmacy clean-schema candidate on a disposable PostgreSQL database, resolve initialization errors, and verify first-run setup, login, and Pharmacy APIs. The user explicitly does not want to perform these steps locally.

## Environment inspection (2026-12-07)
The available project workspace is `/mnt/data/pr416_work/DLM-Pharmacy-PR416-Database-Isolation-Cleanup`.

The execution container was inspected directly:
- `java` is available.
- Node.js is available.
- `psql` is not installed.
- PostgreSQL server binaries (`postgres`, `pg_ctl`, `initdb`) are not installed.
- Docker is not installed.
- Maven is not installed.
- The project has `backend/pom.xml` but no Maven wrapper (`mvnw`).
- No PostgreSQL JDBC driver/Maven dependency cache was found in the inspected local Maven path.
- `apt-get update` was attempted to provision PostgreSQL but could not reach Debian package repositories and timed out. No packages were installed.

There is no configured PostgreSQL service, disposable database, database credential, or external database connector available in this execution environment. The user's local Windows PostgreSQL instance is not reachable from this isolated container.

## Consequence
The candidate schema has NOT been executed against PostgreSQL. No claims can be made about PostgreSQL parser acceptance, DDL execution order, trigger/function creation, JDBC compatibility, Spring application startup, first-admin setup, login, or Pharmacy API persistence.

No attempt was made to connect to or modify any user database. No active schema switch was made. No release ZIP was created.

## Source inspection correction
The prior suggested PowerShell command used port `5432`, but the current PR416 `application.yml` default datasource URL is `jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy`. The correct port must be taken from the actual test database configuration, not assumed. This does not change the inability to reach the user's local service from this container.

## Next verification required in a PostgreSQL-capable execution environment
1. Create an isolated disposable PostgreSQL instance/database and record PostgreSQL version.
2. Execute the exact `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql` with stop-on-error enabled.
3. Capture the complete initialization log and inspect created tables, constraints, indexes, sequences, functions and triggers.
4. Start the backend with SQL init disabled for the old `schema.sql`, Hibernate DDL disabled for the legacy mixed entities, and first-run setup enabled.
5. Verify setup status, create exactly one first Super Admin, verify duplicate/concurrent setup attempts are rejected, then verify login and `/api/v1/auth/me`.
6. Exercise Pharmacy endpoints and confirm persisted rows and branch/tenant relationships.
7. Test unauthenticated rejection, setup closure, and rollback on failed first-admin creation.
8. Only after all above pass, consider activating the new schema path. Until then keep the candidate inactive and the existing schema unchanged.
