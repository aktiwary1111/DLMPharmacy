DLM Pharmacy backend startup and database safety
==================================================

## Normal startup (existing Pharmacy database)

Normal application startup requires all three database values to be explicitly supplied
through the process environment or the approved Windows deployment configuration:

  DB_URL
  DB_USERNAME
  DB_PASSWORD

The application does not provide a fallback JDBC URL or username. In particular, it must
not silently connect to a historical PR416 database. A missing value must fail startup
rather than select another database.

For the supported Windows laptop deployment, use
`deployment\\windows\\Install-DlmPharmacyEmail.cmd` and
`deployment\\windows\\Start-DlmPharmacy.ps1`. Configure the intended Pharmacy
PostgreSQL connection before starting the backend. Do not put credentials in YAML,
source control, shell history, task arguments, or chat.

Normal startup keeps Hibernate `ddl-auto=validate` and SQL initialization disabled.
Flyway is disabled by default (`SPRING_FLYWAY_ENABLED=false`). Startup may list migration
filenames for review, but it must not apply them automatically.

## Database migration approval

A migration is a separate, deliberate operation. Before enabling Flyway:

1. Confirm the exact JDBC host, port, and database name with the database owner.
2. Confirm the database is the intended DLM Pharmacy database and not a historical,
   staging, test, or unrelated database.
3. Review every pending migration and its compatibility with the installed schema.
4. Take a backup and verify that it can be restored to an isolated database.
5. Obtain explicit approval for that specific migration operation.
6. Set `DLM_ALLOW_DATABASE_MIGRATIONS=true` only for the approved operation, then
   remove the approval setting immediately afterwards.
7. Verify Flyway history and application behavior using evidence from the intended
   deployment.

Do not assume that Flyway baseline-on-migrate makes an unknown or populated database safe.
Do not reset, drop, truncate, recreate, or seed a populated database. The normal startup
path is not a database repair or upgrade utility.

## Fresh database initialization

Fresh-install/bootstrap procedures are separate from normal startup. They must only run
against a newly provisioned, confirmed-empty, disposable database after a preflight proves
there are zero user tables. Never run a bootstrap initializer against an existing or
populated Pharmacy database. Existing installations require a separately reviewed,
additive migration plan.

## CI safety

Automated integration and migration tests use only disposable PostgreSQL services created
for the GitHub Actions run. CI must never receive the credentials or network route for the
user's laptop-hosted database. A CI pass does not prove the laptop database identity,
backup/restore readiness, or migration approval.

## Current deployment distinction

The supported laptop launcher is under `deployment/windows`. Older PR416 helper scripts
under `scripts` and `backend` are historical tooling and must not be treated as the
supported PR466 production startup path without a separate review.

## Acceptance evidence

Before production-readiness sign-off, retain evidence that:

- startup refuses missing DB_URL, DB_USERNAME, or DB_PASSWORD;
- no historical database fallback is present;
- Flyway remains disabled unless explicitly approved;
- the configured database identity is confirmed before migration;
- no reset/drop/truncate/seed operation ran against a populated database;
- backup restoration has been rehearsed against an isolated database; and
- the application starts and passes regression checks against the intended schema.
