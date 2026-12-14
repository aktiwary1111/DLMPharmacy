# PR-330 — PostgreSQL trigger function startup fix

## Root cause
Spring Boot's `spring.sql.init` script runner split the PL/pgSQL function body at its internal semicolon because the schema used PostgreSQL dollar-quoted function syntax (`$$ ... $$`). PostgreSQL then received an incomplete function and reported `Unterminated dollar quote`. This occurred after the configured PostgreSQL connection succeeded.

## Fix
Rewrote the trigger function body using a single-quoted PL/pgSQL body and doubled embedded single quotes. Spring's SQL script parser recognizes the quoted body as a string and does not split at its internal semicolon. The function's behavior and append-only stock-ledger protection are unchanged.

## Database credentials
No datasource URL, username, password environment variable, database name, or credential configuration was changed. The existing `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` configuration remains intact.

## Verification
Source-level checks only. Run `mvn spring-boot:run` against the existing local PostgreSQL database to verify schema initialization and application startup.
