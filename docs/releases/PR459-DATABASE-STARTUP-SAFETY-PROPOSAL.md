# PR459 Proposal — Database Startup Safety and Credential Handling

**Baseline:** DLM-Pharmacy-PR458-Login-Square-Corners-No-Scrollbar.zip  
**Production-readiness plan:** Phase 1 — Release blockers  
**Scope:** Database startup, explicit first-time schema initialization, and datasource credential handling only.  
**Status:** Approved for implementation by the user; implemented against the verified PR458 archive.

## 1. Why PR459 is required

The current `backend/src/main/resources/application.yml` contains:

```yaml
spring:
  datasource:
    password: "REPLACE_WITH_YOUR_POSTGRES_APP_PASSWORD"
  sql:
    init:
      mode: always
      schema-locations: classpath:db/pr416-clean-branch-schema.sql
      separator: "@@"
```

The active schema script `backend/src/main/resources/db/pr416-clean-branch-schema.sql` contains 28 `ALTER TABLE ... DROP COLUMN IF EXISTS` statements. It is a fresh-install schema, but it is currently wired to run on every application start.

`backend/src/main/java/com/dlmpharmacy/DlmPharmacyApplication.java` also invokes `DatabaseBootstrap.ensureDatabase(...)` before the application starts. `DatabaseBootstrap.java` can create a role, alter ownership of an existing database, and create a database automatically. That is too much database-administrator authority and schema mutation in normal application startup.

The datasource password in `application.yml` is a placeholder rather than `${DB_PASSWORD}`, while the README and launcher documentation instruct users to supply `DB_PASSWORD`.

## 2. Proposed behaviour

### Normal application start

- No schema script runs automatically.
- No database, role, or database ownership is created or changed by application startup.
- The datasource password is read from the process environment as `${DB_PASSWORD}`.
- If the password is absent, startup fails with a clear configuration error.
- Hibernate remains `ddl-auto: validate`.

### Explicit fresh-database initialization

- Database and application role are created separately by the DBA using the existing `database/create-database.sql`.
- A new explicit PowerShell script checks that the target database has **zero user tables** before initialization.
- Only after that preflight passes does it launch the application with a dedicated `bootstrap` Spring profile.
- `application-bootstrap.yml` enables the existing PR416 schema script and its `@@` statement separator only for that explicit one-time operation.
- The bootstrap script removes the temporary profile/environment setting when it exits.
- The normal launcher never activates the bootstrap profile.
- Existing/non-empty databases are refused; the script never offers an automatic reset or drop.

This PR does not convert the schema into Flyway migrations. That will be a separate, reviewed migration-framework increment after the current schema and data model have been reconciled.

## 3. Approved file list (12 files)

| File | Change | Purpose |
|---|---|---|
| `backend/src/main/resources/application.yml` | Modify | Require `${DB_PASSWORD}`; set SQL initialization to `never`; remove automatic schema location and delimiter |
| `backend/src/main/resources/application-bootstrap.yml` | New | Isolate the existing schema initializer behind an explicit `bootstrap` profile |
| `backend/src/main/java/com/dlmpharmacy/DlmPharmacyApplication.java` | Modify | Remove automatic `DatabaseBootstrap` initializer |
| `backend/src/main/java/com/dlmpharmacy/DatabaseBootstrap.java` | Delete | Remove automatic role/database creation and ownership mutation from application startup |
| `scripts/INITIALIZE-EMPTY-PR416-DATABASE.ps1` | New | Require explicit invocation, verify empty target database, then run the bootstrap profile |
| `scripts/START-PR416-CLEAN.ps1` | Modify | Become a normal application launcher only; require existing database/schema and `DB_PASSWORD`; never activate bootstrap |
| `backend/Start-Backend.ps1` | Modify | Require injected `DB_PASSWORD` and refuse the bootstrap profile for direct backend launches |
| `backend/DATABASE-STARTUP-WINDOWS.md` | Modify | Document normal startup versus one-time fresh database initialization |
| `database/README.md` | Modify | Document DBA database creation, explicit empty-database initialization, and the no-reset guarantee |
| `scripts/README.md` | Modify | Document the two supported startup paths and their safety checks |
| `verification/pr459/test_database_startup_safety.py` | New | Static regression checks for disabled default initialization, required secret, profile isolation, no auto bootstrap hook, and preflight guard |
| `docs/releases/PR459-DATABASE-STARTUP-SAFETY-PROPOSAL.md` | New | Preserve this approved scope and its release gates in the project |

