# PR363 — Universal landing-page record row-height enforcement

## Contract
For each landing page, the available record-body workspace is measured after reserving the table header and pagination row. Each displayed record row is assigned `available record-body height / selected page size` (10, 15 or 20). Pagination remains a separate fixed sibling.

## Changes
- Customers: added measured row fitting and ResizeObserver recalculation.
- Employees: added measured row fitting and ResizeObserver recalculation in the independent Employees module.
- Doctors: added measured row fitting and ResizeObserver recalculation in the independent Doctors module.
- Purchase Returns: retained the existing page-size calculation, made it explicit against the measured table body below the header, and added ResizeObserver recalculation for workspace changes.
- Medicine & Product Master remains the reference implementation; its implementation was not changed.
- Billing audit: the current router sends `billing` to the legacy `billing()` function in `Pharmacy.js`, which renders the `New Pharmacy Bill` entry form. `index.html` does not load `/Billing/Billing.js` or `/Billing/BillingApi.js`. The separate `frontend/Billing/Billing.js` contains a Bills register, but it calls `/api/v1/bills`, which the current backend maps to ClinicFlow service bills (journeys/patients/payments), not pharmacy sales invoices. The pharmacy bill form's Save Bill handler currently reports that the invoice is not posted because batch inventory and stock-linked billing APIs are not implemented. Therefore, there is currently no persisted pharmacy bill transaction source for a correct register; wiring the ClinicFlow Bills page into this route would show the wrong transaction domain. A pharmacy bills list requires the pharmacy bill persistence/list API and save workflow first.

## Scope preservation
No API routes, payloads, database schema, record actions, form flows or page routing contracts were intentionally changed.

## Verification notes
Passed: `qa/pr363-row-height-contract.py` (Customers, Employees, Doctors and Purchase Returns at 10/15/20 rows; Billing route audit; zero browser errors), `qa/pr360-stock-alerts-purchase-returns-smoke.py`, `qa/pr340-phase1-module-browser-smoke.py`, `qa/pr348-registration-full-workspace.py`, all `scripts/test*.js`, JavaScript syntax checks and frontend/backend asset parity. API smoke tests used mocked responses. Live PostgreSQL persistence and Maven packaging were not verified.
