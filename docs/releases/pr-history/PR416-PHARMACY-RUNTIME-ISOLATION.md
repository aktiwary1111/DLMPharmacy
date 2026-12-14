# PR416 — Pharmacy Runtime Isolation Report

## Scope

This change removes the legacy monolithic `Pharmacy.js` file from the active Pharmacy browser runtime. Its remaining cross-page responsibilities were inspected and split into a small Pharmacy core and an independently owned Dashboard page. The backend's Spring Boot static-resource copy was updated in parallel.

This is a frontend runtime-boundary step only. It does **not** establish that the backend database or Java API layer is Pharmacy-only.

## Changes

| File | Change | Line impact |
|---|---|---:|
| `frontend/index.html` | Replaced the monolithic script include with `core/PharmacyCore.js` and `Dashboard/Dashboard.js`; updated build marker | +3 / -2 |
| `frontend/core/ApplicationRouter.js` | Dashboard now calls `DLMPharmacyDashboard.open()`; removed legacy-route bridge | +1 / -2 |
| `frontend/core/PharmacyCore.js` | New shared Pharmacy-only UI primitives: HTML escaping, toast, account-menu toggle | +13 |
| `frontend/Dashboard/Dashboard.js` | New Dashboard-owned rendering and API loading | +19 |
| `frontend/Pharmacy.js` | Deleted retired monolithic runtime implementation | -6 (minified physical lines; file removed) |
| `backend/src/main/resources/static/index.html` | Mirrored frontend index exactly | +3 / -2 |
| `backend/src/main/resources/static/core/ApplicationRouter.js` | Mirrored frontend router exactly | +1 / -2 |
| `backend/src/main/resources/static/core/PharmacyCore.js` | Mirrored new core module exactly | +13 |
| `backend/src/main/resources/static/Dashboard/Dashboard.js` | Mirrored new Dashboard module exactly | +19 |
| `backend/src/main/resources/static/Pharmacy.js` | Deleted retired monolithic runtime implementation | -6 (minified physical lines; file removed) |
| `backend/src/main/resources/static/frontend/` | Removed stale nested partial frontend copy (`index.html`, `core/ApplicationRouter.js`, `Inventory/Inventory.js`); root static directory is the active resource root and no `/frontend/` references were found in the Pharmacy entry point or Java sources | 3 files removed |

The line counts above are physical source lines, not semantic statement counts. `Pharmacy.js` was minified into six physical lines.

## Verification performed

- `node --check frontend/core/PharmacyCore.js` — passed.
- `node --check frontend/Dashboard/Dashboard.js` — passed.
- `node --check frontend/core/ApplicationRouter.js` — passed.
- Both `frontend/index.html` and `backend/src/main/resources/static/index.html` resolve all 25 script `src` paths to existing files after stripping cache-busting query strings — passed.
- Frontend and backend static copies of `index.html`, `core/ApplicationRouter.js`, `core/PharmacyCore.js`, and `Dashboard/Dashboard.js` compare byte-identical — passed.
- No remaining `Pharmacy.js` or `DLMPharmacyLegacyRoutes` references were found in the Pharmacy entry point/runtime JavaScript — passed.
- No `/frontend/` path references were found in the Pharmacy entry point or Java source before removal of the stale nested static folder.

## Not verified

- Maven compilation/tests — not run (`mvn` is unavailable in this environment).
- PostgreSQL schema initialization or data migration — not run (`psql` is unavailable in this environment).
- Browser interaction, dashboard API calls, login/logout and end-to-end Pharmacy workflows — not run.
- The uploaded user log from the Windows environment shows a previous Spring Boot 3.5.6 process starting successfully against PostgreSQL 18.6, but also records a JSON serialization failure involving a PostgreSQL `PgArray` in an API response. That external run does not verify this modified working copy.

## Database isolation status

The schema still contains clinic-domain tables and the Java backend still contains clinic-domain controllers and mixed shared infrastructure. No clinic tables, users, seed records, or live database records were deleted. The next safe backend step is to split Pharmacy-required platform services from clinic-only controllers and then generate a clean Pharmacy bootstrap schema from the verified dependency graph.

## Delivery status

Source changes are in the isolated PR416 working copy. This report is not a production-readiness or release sign-off. No release ZIP is issued because Maven, PostgreSQL and browser-level verification remain outstanding.
