# PR416 — Role & Permission Management Implementation

**Baseline:** `DLM-Pharmacy-PR416-Branch-Only-Clean-DB-Candidate.zip`
**Deliverable:** consolidated PR416 source package with branch-only backend and menu/submenu role authorization.

## Implemented access model

- 20 individually registered menu/submenu pages: Dashboard; Medicine Master; Suppliers; Customers; Billing; Accounting; Reports; Inventory; Opening Stock; Blocked Stock; Stock Alerts; Purchase Invoices; Purchase Returns; Business Profile; GST Registrations; Branch Management; Employee; Doctor; User Management; Role & Permission Management.
- Business roles: Admin, Pharmacist, Delivery Executive, Accountant, Inventory Manager and Store Manager.
- Platform Super Admin is a separate platform-wide identity. It receives full access, controls role permissions, and cannot be created or assigned by an ordinary business user.
- Each business role/page pair has exactly one access level: `NONE`, `VIEW` or `OPERATE`. `NONE` is the default. `OPERATE` includes `VIEW`.
- Permission updates are saved atomically and audited in `audit_events`. Role & Permission Management itself is platform-only and cannot be delegated.
- Employee and User Management remain separate page permissions and separate application entities.

## Backend enforcement

- Replaced the legacy per-operation permission columns in the clean PR416 schema with `role_page_permissions.access_level` and seeded the complete 20-page registry.
- Reworked `AuthorizationService` to calculate effective role access, default missing grants to `NONE`, make `OPERATE` imply `VIEW`, and apply the platform Super Admin bypass.
- Added a fail-closed `PharmacyPageAccessInterceptor` and registered it for `/api/v1/pharmacy/**`. Every endpoint in the existing 89-handler v4 endpoint inventory is mapped to a menu/submenu page. Unmapped Pharmacy endpoints return 403 until explicitly mapped.
- GET/HEAD endpoints require `VIEW`; all writes require `OPERATE`. Shared data pickers require `OPERATE` from the consuming workflow (for example Billing, Purchase Invoices, Opening Stock and Blocked Stock), rather than granting broad read access to users with only VIEW.
- Billing inline customer/doctor registration identifies the Billing workflow; the backend permits it only when Billing has `OPERATE`.
- Added a branch-scoped, count-only Dashboard summary endpoint so Dashboard access no longer exposes complete customer/supplier/medicine registers.
- Business administration endpoints rely on page-level authorization. Branch lists and user branch assignments are limited to the actor’s authorized branches; branch updates require branch-level operate access; a newly created branch is granted to its creator.
- User Management can assign only the six approved business roles. It cannot create or assign Platform Super Admin.

## Frontend and navigation

- Navigation groups and individual menu/submenu items are filtered using effective page access. Direct SPA route navigation is checked independently.
- VIEW-only pages suppress create/edit/post/delete/export actions and form submission; backend API enforcement remains authoritative.
- VIEW-only screens avoid loading picker APIs used only by write workflows. Inventory detail tabs are filtered by the user’s access to their owning pages.
- Added Role & Permission Management under Administration and updated User Management. Both use the existing Register Doctor page visual conventions for typography, spacing, cards, field styling and action areas.
- Removed the obsolete SecurityAccessConfiguration/SecurityAccessMatrix scripts and styles; the new security UI is loaded by both app shells.
- Kept modified frontend JavaScript/CSS and HTML byte-identical to the Spring Boot static-resource copies.

## Verification performed

- `python verification/pr416/verify-role-page-access.py`: **48/48 passed**. This includes the 20-page registry, default-deny model, role boundaries, UI guards, branch-scope checks, static-resource parity and mapping coverage for all 89 endpoints in endpoint matrix v4.
- Node.js syntax checks: **11/11 changed JavaScript files passed**.
- Java syntax scan with `javac -proc:none`: no Java syntax diagnostics were reported. The scan could not complete compilation because Spring/Jakarta/Jackson dependencies are not available in this environment.
- Frontend ↔ Spring static copies: byte-identical for all modified page scripts, CSS and application shells.
- Clean schema candidate copies: identical to the active `pr416-clean-branch-schema.sql`.
- Active PR416 backend/schema scan: no `hospital_id`, `hospitalId` or `hospitals` references found in the active Pharmacy Java source or clean PR416 schema.

## Not verified in this environment

- Maven is unavailable; `mvn clean verify` and a full Spring Boot compilation were not run.
- PostgreSQL client/server access is unavailable; clean database initialization, SQL execution, RLS policy tests and live API authorization integration tests were not run.
- Browser-based end-to-end tests for menu visibility, direct navigation, read-only controls and role changes were not run.
- No database was dropped, created or modified during this implementation. The separate reset script still targets only `dlm_pharmacy_pr416`; it does not touch the legacy `dlm_pharmacy` database.

**Release status:** implementation candidate, not production-verified. Run the clean database setup and the Maven/PostgreSQL/browser verification steps in `PR416-RESET-AND-START.md` before production use.

## Impacted files and exact line counts

