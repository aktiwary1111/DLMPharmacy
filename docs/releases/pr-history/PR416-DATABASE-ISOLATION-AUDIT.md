# PR416 — Pharmacy Database Isolation Cleanup (Work-in-progress audit)

## Baseline
- Uploaded archive filename: `DLM-Pharmacy-PR415-Admin-Users-API-Serialization-Fix(1).zip`
- Internal project root: `DLM-Pharmacy-PR414-GST-Doctor-Parity-Restored`
- This is a source-only working-copy change. No live PostgreSQL database was accessed or modified.

## Changes made in the isolated working copy

| File | Change | Lines added | Lines deleted |
|---|---|---:|---:|
| `backend/src/main/resources/db/schema.sql` | Removed three byte-identical older copies of the complete schema; retained the newest complete block | 0 | 6,231 |
| `backend/src/main/resources/application.yml` | Default DB username changed to `dlm_pharmacy_app`; removed hardcoded password fallback; Pharmacy upload path replaces ClinicFlow path | 3 | 5 |
| `backend/src/main/java/com/dlmclinicflow/core/DocumentApiController.java` | Upload root property changed to `dlm.pharmacy.uploads` | 1 | 1 |
| `.env.example` | Example DB username changed to `dlm_pharmacy_app` | 1 | 1 |

The schema reduction is based on the four schema block markers. The first three blocks were byte-identical; the final block is the latest complete version and was retained in full.

## Static checks performed
- YAML parsed successfully with Python YAML parser.
- Exactly one `DLMClinicFlow V2 controlled bootstrap schema` block remains.
- Retained schema still declares 109 tables.
- No remaining hardcoded `Ashakr@121`, `dlmclinicflow_pr17_app`, `CLINICFLOW_UPLOADS`, or `ClinicFlow/uploads` references in the edited configuration, `.env.example`, and edited controller.

## Important remaining blockers — not a clean Pharmacy-only database yet

The retained schema still includes ClinicFlow structures and initialization data. Removing these tables now would break code that still queries them. Static source search found active Java references to clinic-oriented tables including `patients`, `journeys`, `bookings`, `queue_entries`, `clinical_care`, `vital_readings`, `investigation_*`, `procedure_*`, `services`, `service_charges`, `scheduling_*`, `staff_resources`, `doctors`, `departments`, `specializations`, `clinic_settings`, `clinic_bill_configuration`, `bills`, and `payments`.

The schema bootstrap still seeds a `DLMClinicFlow Demo Hospital`, a fixed `admin` account, clinic roles/page keys, clinic settings and clinic service-charge records. These must not be mistaken for Pharmacy data. Removing the seed immediately would also remove the current first-login path; a Pharmacy-first bootstrap/onboarding flow must replace it before those records are deleted.

The backend is still a mixed application under `com.dlmclinicflow.core`; several controllers directly query clinic tables. A safe removal therefore requires:
1. Identify and separate Pharmacy controllers from clinic-only controllers.
2. Disable or remove clinic-only API routes from the active Pharmacy runtime.
3. Confirm Pharmacy uses `pharmacy_doctors` and `pharmacy_staff` rather than clinic `doctors` and `staff_resources` wherever intended.
4. Replace the clinic demo bootstrap with a secure Pharmacy business/branch/Super Admin onboarding flow (no committed default password).
5. Build a dependency-ordered Pharmacy-only schema and Pharmacy-only migrations.
6. Add a clean-database initialization test and endpoint smoke tests against PostgreSQL.

## Verification not performed
- Maven build: not run (`mvn` unavailable in this environment).
- PostgreSQL schema execution: not run (`psql` unavailable; no database connection).
- Live data cleanup: not performed.
- Runtime/API/browser tests: not run.

## Delivery status
This is an interim source cleanup and audit, **not a completed Pharmacy-only database release**. Do not use it to initialize or overwrite a production database. The old ClinicFlow database, if one exists, remains untouched.

## Follow-up dependency trace

