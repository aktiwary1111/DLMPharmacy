# DLM Pharmacy — PR421 Employee Access Section Layout Correction

## Scope

PR421 is the next sequential iteration after PR420.9. This is a focused employee-registration UI correction based on the screenshots supplied on 8 December 2026.

- Moved the read-only, automatically generated **Employee ID** field from **Employee Information** into **Login Account & Branch Access**.
- Moved the required **Roles \\*** searchable checkbox multi-select (shown as **Select employee roles**) into **Login Account & Branch Access**.
- Kept the existing searchable role picker, role values, OWNER protection, branch assignment logic, default-branch validation, and employee save payload unchanged.
- Removed the explanatory paragraph under Temporary Password that the user did not want displayed. The generated temporary password, Generate Password, Show, and first-login password-change behavior remain unchanged.
- Removed obsolete role-row CSS and mirrored the employee JS/CSS exactly into Spring Boot static resources.
- No employee, user, branch, stock, batch, or ledger data was modified. No database migration was added.

## Files changed relative to PR420.9

| File | Added | Deleted |
|---|---:|---:|
| `frontend/Employees/Employees.js` | 3 | 2 |
| `frontend/Employees/Employees.css` | 0 | 10 |
| `backend/src/main/resources/static/Employees/Employees.js` | 3 | 2 |
| `backend/src/main/resources/static/Employees/Employees.css` | 0 | 10 |
| `verification/pr4209/consolidated-contract-check.py` | 3 | 0 |
| **Total** | **12** | **24** |

The PR421 release report itself is a new documentation file and is not included in the source-line delta above.

## Verification

- 28 employee/auth/stock static contract checks passed, including explicit checks for the moved Employee ID and Roles fields and removal of the unwanted paragraph.
- `node --check` passed for every JavaScript file under frontend and Spring Boot static resources.
- Existing regression scripts passed: customer DOB/Age (5 assertions), v14 customer account fields, v15 customer registration layout, and PR314 DOB/Age interaction (9 assertions).
- Frontend and Spring Boot static employee JS/CSS copies are byte-identical.
- ZIP integrity check passed after packaging.

## Remaining verification boundary

This PR changes employee form layout and static contract checks only. It does not certify a full production deployment. Maven compilation, live PostgreSQL integration, and interactive browser acceptance testing were not run in this environment. No claim is made that those checks passed.
