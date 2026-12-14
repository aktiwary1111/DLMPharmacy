# PR419 — Employee form cache and shell alignment repair

## Purpose
The Employee JavaScript source already contains the consolidated **Login Account & Branch Access** section, including optional login creation, Employee ID/mobile username choice, temporary password, authorized branch selection, and multiple role assignments. The supplied screenshot still shows only the earlier Employee Information and Address Information sections. The shipped shell HTML was still using the old Employee CSS cache key (`PR363-ROW-FIT`) and the previously delivered Employee JS cache key (`PR418-EMPLOYEE-LOGIN-REGISTRY`). This repair forces all supported shell variants to request the current Employee assets under a new cache key.

## Exact source changes

| File | Change | Added | Deleted | Modified |
|---|---|---:|---:|---:|
| `frontend/index.html` | Employee CSS and JS cache keys bumped to `PR419-EMPLOYEE-ACCOUNT-FORM` | 2 | 2 | 2 |
| `backend/src/main/resources/static/index.html` | Same Employee CSS and JS cache-key update | 2 | 2 | 2 |
| `backend/src/main/resources/static/frontend/index.html` | Same Employee CSS and JS cache-key update; align stale Doctor JS key to the current `PR416-ROLE-PAGE-ACCESS` key | 3 | 3 | 3 |
| **Total** | **3 HTML files modified; no files added or deleted** | **7** | **7** | **7** |

## Deliberately unchanged
- `Employees.js` and `Employees.css` source contents: no UI override was appended and no existing CSS declaration was replaced in this cache-only correction.
- Register Doctor page implementation and its styles.
- Role & Permission Management implementation and permission data/API logic.
- Database schema/data, backend Java, authentication, and API contracts.

The cache-key change is intended to make the already-present consolidated Employee form render instead of a browser-cached older script. It does not redesign the Role & Permission Management page.

## Verification performed
- All three shell files contain the exact new Employee CSS and JS cache keys — PASS.
- Employee source contains `Login Account & Branch Access`, login-creation toggle, temporary-password field, and authorized-branch selector — PASS (source inspection).
- Frontend and Spring Boot static copies of `Employees.js` and `Employees.css` are byte-identical — PASS.
- `node --check frontend/Employees/Employees.js` — PASS (Node.js v22.16.0).
- Archive integrity (`unzip -t`) — PASS.

## Not verified
- No browser session against the user's local server was available. The actual rendered form and network requests must still be confirmed in that environment.
- Maven/Spring Boot startup and PostgreSQL integration were not rerun because this change only updates static asset cache keys; the user previously supplied a successful startup log for PR418.

## Expected visible result
Opening Register Employee after loading the PR419 shell should show the existing Employee Information section, then a **Login Account & Branch Access** section, then Address Information. The login section remains optional: the checkbox controls whether account fields are enabled. No new CSS override is used.