A separate static dependency inventory is available in `PR416-PHARMACY-CLINIC-DEPENDENCY-MATRIX.md`. It maps the active Pharmacy router, Pharmacy controllers and their direct SQL table references, shared platform dependencies, clinic-domain controller/table dependencies, frontend clinic API strings, migration inventory, and a safe isolation sequence. This confirms that the remaining clinic schema cannot yet be safely deleted: Pharmacy still depends on `hospitals`/`branches`/auth infrastructure, while clinic routes remain in `CoreApiController` and clinic endpoint references remain in frontend source. No source controller or database table was deleted in this follow-up.

## Follow-on work: Pharmacy frontend runtime isolation

A follow-on source-only step is documented in `PR416-PHARMACY-RUNTIME-ISOLATION.md`. The active Pharmacy entry point no longer loads the retired monolithic `Pharmacy.js`; its toast/escaping/account-menu helpers now live in `core/PharmacyCore.js`, and Dashboard rendering/API loading is in `Dashboard/Dashboard.js`. The Spring Boot static copies are byte-identical for the changed runtime files. A stale nested `static/frontend/` partial copy was removed after checking for `/frontend/` references. JavaScript syntax checks and entry-point script-path checks passed. Maven, PostgreSQL and browser verification remain outstanding; the backend schema is still mixed-domain.


## Backend service decoupling follow-on (PR416)

- Added `backend/src/main/java/com/dlmclinicflow/api/AppApiException.java` as the shared API exception contract.
- Updated `ApiExceptionHandler` to handle the shared base exception.
- Kept `CoreApiController.ApiException` as a compatibility subclass for legacy clinic modules.
- Updated `OperationContextService` and `AuthorizationService` to use the shared exception directly, removing their direct dependency on `CoreApiController`.
- This is a limited decoupling seam only. Both services still depend on the existing hospital/branch and clinic-shaped authorization schema.
- Detailed blockers and the secure first-run Super Admin target lifecycle are documented in `PR416-BACKEND-ISOLATION-AND-BOOTSTRAP-DESIGN.md`.
- Clean Pharmacy schema and first-run setup are not implemented or verified.

## PR416 follow-on — Pharmacy dependency manifest and clean bootstrap candidate

- Added `PR416-PHARMACY-CONTROLLER-SERVICE-TABLE-MANIFEST.md`, covering Pharmacy controllers, auth, operation context and authorization SQL table references.
- Added `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql` as a separate, non-active bootstrap. It contains 62 table definitions, keeps the current `hospitals` tenant root and branch/auth tables required by current Pharmacy APIs, excludes clinic tables and fixed demo credentials, and adds first-run state/global-admin marker tables.
- Added `PR416-PHARMACY-CLEAN-SCHEMA-CANDIDATE-MANIFEST.md` documenting scope, exclusions, static checks and known authorization gaps.
- Implemented a conditionally registered first-run controller with a locked singleton state transition, validation, BCrypt password hashing, initial business/MAIN branch creation, initial seven-role catalogue, global Super Admin marker, and audit event. It is disabled by default via `DLM_PHARMACY_FIRST_RUN_SETUP_ENABLED=false`.
- Updated authentication authority loading to recognize the platform marker only when the feature flag is enabled. Added setup endpoint public route matchers; the controller is not registered unless explicitly enabled.
- Static SQL scan found 52 table-name tokens in Pharmacy/auth/context Java sources; all are present in the candidate. The candidate's 62 table definitions passed static foreign-key closure and creation-order checks. The candidate also repairs the existing missing `pharmacy_customer_categories` DDL dependency.
- Preserved stock-ledger append-only and journal-integrity triggers, GTIN validation function and medicine SKU sequence in the candidate.

**Not complete / not verified:** candidate SQL has not been executed on PostgreSQL; Maven/Spring compilation and integration tests have not run; setup/login have not been exercised; reverse-proxy rate limiting is still a deployment requirement; platform-wide cross-business authorization and the agreed Pharmacy page-level `NONE / VIEW / OPERATE` enforcement remain incomplete. The candidate is not wired as the active schema and the first-run feature flag remains false. No live database was modified and no ZIP was created.
