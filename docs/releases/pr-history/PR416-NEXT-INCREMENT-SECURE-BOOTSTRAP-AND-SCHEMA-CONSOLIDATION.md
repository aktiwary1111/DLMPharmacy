# PR416 Next Increment — Secure Bootstrap and Schema Consolidation

**Baseline:** `DLM-Pharmacy-PR416-SQL-Initialization-Delimiter-Fix.zip` (recovered from the prior PR416 deliverable)

**Scope:** Continue the original PR416 plan without reimplementing the already-added menu/submenu access layer. This increment addresses source-level Pharmacy identity, datasource secret handling, clean-schema consistency, and verification drift.

## Implemented

1. Removed the datasource password fallback from `application.yml`; `DB_PASSWORD` is now required at runtime.
2. Updated `DatabaseBootstrap` to fail clearly when `DB_PASSWORD` is absent rather than using a source-embedded credential.
3. Updated `START-PR416-CLEAN.ps1` to request the application-role password using a secure prompt, pass it only to the launched Maven process, and clear it afterward.
4. Updated the health endpoint and public login branding payload from ClinicFlow/clinic messaging to DLM Pharmacy messaging. The existing `clinic_name` response key remains for frontend compatibility; its value and copy are Pharmacy-specific.
5. Synchronized `pharmacy-clean-schema-candidate.sql` and `verification/pr416/pharmacy-clean-schema-candidate.sql` byte-for-byte with the active datasource schema `pr416-clean-branch-schema.sql`. The previous package had diverged schema copies, including missing catalogue fields and the new `@@` statement separator.
6. Corrected the platform security static verifier to test the actual Platform Super Admin guard and business-scoped role configuration in the current controller, rather than stale identifiers from an earlier design.
7. Updated the PR328 legacy static regression's expected datasource placeholder and the local startup instructions.

## Static verification performed

- Role/page access verification: **48/48 passed**, including the endpoint inventory mapping of all **89** inventoried handlers.
- Platform/business/branch security verification: **16/16 passed**.
- Custom bootstrap/config checks: passed — no password fallback in active config/bootstrap; secure launcher prompt and cleanup present.
- Pharmacy branding checks: passed.
- All three PR416 clean-schema copies are byte-identical.
- Schema inventory: **62 tables**; all **28** tables in the branch-RLS list exist in the schema.
- Active Pharmacy Java source and PR416 schema contain no `hospital_id`, `hospitalId`, or `hospitals` tenant identifiers.
- SQL parser configuration check: **308** top-level `@@` separators and balanced dollar-quote delimiters.
- `node --check frontend/LoginPage.js`: passed.
- ZIP archive integrity: passed after packaging.

## Exact change summary

Compared with the baseline ZIP, **11 existing files were modified; no files were deleted and no new application source files were added**.

| File | Added lines | Deleted lines |
|---|---:|---:|
| `PR416-RESET-AND-START.md` | 1 | 1 |
| `START-PR416-CLEAN.ps1` | 21 | 6 |
| `qa/pr328-operations-static-regression.py` | 1 | 1 |
| `backend/DATABASE-STARTUP-WINDOWS.md` | 1 | 1 |
| `backend/src/main/resources/application.yml` | 1 | 1 |
| `backend/src/main/java/com/dlmpharmacy/DatabaseBootstrap.java` | 9 | 1 |
| `backend/src/main/java/com/dlmpharmacy/api/HealthController.java` | 1 | 1 |
| `backend/src/main/java/com/dlmpharmacy/core/PublicBrandingController.java` | 9 | 9 |
| `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql` | 316 | 309 |
| `verification/pr416/verify-platform-security-boundary.py` | 3 | 3 |
| `verification/pr416/pharmacy-clean-schema-candidate.sql` | 316 | 309 |
| **Total** | **679** | **642** |

Line counts use a line-oriented sequence diff; SQL mirror counts include the statement-delimiter conversion and schema content brought into alignment with the active schema.

## Remaining PR416 work / limitations

- **Not run:** Maven build/compile, Spring Boot startup, PostgreSQL schema execution, RLS integration tests, live API authorization tests, or browser end-to-end tests. Maven/PostgreSQL are not available in this execution environment.
- The current Role & Permission Management controller protects configuration with the Platform Super Admin allow-list, but role records are queried within the Super Admin account's current business. A truly global cross-business role-template/configuration workflow remains to be designed and verified; this increment does not claim it is complete.
- The 62-table candidate is still a fresh-install schema. It has not been proven as a migration for a populated or partially initialized database. Do not drop, truncate, or reset the existing `dlm_pharmacy` database. Do not run a destructive reset against `dlm_pharmacy_pr416` without an explicit, separate decision.
- The established PostgreSQL role name is retained for compatibility; renaming that role requires a coordinated PostgreSQL role migration.

**Status:** Source-level increment packaged; PR416 remains in progress and is not production-verified.
