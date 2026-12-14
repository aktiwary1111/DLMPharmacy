# PR418 — Employee UI cache invalidation and source alignment

## Root cause addressed

The Employee script in all three shipped HTML shells was still referenced with the old cache key `PR363-ROW-FIT`, while the delivered `Employees.js` contained the newer Employee/Login Account & Branch Access form. A browser or intermediary cache could therefore continue serving the older script, explaining why the screen still showed only the old role checkboxes and no login-account section even though the archive contained the newer code.

## Changes

| File | Change |
|---|---|
| `frontend/index.html` | Employee script cache key changed to `PR418-EMPLOYEE-LOGIN-REGISTRY` |
| `backend/src/main/resources/static/index.html` | Same cache-key change |
| `backend/src/main/resources/static/frontend/index.html` | Same cache-key change |

No page CSS, database table, existing data, API contract, or business workflow was changed in this correction. The Employee JavaScript and router frontend/backend copies were compared and are byte-identical in this archive.

## Verification

- `node --check frontend/Employees/Employees.js` — PASS
- `node --check frontend/core/ApplicationRouter.js` — PASS
- Employee JS frontend/backend static byte comparison — PASS
- Router frontend/backend static byte comparison — PASS
- Confirmed all three HTML shells reference the new Employee script cache key — PASS
- Confirmed Employee script includes the optional login-account section, Employee ID/mobile username choice, multiple role checkboxes, authorized branch selector, and password-reset action — source inspection only

## Not verified / limitations

- Maven compilation and Spring Boot startup were not run in this environment.
- PostgreSQL migrations and live account/role/branch/password-reset operations were not run.
- No browser session against the user's local server was available, so the visual result and network-loaded script URL cannot be confirmed here.
- The Role & Permission Management registry is still database-backed. The prior PR417 report explicitly notes that automatic discovery/registration of future router pages is not implemented in this increment. This package does not claim that future pages will be auto-added to the permission list.

## Change accounting

Three HTML files modified. Each receives one script-query-string replacement; no added/deleted files. No schema or data changes.
