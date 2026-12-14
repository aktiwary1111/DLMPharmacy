# PR416 — Static Assets and YAML Password Compile Fix

## Confirmed failure
The user ran `mvn spring-boot:run`. Maven compiled 30 Java source files and failed at `DatabaseBootstrap.java:28` because `env(String, String)` was called but no such helper existed. This was a source compilation defect introduced in the prior ZIP.

## Correction
- Added the missing private `env(name, fallback)` helper to `DatabaseBootstrap`. It reads a process environment variable and uses the supplied fallback when unset/blank.
- Kept the PostgreSQL application password in `backend/src/main/resources/application.yml` under `spring.datasource.password`, as requested.
- Kept the static-resource permit rules scoped to static file extensions and public shell routes; API routes remain authenticated except the explicitly public authentication/setup/health routes.
- No database files or database contents were changed. No database drop/reset was added.

## Verification
- Source-level check confirms the `env` call now has a matching method definition.
- ZIP archive integrity check passed.
- Maven compilation, PostgreSQL startup, browser login, and API authorization were not executable in this environment and remain unverified.

## Changed files
- `backend/src/main/java/com/dlmpharmacy/DatabaseBootstrap.java` — added 5 lines; no existing lines removed.
- Added this report.

## Important
The password value in `application.yml` remains a local placeholder. Replace it with the local PostgreSQL application-role password before running. Do not share a populated copy. If the PR416 database already exists and the application role can connect, the bootstrap should not need PostgreSQL administrator credentials. If the target database is missing, the current bootstrap may still require the PostgreSQL administrator password to create it.
