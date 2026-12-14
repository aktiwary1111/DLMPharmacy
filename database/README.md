# DLM Pharmacy PostgreSQL database

## Provisioning

Create the dedicated PostgreSQL application role and database as a DBA, outside application startup. The default connection settings are:

- host: `127.0.0.1`
- port: `5433`
- database: `dlm_pharmacy_pr416`
- role: `dlmclinicflow_pr17_app`
- fresh-install schema: `backend/src/main/resources/db/pr416-clean-branch-schema.sql`

Run `create-database.sql` as a PostgreSQL administrator after creating the application role with a securely supplied password. The script assumes the role already exists. Do not place credentials in SQL files or source control. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in the process environment or deployment secret manager.

## Explicit empty-database initialization

For a new, dedicated database only, run `scripts/INITIALIZE-EMPTY-PR416-DATABASE.ps1` from the project root. It requires `psql`, Maven, a working application-role login, and a target database with zero user tables. It refuses any database containing user tables. The existing PR416 schema SQL is executed only under the explicit `bootstrap` Spring profile. The SQL file is retained unchanged by PR459.

## Normal application startup

Use `scripts/START-PR416-CLEAN.ps1` or `backend/Start-Backend.ps1` after the schema is installed. Normal startup disables Spring SQL initialization and uses Hibernate `ddl-auto: validate`; it does not create/alter roles, databases, ownership, tables, or columns.

## Existing databases and upgrades

Never use the fresh-install initializer as an upgrade or reset tool. Existing databases require a separately reviewed, versioned migration, backup, and rollback/recovery plan. The script `scripts/pr416-reset-create-database.sql` is a destructive reset utility and is not used by application startup or by the PR459 initializer; do not run it against any database containing data.

For PR420 employee-login and role-access changes, review and apply the documented additive migration only after a backup and schema review.
