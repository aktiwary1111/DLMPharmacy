# PR416 local first-launch bootstrap

Run `START-PR416-CLEAN.bat` from the extracted project root, or run `mvn spring-boot:run` from `backend`.

Before Spring Boot initializes its schema, the application checks the configured PostgreSQL database. If the application role can already connect, startup proceeds normally. If the database is missing or the application role needs preparation, the bootstrap connects to the PostgreSQL maintenance database (`postgres`), prompts for the administrator password (unless `DB_ADMIN_PASSWORD` is supplied in the process environment), prepares the application role, and creates the dedicated target database when absent.

Defaults:
- Host: `127.0.0.1`
- Port: `5433`
- Database: `dlm_pharmacy_pr416`
- Application role: `dlmclinicflow_pr17_app`

The bootstrap never drops, truncates, or recreates an existing database. It does not touch the legacy `dlm_pharmacy` database. The clean schema is then applied by Spring Boot from `classpath:db/pr416-clean-branch-schema.sql`.

If the PostgreSQL administrator account is not `postgres`, set `DB_ADMIN_USERNAME`. To avoid an interactive prompt in a controlled local environment, set `DB_ADMIN_PASSWORD` before launching; do not commit this secret to source control.

This startup bootstrap requires the PostgreSQL server to be running and the administrator account to have permission to create roles and databases. It does not silently bypass PostgreSQL authentication.
