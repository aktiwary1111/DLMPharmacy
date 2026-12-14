# PR416 — Business Root Removal, Branch-Only Runtime Context, and Clean Database Reset

## Decision implemented

- Replaced the former `hospitals` root table with `businesses`.
- Replaced `hospital_id` with `business_id` in the active Pharmacy backend, bootstrap schema, and business administration/authentication queries.
- Removed the hospital-wide read permission from the active permission schema/API and the Security Access matrix UI. Supported read scopes are `ACTIVE_BRANCH` and `SELECTED_BRANCHES` only.
- Kept `businesses` as the legal/business identity root; `branches` remain the operational boundary.
- Kept `pharmacy_medicines` and the medicine catalogue global.

## Branch enforcement

- Added `BranchDatabaseContextFilter`, which starts a request-scoped transaction and binds the authenticated session's Active Branch to PostgreSQL using transaction-local `set_config('dlm.active_branch_id', ..., TRUE)`.
- Added a database `branch_id` to branch-owned customer, doctor, staff, supplier, purchase, sale, return, stock, supplier-ledger/payment, accounting, audit, and child transaction tables.
- Enabled and forced PostgreSQL row-level security on those tables. Reads are restricted to branches the user can view; inserts, updates, and deletes additionally require `can_operate`. The filter validates the session branch against `user_branch_access`, rejects missing Active Branch on operational APIs, and clears stale/unauthorized branch selections.
- Added branch-local uniqueness for operational identifiers and composite branch foreign keys for key parent/child relationships.
- First-run setup explicitly binds the newly created MAIN branch for its audit insert.

## Database reset

- The default datasource now targets `dlm_pharmacy_pr416`.
- `scripts/pr416-reset-create-database.sql` drops/recreates only that dedicated PR416 database, owned by `dlmclinicflow_pr17_app`.
- The legacy `dlm_pharmacy` database is intentionally left untouched as a rollback source. No live database was connected to or modified in this environment.
- The application is wired to `db/pr416-clean-branch-schema.sql`; the clean schema contains no clinic demo users or business rows and starts with first-run setup unconfigured.

## Verification performed

- `verification/pr416/verify-platform-security-boundary.py`: **16/16 source-contract checks passed**.
- Active Java and SQL source scan: no `hospital_id`, `hospitalId`, `hospitals`, or `allow_hospital_read` identifiers remain under `backend/src/main/java/com/dlmpharmacy` or active `backend/src/main/resources/db` schema files.
- Frontend Security Access matrix source and Spring static-resource copies were updated together; both pairs are byte-identical. Six additional packaging/schema consistency checks passed, and both modified JavaScript files passed `node --check`.
- Java 21 parser pass via `javac -proc:none`: no syntax diagnostics were found. Full compilation was not possible because Maven and dependency artifacts are unavailable; javac emitted missing-dependency/type diagnostics.
- The two-branch RLS integration test is prepared at `verification/pr416/assert-branch-rls.sql` but was not run. PostgreSQL execution, fresh database initialization, RLS behaviour, and API integration tests were **not run** because `psql`/PostgreSQL are unavailable in this environment.

## Remaining verification gate

Do not call this database migration production-verified until the reset script is run against a disposable PostgreSQL instance, the full schema initializes successfully, Maven compilation succeeds, and branch A / branch B API tests prove that one branch cannot read or mutate the other's suppliers, invoices, batches, stock ledger, returns, supplier ledger, reports, or audit trail.

## File-level change counts (against uploaded Increment 09 source)

Total impacted source/config/test files: **32**; added lines: **3856**; deleted lines: **2383**. The change-report file itself is excluded from these counts. Line counts use unified text diffs and count inserted/deleted lines (not modified-line pairs separately).

| File | Change | Added | Deleted |
|---|---:|---:|---:|
| `.env.example` | Modified | 2 | 2 |
| `PR416-RESET-AND-START.md` | New | 10 | 0 |
| `backend/DATABASE-STARTUP-WINDOWS.md` | Modified | 1 | 1 |
| `backend/Start-Backend.ps1` | Modified | 1 | 1 |
| `backend/src/main/java/com/dlmpharmacy/auth/AuthController.java` | Modified | 4 | 4 |
| `backend/src/main/java/com/dlmpharmacy/auth/V2UserDetailsService.java` | Modified | 1 | 1 |
| `backend/src/main/java/com/dlmpharmacy/core/AuthorizationService.java` | Modified | 9 | 9 |
| `backend/src/main/java/com/dlmpharmacy/core/BranchDatabaseContextFilter.java` | New | 109 | 0 |
| `backend/src/main/java/com/dlmpharmacy/core/OperationContextService.java` | Modified | 12 | 19 |
| `backend/src/main/java/com/dlmpharmacy/core/SecurityAccessController.java` | Modified | 20 | 22 |
| `backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyBusinessAdminController.java` | Modified | 20 | 20 |
| `backend/src/main/java/com/dlmpharmacy/setup/FirstRunSetupController.java` | Modified | 18 | 13 |
| `backend/src/main/resources/application.yml` | Modified | 2 | 2 |
| `backend/src/main/resources/db/migrations/PR392_BUSINESS_GST_BRANCH_REPAIR.sql` | Modified | 7 | 5 |
| `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql` | Modified | 309 | 20 |
| `backend/src/main/resources/db/pr416-clean-branch-schema.sql` | New | 1565 | 0 |
| `backend/src/main/resources/db/schema.sql` | Modified | 1317 | 2206 |
| `backend/src/main/resources/static/SecurityAccessConfiguration.js` | Modified | 1 | 1 |
| `backend/src/main/resources/static/SecurityAccessMatrix.js` | Modified | 1 | 1 |
| `database/README.md` | Modified | 3 | 3 |
| `database/create-database.sql` | Modified | 2 | 2 |
| `frontend/SecurityAccessConfiguration.js` | Modified | 1 | 1 |
| `frontend/SecurityAccessMatrix.js` | Modified | 1 | 1 |
| `scripts/backup-pharmacy.ps1` | Modified | 1 | 1 |
| `scripts/pr416-reset-create-database.sql` | New | 4 | 0 |
| `scripts/restore-pharmacy.ps1` | Modified | 1 | 1 |
| `verification/pr416/README.md` | Modified | 15 | 18 |
| `verification/pr416/Run-PR416-Local-Verification.ps1` | Modified | 6 | 2 |
| `verification/pr416/assert-branch-rls.sql` | New | 83 | 0 |
| `verification/pr416/assert-clean-bootstrap.sql` | Modified | 2 | 2 |
| `verification/pr416/pharmacy-clean-schema-candidate.sql` | Modified | 309 | 20 |
| `verification/pr416/verify-platform-security-boundary.py` | Modified | 19 | 5 |
