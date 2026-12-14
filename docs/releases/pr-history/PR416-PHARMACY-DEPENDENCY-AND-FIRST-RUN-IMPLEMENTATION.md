# PR416 — Pharmacy dependency manifest, clean schema candidate and first-run setup

## Status

**Implementation artifacts created; database/runtime verification remains blocked.** The candidate is deliberately separate from the active `db/schema.sql`. The existing mixed ClinicFlow/Pharmacy bootstrap remains active, and the first-run feature flag defaults to `false`.

## Baseline and scope

- Working copy: `DLM-Pharmacy-PR416-Database-Isolation-Cleanup`.
- Source archive: uploaded file labelled PR415, with internal root `DLM-Pharmacy-PR414-GST-Doctor-Parity-Restored`.
- Original archive was not modified.
- Existing `hospitals` is retained as the internal business/tenant root because current Pharmacy controllers, authentication and operation context still depend on it. No incomplete `businesses` rename was attempted.

## Implemented artifacts

1. `PR416-PHARMACY-CONTROLLER-SERVICE-TABLE-MANIFEST.md`
   - Route annotations and SQL table tokens for Pharmacy controllers, auth, operation context and authorization.
   - Documents shared platform dependencies, clinic-only table families and unresolved mixed-controller boundaries.
2. `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql`
   - Separate clean-bootstrap candidate with 62 table definitions.
   - Includes the required tenant/auth/branch/audit/session structures and Pharmacy domain/catalogue/inventory/purchase/sales/returns/accounting/GST tables.
   - Excludes clinic tables, `pharmacy_transactions` (it has foreign keys to clinic `patients` and `journeys`), clinic seeds, demo hospital, fixed admin user and hardcoded credentials.
   - Adds `platform_setup_state` and `platform_super_admins`.
   - Retains Pharmacy stock-ledger append-only and accounting journal integrity functions/triggers, GTIN validation and SKU/customer sequences.
   - Adds a missing `pharmacy_customer_categories` table. The retained mixed schema referenced it from `pharmacy_customers` but had no corresponding `CREATE TABLE` statement.
   - Adds a case-insensitive global username unique index to match the existing global username login lookup.
   - Includes minimal Pharmacy reference seeds only: product/customer categories, medicine units, chart of accounts and Pharmacy profile. No demo business, user, customer, medicine or transaction is inserted.
3. `backend/src/main/java/com/dlmclinicflow/setup/FirstRunSetupController.java`
   - `GET /api/v1/setup/status`
   - `POST /api/v1/setup/first-admin`
   - One-way transactional state transition guarded by `SELECT ... FOR UPDATE` on the singleton row.
   - Validates normalized username, emails and a 12+ character password containing upper/lower/number/symbol; hashes with configured BCrypt `PasswordEncoder`.
   - Creates initial business, `MAIN` branch, the agreed seven-role catalogue, first Super Admin user, branch access, global marker and audit event.
   - Does not return or log the password.
4. `backend/src/main/java/com/dlmclinicflow/auth/V2UserDetailsService.java`
   - Conditionally recognizes the `platform_super_admins` marker when clean-schema setup mode is enabled. Existing installations with the feature flag disabled keep the prior query and do not require the new table.
5. `backend/src/main/java/com/dlmclinicflow/config/SecurityConfig.java`
   - Allows only the two exact setup paths through the authentication filter. The controller itself is conditionally registered and disabled by default.
6. `backend/src/main/resources/application.yml` and `.env.example`
   - Added `DLM_PHARMACY_FIRST_RUN_SETUP_ENABLED`, default `true`, with database-state gating and an explicit one-time setup page.

## Static checks performed

- Parsed `application.yml` with PyYAML: **PASS**.
- Scanned 52 SQL table-name tokens across Pharmacy controllers, auth, `OperationContextService` and `AuthorizationService`: all 52 are present in the candidate: **PASS**.
- Candidate has 62 `CREATE TABLE` definitions including the two new first-run tables: **PASS**.
- Foreign-key target closure and create-order check: **PASS**.
- Candidate contains no `patients`, `bookings`, `journeys`, `clinic_settings`, ClinicFlow demo hospital, `Admin@123`, or `INSERT INTO app_users`: **PASS**.
- GTIN validator precedes its constraint; medicine SKU sequence precedes its default; stock-ledger and journal triggers are present: **PASS**.
- No PostgreSQL client (`psql`) or Maven executable is installed. Java 21 is present.

## Important limitations — do not mark this release-ready

1. Candidate SQL has not been parsed/executed by PostgreSQL. Static checks do not prove all DDL, functions, triggers, constraints, indexes or seed statements initialize successfully.
2. Maven compile, Spring context startup and integration tests have not run.
3. First-run concurrency, setup replay rejection, password login, branch context and audit persistence have not been exercised against PostgreSQL.
4. Reverse-proxy/API-gateway rate limiting is required before exposing the public setup route to the internet; it is not implemented in this code increment.
5. `platform_super_admins` establishes a separate global identity marker and authentication authority, but existing operation context and business-admin endpoints still scope a user to one `hospital_id`. Full cross-business Super Admin operations and tenant switching are not implemented yet.
6. The legacy `security_pages` / `role_page_permissions` schema is retained for compatibility. The agreed complete Pharmacy page registry and `NONE / VIEW / OPERATE` authorization enforcement across every Pharmacy API remain a separate unfinished phase. The bootstrap grants the initial Super Admin the legacy Accounting page permission because the Accounting controller currently checks it.
7. `CoreApiController` and other clinic controllers remain registered in the Spring application. This candidate removes their tables from the clean schema but the application boundary and endpoint isolation must be completed before activating the candidate.
8. The candidate is not wired into `spring.sql.init`. Do not set the feature flag true against the current mixed schema.

## Exact line changes against the supplied PR414 internal root

| File | Added | Deleted | Current lines |
|---|---:|---:|---:|
| `setup/FirstRunSetupController.java` | 137 | 0 | 137 |
| `config/SecurityConfig.java` | 1 | 1 | 74 |
| `auth/V2UserDetailsService.java` | 16 | 3 | 58 |
| `application.yml` | 7 | 5 | 48 |
| `.env.example` | 3 | 1 | 9 |
| `db/pharmacy-clean-schema-candidate.sql` | 1,279 | 0 | 1,279 |
| `PR416-PHARMACY-CONTROLLER-SERVICE-TABLE-MANIFEST.md` | 147 | 0 | 147 |
| `PR416-PHARMACY-CLEAN-SCHEMA-CANDIDATE-MANIFEST.md` | 45 | 0 | 45 |

Counts use line-based sequence diff against the extracted PR414 internal root. They are not a semantic AST diff.

## Release decision

**No ZIP issued. No active schema switch. No live database changed.** The next mandatory gate is PostgreSQL initialization of this exact candidate on a disposable fresh database, followed by Maven/Spring tests and first-run/login/API smoke tests. Only after those pass should the application default schema path and feature flag be changed.