Counts compare the implementation source against the baseline ZIP above. “Added” and “Deleted” are line insertions/deletions from a line-by-line diff; modified lines count as one deletion plus one addition. This table covers the 51 implementation files; this report itself is excluded.

| File | Change | Added lines | Deleted lines |
|---|---:|---:|---:|
| `PR416-RESET-AND-START.md` | Modified | 35 | 4 |
| `README.md` | Modified | 7 | 2 |
| `backend/src/main/java/com/dlmpharmacy/config/PharmacyPageAccessConfig.java` | Added | 15 | 0 |
| `backend/src/main/java/com/dlmpharmacy/core/AuthorizationService.java` | Modified | 72 | 52 |
| `backend/src/main/java/com/dlmpharmacy/core/PharmacyPageAccessInterceptor.java` | Added | 88 | 0 |
| `backend/src/main/java/com/dlmpharmacy/core/SecurityAccessController.java` | Modified | 154 | 120 |
| `backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyAccountingController.java` | Modified | 3 | 3 |
| `backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyBusinessAdminController.java` | Modified | 18 | 11 |
| `backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyDashboardController.java` | Added | 34 | 0 |
| `backend/src/main/java/com/dlmpharmacy/setup/FirstRunSetupController.java` | Modified | 0 | 2 |
| `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql` | Modified | 23 | 18 |
| `backend/src/main/resources/db/pr416-clean-branch-schema.sql` | Modified | 23 | 18 |
| `backend/src/main/resources/static/AdminUsers/AdminUsers.css` | Modified | 31 | 3 |
| `backend/src/main/resources/static/AdminUsers/AdminUsers.js` | Modified | 19 | 1 |
| `backend/src/main/resources/static/BlockedStock/BlockedStock.js` | Modified | 1 | 1 |
| `backend/src/main/resources/static/BranchManagement/BranchManagement.js` | Modified | 1 | 1 |
| `backend/src/main/resources/static/Customers/Customers.js` | Modified | 2 | 2 |
| `backend/src/main/resources/static/Dashboard/Dashboard.js` | Modified | 2 | 2 |
| `backend/src/main/resources/static/Doctors/Doctors.js` | Modified | 2 | 2 |
| `backend/src/main/resources/static/Inventory/Inventory.js` | Modified | 5 | 4 |
| `backend/src/main/resources/static/OpeningStock/OpeningStock.js` | Modified | 1 | 1 |
| `backend/src/main/resources/static/Purchases/Purchases.js` | Modified | 1 | 1 |
| `backend/src/main/resources/static/SecurityAccess.css` | Added | 23 | 0 |
| `backend/src/main/resources/static/SecurityAccess.js` | Added | 25 | 0 |
| `backend/src/main/resources/static/SecurityAccessConfiguration.css` | Deleted | 0 | 8 |
| `backend/src/main/resources/static/SecurityAccessConfiguration.js` | Deleted | 0 | 22 |
| `backend/src/main/resources/static/SecurityAccessMatrix.css` | Deleted | 0 | 5 |
| `backend/src/main/resources/static/SecurityAccessMatrix.js` | Deleted | 0 | 21 |
| `backend/src/main/resources/static/core/ApplicationRouter.js` | Modified | 39 | 39 |
| `backend/src/main/resources/static/index.html` | Modified | 12 | 10 |
| `frontend/AdminUsers/AdminUsers.css` | Modified | 31 | 3 |
| `frontend/AdminUsers/AdminUsers.js` | Modified | 19 | 1 |
| `frontend/BlockedStock/BlockedStock.js` | Modified | 1 | 1 |
| `frontend/BranchManagement/BranchManagement.js` | Modified | 1 | 1 |
| `frontend/Customers/Customers.js` | Modified | 2 | 2 |
| `frontend/Dashboard/Dashboard.js` | Modified | 2 | 2 |
| `frontend/Doctors/Doctors.js` | Modified | 2 | 2 |
| `frontend/Inventory/Inventory.js` | Modified | 5 | 4 |
| `frontend/OpeningStock/OpeningStock.js` | Modified | 1 | 1 |
| `frontend/Purchases/Purchases.js` | Modified | 1 | 1 |
| `frontend/SecurityAccess.css` | Added | 23 | 0 |
| `frontend/SecurityAccess.js` | Added | 25 | 0 |
| `frontend/SecurityAccessConfiguration.css` | Deleted | 0 | 8 |
| `frontend/SecurityAccessConfiguration.js` | Deleted | 0 | 22 |
| `frontend/SecurityAccessMatrix.css` | Deleted | 0 | 5 |
| `frontend/SecurityAccessMatrix.js` | Deleted | 0 | 21 |
| `frontend/core/ApplicationRouter.js` | Modified | 39 | 39 |
| `frontend/index.html` | Modified | 12 | 10 |
| `verification/pr416/README.md` | Modified | 10 | 0 |
| `verification/pr416/pharmacy-clean-schema-candidate.sql` | Modified | 23 | 18 |
| `verification/pr416/verify-role-page-access.py` | Added | 118 | 0 |
**Totals:** 51 impacted implementation files; 951 added lines; 494 deleted lines.
