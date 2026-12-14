# PR416 — Page-Owned CSS Isolation Correction

## Reason
The previous cleanup retained `Patients.css` and `PatientPage.css` because Pharmacy Customer, Employee and Doctor screens still relied on their selectors. That retained a cross-page/legacy stylesheet dependency and violated the agreed rule that each Pharmacy page owns its CSS.

## Changes

- Migrated the required legacy patient-style rules into the owning Pharmacy page stylesheets:
  - `frontend/Customers/Customers.css`
  - `frontend/Employees/Employees.css`
  - `frontend/Doctors/Doctors.css`
- Removed the global `<link>` references to `/Patients.css` and `/PatientPage.css` from both frontend and Spring Boot static `index.html` files.
- Deleted the obsolete global stylesheets from both frontend and backend static resources:
  - `Patients.css`
  - `PatientPage.css`
- Synchronized the three page-owned CSS files byte-for-byte into `backend/src/main/resources/static/`.

## Verification performed

- No remaining references to `Patients.css` or `PatientPage.css` found under `frontend/` or `backend/src/main/resources/static/`.
- Frontend and backend static copies of Customers, Employees and Doctors CSS compare byte-identical.
- Opening/closing brace counts are balanced in all three updated CSS files.
- Both index files no longer load the legacy stylesheets.

## Exact resulting stylesheet sizes

| File | Lines after migration | Braces | Result |
|---|---:|---:|---|
| `frontend/Customers/Customers.css` | 803 | 348 / 348 | Balanced |
| `frontend/Employees/Employees.css` | 820 | 376 / 376 | Balanced |
| `frontend/Doctors/Doctors.css` | 795 | 344 / 344 | Balanced |

## Limitations

- This was a source-level CSS ownership migration. Browser visual regression testing was not run.
- The legacy style rules were migrated intact to avoid changing the approved visual behavior during an isolation correction. A later page-by-page CSS simplification can remove selectors proven unused, but must not reintroduce shared stylesheet dependencies.
- Maven and PostgreSQL tests are not applicable to this CSS-only change and were not run.

## Architecture rule going forward

Every Pharmacy page must own its markup, JavaScript, CSS, state, events, validation and API interactions. No Pharmacy page may import or rely on another page's stylesheet or JavaScript implementation. Cross-page duplication is preferable to hidden page-to-page dependencies unless the user explicitly approves a genuinely application-wide core utility.