No frontend page, page-owned JavaScript/CSS, authentication controller, business API, operational SQL table definition, or business workflow is in scope.

## 4. Code-level design snippets

### `application.yml` — normal runtime

```yaml
spring:
  datasource:
    password: ${DB_PASSWORD}
  sql:
    init:
      mode: never
  jpa:
    hibernate:
      ddl-auto: validate
```

### `application-bootstrap.yml` — explicit fresh-install profile

```yaml
spring:
  config:
    activate:
      on-profile: bootstrap
  sql:
    init:
      mode: always
      schema-locations: classpath:db/pr416-clean-branch-schema.sql
      separator: "@@"
```

### `DlmPharmacyApplication.java`

```java
@SpringBootApplication
public class DlmPharmacyApplication {
    public static void main(String[] args) {
        SpringApplication.run(DlmPharmacyApplication.class, args);
    }
}
```

### Bootstrap preflight

The PowerShell script will:
1. Require `DB_PASSWORD` and the configured database connection values.
2. Require PostgreSQL client `psql`.
3. Connect to the exact target database using the application role.
4. Query the number of user tables in the `public` schema.
5. Abort unless that count is zero.
6. Activate the `bootstrap` profile only for the one-time process.
7. Run the schema initializer and check the process exit code.
8. Clear temporary password/profile environment variables in `finally`.

It will not contain `DROP DATABASE`, `TRUNCATE`, or an automatic database reset.

## 5. Acceptance criteria

- [ ] Ordinary application start never executes the PR416 schema script.
- [ ] Ordinary application start never creates or alters a PostgreSQL role/database/owner.
- [ ] Missing `DB_PASSWORD` causes a clear fail-fast error; no placeholder credential is used.
- [ ] Explicit bootstrap refuses a database containing any user tables.
- [ ] Explicit bootstrap succeeds on a disposable, genuinely empty PR416 database.
- [ ] Re-running the ordinary launcher against a populated database does not change its schema or data.
- [ ] The existing PR416 schema script is byte-for-byte unchanged in this PR.
- [ ] `ddl-auto: validate` remains enabled.
- [ ] Windows PowerShell launcher syntax and static contract tests pass.
- [ ] Frontend/backend asset parity remains unchanged.
- [ ] Full Maven build and live PostgreSQL tests are run when those tools/database are available; otherwise the limitation is explicitly recorded.
- [ ] A before/after database schema and row-count comparison proves no data loss on a populated test database.

## 6. Release gates and approval sequence

1. Proposal approval received.
2. Implement only the files listed above.
3. Provide exact final added/deleted line counts and a source diff.
4. Run static checks and PowerShell syntax checks.
5. Run fresh-empty-database bootstrap against a disposable PostgreSQL instance.
6. Run populated-database restart safety test and compare schema/data before and after.
7. Present browser/application startup evidence and test report.
8. Obtain approval of the validated result.
9. Only then package and deliver the cumulative PR459 ZIP.

## 7. Explicit exclusions

- No changes to employee login, Employee ID/Mobile Number selection, roles, branch RLS, or first-admin setup in PR459.
- No conversion to Flyway/Liquibase in PR459.
- No production data migration or deletion.
- No unrelated project cleanup or frontend changes.
- No final ZIP before implementation evidence and user approval.

**Important:** Until PR459 is implemented and the PostgreSQL safety tests pass, do not run the current PR458 startup configuration against a populated or production database.
