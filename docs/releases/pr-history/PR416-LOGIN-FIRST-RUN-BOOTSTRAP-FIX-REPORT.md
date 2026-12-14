# PR416 — Login / First-Run Super Admin Bootstrap Fix

## Issue shown in the login screenshot
The sign-in page exposed no supported way to create the initial Pharmacy Platform Super Admin. The existing first-run controller was conditionally disabled by default, and its required `platform_setup_state` table existed only in the inactive clean-schema candidate, not in the active `db/schema.sql` used by `spring.sql.init`.

## Changes made
- Enabled registration of the first-run controller by default (`DLM_PHARMACY_FIRST_RUN_SETUP_ENABLED=true`). The controller remains one-time guarded by the database singleton state and an active-Super-Admin check.
- Added idempotent `platform_setup_state` DDL and initial state to the active `backend/src/main/resources/db/schema.sql`. Existing databases with an active Platform Super Admin are initialized as `CONFIGURED`; otherwise the initial state is `NOT_CONFIGURED`. `ON CONFLICT DO NOTHING` preserves a previously recorded state.
- Added a dedicated Pharmacy-owned `setup.html`, `SetupPage.js`, and `SetupPage.css` page. The login page displays a First-time setup link only when the public setup-status endpoint reports that setup is still open.
- Setup collects business, primary branch, and initial administrator details; password validation and BCrypt hashing remain server-side in the existing controller.
- Permitted only the setup page assets and the existing setup status/first-admin endpoints without authentication. All other application routes remain protected.
- Synchronized the changed page assets between `frontend/` and Spring Boot `static/` resources.
- Updated `.env.example` and the PR416 setup manifest.

## Security / data safety
- No default Pharmacy administrator password was added.
- The setup endpoint rejects a second setup after configuration and locks the singleton state row during creation.
- No existing user, password hash, business, or transaction was deleted or overwritten by this change.
- The existing demo `admin` seed remains in the legacy active schema; this fix does not assume that account is the Platform Super Admin. The newly created account is explicitly recorded in `platform_super_admins`.

## Exact change counts (compared with the previously delivered PR416 PostgreSQL Startup Credential Fix ZIP)

| File | Added | Deleted |
|---|---:|---:|
| `backend/src/main/resources/application.yml` | 2 | 2 |
| `.env.example` | 1 | 1 |
| `backend/src/main/resources/db/schema.sql` | 13 | 0 |
| `backend/src/main/java/com/dlmclinicflow/config/SecurityConfig.java` | 1 | 1 |
| `frontend/LoginPage.js` | 3 | 0 |
| `backend/src/main/resources/static/LoginPage.js` | 3 | 0 |
| `frontend/setup.html` | 7 | 0 |
| `frontend/SetupPage.js` | 25 | 0 |
| `frontend/SetupPage.css` | 1 | 0 |
| `backend/src/main/resources/static/setup.html` | 7 | 0 |
| `backend/src/main/resources/static/SetupPage.js` | 25 | 0 |
| `backend/src/main/resources/static/SetupPage.css` | 1 | 0 |
| `PR416-PHARMACY-CLEAN-SCHEMA-CANDIDATE-MANIFEST.md` | 1 | 1 |
| `PR416-PHARMACY-DEPENDENCY-AND-FIRST-RUN-IMPLEMENTATION.md` | 1 | 1 |
| **Total** | **91** | **6** |

## Verification performed
- `application.yml` parsed successfully as YAML.
- Node.js syntax checks passed for `SetupPage.js` and `LoginPage.js`.
- Static assertions passed for active schema setup-state DDL, locked first-run transition, BCrypt hashing, and route permissions.
- Frontend/backend copies of `setup.html`, `SetupPage.js`, `SetupPage.css`, and `LoginPage.js` are byte-identical.
- ZIP CRC/integrity check passed.

## Not verified in this environment
- Maven compile/package and Spring Boot startup (Maven is not installed here).
- PostgreSQL schema execution and live first-admin creation/login (no connection to the user's local PostgreSQL instance is available).
- Browser end-to-end flow.

## Important operational note
After deploying this package and restarting the backend, open the login page. If the database has no active Platform Super Admin, the **First-time setup** link appears. Complete the setup once, then sign in with the username and password created in that form. If the database already has an active Platform Super Admin, setup remains closed and the normal sign-in flow is used.
