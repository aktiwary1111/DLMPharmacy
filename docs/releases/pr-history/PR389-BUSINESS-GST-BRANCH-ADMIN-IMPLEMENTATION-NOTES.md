# PR389 — Business, GST, Branch and Admin Management (working draft)

## Implemented in this working draft
- Added independent Business Profile, GST Registrations, Branch Management, and Admin & Super Admin pages.
- Each page has its own directory, JavaScript file, and CSS file. No new page imports another page's JS/CSS or calls another page's internal functions.
- Pages use self-contained fetch/render/form logic and are routed from the application router. Navigation integration is the only frontend registration point.
- Added business profile, GST registration, branch-to-GST mapping, branch type, and reporting-only user schema additions.
- Added hospital-scoped APIs for business profile, GST registration creation/status, branch creation/edit/status, and administrative account creation/listing.
- Added reporting-only Super Admin login admission when the account has no branch assignments. Such an account receives no branch operation context; operational APIs that require an active branch continue to reject writes.
- Mirrored every changed frontend asset to the Spring Boot static-resource tree.

## Page ownership
| Page | JavaScript | CSS | UI pattern |
|---|---|---|---|
| Business Profile | `frontend/BusinessProfile/BusinessProfile.js` | `frontend/BusinessProfile/BusinessProfile.css` | Standalone registration/edit form |
| GST Registrations | `frontend/GSTRegistrations/GSTRegistrations.js` | `frontend/GSTRegistrations/GSTRegistrations.css` | Landing register + own add dialog |
| Branch Management | `frontend/BranchManagement/BranchManagement.js` | `frontend/BranchManagement/BranchManagement.css` | Landing register + own registration/edit dialog |
| Admin & Super Admin | `frontend/AdminUsers/AdminUsers.js` | `frontend/AdminUsers/AdminUsers.css` | Landing register + own account dialog |
| Employees | Existing `frontend/Employees/Employees.js` and `.css` retained | Existing page remains independently owned | Existing employee landing/registration workflow retained |

## Important limitations / not release-approved
- The Business Profile and GST/Branch schemas are new; they have not yet been applied to a live PostgreSQL database in this environment.
- Maven is not installed in this execution environment. Java compilation and Spring Boot startup have NOT been verified.
- No live PostgreSQL API integration, browser UI, permission matrix, or end-to-end login test has been run.
- Reporting-only Super Admin login without a branch is enabled, but consolidated read-only reporting across all branches still requires report-controller/query-scope implementation and testing. Do not treat this account as fully delivered for consolidated reporting yet.
- Employee login creation/branch assignment is not changed in this increment; the existing Employee page and APIs remain untouched pending a separate line-by-line audit.
- Branch-level bank, stock-location, invoice-series, cost-centre, document-upload, branch assignment editing, account activation/deactivation, password reset and full audit screens remain outstanding.
- Existing operational transactions have not yet been migrated to snapshot the new business/GST profile relationships. Historical transaction preservation must be implemented and verified before release.
- The current business API uses the existing `hospitals` row as the owning business/hospital identity. A broader multi-legal-entity-per-account model is not implemented.

## Validation performed
- `node --check` passed for every JavaScript file under `frontend/`.
- Byte-for-byte parity passed for all changed frontend files and their Spring Boot static-resource copies.
- ZIP integrity is checked after packaging.

## Validation not performed
- Maven compile/test: unavailable (`mvn: command not found`).
- PostgreSQL schema execution and integration tests: not run.
- Browser layout, 90/100/110/125% zoom, and end-to-end workflow tests: not run.

This is a working draft only, not a release candidate.
