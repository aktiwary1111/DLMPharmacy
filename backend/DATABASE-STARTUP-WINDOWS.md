DLM Pharmacy backend startup (Windows PowerShell)
=================================================

## Normal startup (existing database)

1. Ensure PostgreSQL is running and the configured database, application role, and compatible schema already exist.
2. From the project root, run `scripts\START-PR416-CLEAN.ps1`. Alternatively, `backend\Start-Backend.ps1` requires `DB_PASSWORD` to be injected in the PowerShell process environment and refuses the bootstrap profile.
3. Enter the application-role password at the secure prompt. The launcher supplies `DB_PASSWORD` only to the child process and clears it on exit.

Defaults from `application.yml`:
  JDBC URL: `jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy_pr416`
  Username: `dlmclinicflow_pr17_app`

Normal startup sets `spring.sql.init.mode=never` and Hibernate `ddl-auto=validate`. It does not create or alter PostgreSQL roles/databases/ownership and does not execute a schema script. A missing `DB_PASSWORD` fails configuration; no password is stored in source.

## One-time initialization of a genuinely empty database

1. As a PostgreSQL administrator, create the application role and dedicated empty database using the reviewed DBA procedure in `database/README.md` and `database/create-database.sql`.
2. Confirm the database is disposable and contains zero user tables. Back up anything that must be retained.
3. From the project root, run `scripts\INITIALIZE-EMPTY-PR416-DATABASE.ps1`. It requires Maven, `psql`, and the application-role password.
4. The script checks the target database through the application role and refuses to proceed if any user table exists. Only this explicit script activates the `bootstrap` profile, which executes the existing PR416 fresh-install SQL.

The initializer is not an upgrade, repair, or reset tool. Never run it against production or any populated database. Existing installations require a separately reviewed migration.
