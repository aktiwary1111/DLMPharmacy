# PR340 Phase 1 — Customer, Employee and Doctor module isolation

## Scope

This phase migrates three modules and their six screens:

1. Customers — landing page and registration form.
2. Employees — landing page and registration form.
3. Doctors — landing page and registration form.

## Architecture delivered

- `frontend/Customers/Customers.js` and `Customers.css` own Customer landing, registration, state, API requests, validation, filters, sort, pagination, column visibility, export, View/Edit/Deactivate and save feedback.
- `frontend/Employees/Employees.js` and `Employees.css` own Employee landing, registration, state, API requests, validation, View/Edit/Activate/Deactivate and Employee roles.
- `frontend/Doctors/Doctors.js` and `Doctors.css` own Doctor landing, registration, state, API requests, validation, View/Edit/Activate/Deactivate and professional information.
- Each module has private helper implementations. Employee does not call Doctor internals; Doctor does not call Employee internals; Customer does not call either module.
- `frontend/core/ApplicationRouter.js` owns navigation rendering, route dispatch and the explicit Customer/Doctor return-to-Billing handoff contracts.
- `frontend/core/ApplicationShell.css` owns the shared application viewport/header shell and common registration-page primitives. The desktop account-control grid was corrected so the header no longer creates horizontal overflow at 1440px.
- `PageShell.js` is loaded as the shared page-shell runtime. Customer-only CSS was moved to `Customers.css`; Employee/Doctor master CSS was moved into their respective module CSS files. The legacy `PatientRegistrationPage.js` and `PatientRegistrationPage.css` are not loaded by the Pharmacy app.
- The active Pharmacy app no longer loads `MasterLanding.js` or `PatientRegistrationPage.js`. The former Customer landing and shared Patient/Customer form paths are no longer active in this app.
- The Customer, Employee and Doctor implementations have been removed from the active `Pharmacy.js` monolith. `Pharmacy.js` continues to own only the modules not migrated in this phase.
- Updated static files are mirrored byte-for-byte in `backend/src/main/resources/static/`.

## Existing behaviour preserved

- Customer column filters, sort, pagination, column visibility, export, View/Edit/Deactivate.
- Customer Individual/Business form switching, pricing/account fields, discount policy, and existing Customer API payload contract.
- Customer DOB/Age interaction and Customer-to-Billing return flow.
- Employee/Doctor landing filters, sort, pagination, column visibility, export, View/Edit/Activate/Deactivate.
- Employee role validation and Doctor professional fields.
- Employee/Doctor DOB/Age mutual exclusion from PR314: Age is required and DOB is optional; DOB entered first calculates and locks Age, manual Age clears and locks DOB and submits a null DOB, and clearing the entered field unlocks the other field.
- Employee ID and Doctor ID remain backend-generated and visible in their respective landing tables; IDs are not editable form fields.
- Billing can open Customer registration and Doctor registration and return with the saved record selected.
- Existing backend endpoints, request payloads and database schema were not changed by this frontend migration.

## Validation performed

**JavaScript syntax:** `node --check` passed for the changed Pharmacy, Customer, Employee, Doctor and router scripts.

**Node regression suite:** all `scripts/test*.js` tests passed, including the updated Customer form, action, DOB/Age, master-data, Billing and architecture checks.

**Browser smoke tests with mocked API responses:**
- `qa/pr340-phase1-module-browser-smoke.py` — Customer, Employee and Doctor landing/registration, View/Edit read-only behaviour, Individual/Business field switching, filters, DOB/Age transitions, form POSTs and no browser JavaScript errors.
- `qa/pr340-phase1-billing-handoff-smoke.py` — Customer and Doctor registration launched from Billing, then return to Billing with the newly saved record selected.
- `qa/customer-registration-ui-audit/run_customer_landing_feedback_audit.py` — Customer landing, generated Customer ID visibility, success/error toasts and desktop/tablet/mobile horizontal-overflow checks.
- `qa/PR340-phase1-medicine-master-browser-smoke.py` — regression check that the already isolated Medicine Master remains reachable through the central router.
- Responsive checks at 1440, 1280, 1250, 1100, 1024, 820 and 390 CSS-pixel widths reported no document/app horizontal overflow for all six Phase 1 screens.

**Frontend/backend parity:** the architecture test confirms the changed frontend assets and their Spring static copies are byte-for-byte identical.

## Not claimed / environment limitation

- Maven is not installed in the execution environment, so no Maven build or Java compilation is claimed.
- Browser tests use mocked API responses. They verify client-side workflows and route handoffs, not live PostgreSQL persistence, authentication, or deployment integration.
- The remaining Pharmacy modules are intentionally not migrated in this phase; they remain in the legacy runtime until their own migration phases.
