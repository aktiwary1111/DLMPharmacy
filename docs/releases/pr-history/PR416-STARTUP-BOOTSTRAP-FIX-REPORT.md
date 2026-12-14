# PR416 startup bootstrap correction

## Root cause from the supplied 8 Dec 2026 startup log

The user ran `mvn spring-boot:run` directly from `backend`. Maven compiled 29 Java sources successfully, then Spring Boot failed while initializing the SQL datasource because PostgreSQL returned `FATAL: database "dlm_pharmacy_pr416" does not exist`. The configured schema initializer cannot create a database that JDBC must connect to first.

The previous launcher contained a database reset flow, but direct Maven startup bypassed that launcher. The reset flow was also unsafe as a normal startup path because it dropped the dedicated target database.

## Changes in this correction

- Added `DatabaseBootstrap`, invoked before `SpringApplication.run`.
- On a normal launch, it first tests the configured application connection. If valid, it leaves the database untouched and continues.
- If the target database/application connection is unavailable, it connects to the PostgreSQL maintenance database, securely prompts for the administrator password (or reads `DB_ADMIN_PASSWORD` from the process environment), ensures the application role exists with the configured password, and creates the dedicated target database only if it is missing.
- If the target database already exists, it is preserved; no `DROP DATABASE`, truncate, or recreation is performed.
- Updated the PowerShell launcher so it is a safe startup wrapper and does not reset data.
- Updated the local bootstrap note to document both direct Maven startup and launcher startup.

## Data safety

- Target database: `dlm_pharmacy_pr416`.
- Legacy database `dlm_pharmacy` is not referenced by the bootstrap and is not modified.
- Existing `dlm_pharmacy_pr416` data is preserved. Database creation occurs only when the target database is absent.
- The clean schema initialization then proceeds through the existing Spring Boot SQL initializer.

## Verification performed in this environment

- `javac` compilation of `DatabaseBootstrap.java`: PASS.
- Static assertion: bootstrap is invoked before Spring Boot: PASS.
- Static assertion: startup PowerShell script contains no `DROP DATABASE`: PASS.
- Static assertion: Java bootstrap contains no `DROP DATABASE`: PASS.
- Static assertion: configured database remains `dlm_pharmacy_pr416`: PASS.
- Static assertion: bootstrap note explicitly protects legacy database: PASS.
- ZIP integrity: checked after packaging.

## Not verified

- Full Maven compilation/test lifecycle: Maven is not installed in this execution environment.
- Live PostgreSQL role/database creation, schema initialization, and end-to-end application startup: no connection to the user's local PostgreSQL instance is available here.
- PostgreSQL administrator credentials are intentionally not embedded in source. On first launch against a missing database, the local terminal prompts for the PostgreSQL administrator password. This is the only local credential input needed; no SQL or manual database creation is required.

## Launch

The user's existing command `mvn spring-boot:run` from `backend` is now supported by the pre-Spring database bootstrap. Alternatively, launch `START-PR416-CLEAN.bat` from the extracted project root. Do not run the old reset SQL script as a startup step.
