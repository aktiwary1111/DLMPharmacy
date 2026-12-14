# PR365 — Pharmacy Bills Register completion scope

## Implemented in this package
- Removed the legacy `SALES MANAGEMENT` kicker and subtitle from the register heading.
- Rebuilt the Bills Register as a compact Medicine & Product Master-style landing page with a catalogue toolbar, full-width table, column filter controls, ascending/descending sort controls, show/hide column configuration, and 10/15/20 pagination.
- Applied the universal record-row calculation to the available table-body working height: `record row height = available table-body height / selected rows per page`. ResizeObserver recalculates on layout changes.
- Fixed the `/api/v1/pharmacy/sales` SQL binding defect: the SQL has 10 placeholders and now receives 10 arguments (the search guard was missing its own `term` argument).
- Split the new bill form implementation into `Billing/PharmacyBillForm.js` and `Billing/PharmacyBillForm.css`; the legacy `Pharmacy.js` no longer owns or exports `newBill`.
- Kept register implementation in `Billing/PharmacyBillsRegister.js` and `Billing/PharmacyBillsRegister.css`.
- Synchronized frontend and Spring Boot static-resource copies for all four Billing modules.
- Preserved the pharmacy sales API and PostgreSQL persistence implementation from PR364.

## Verification
- `node --check` passed for `Pharmacy.js`, `PharmacyBillForm.js`, `PharmacyBillsRegister.js`, and `ApplicationRouter.js`.
- Static SQL audit: 10 placeholders and 10 supplied arguments.
- Frontend/backend static-resource parity passed for register JS/CSS and form JS/CSS.
- Maven package build and live PostgreSQL/browser transaction tests were not run: Maven is unavailable in the execution environment and no live application/database session was provided. These remain deployment acceptance tests; this package does not claim live transaction verification.
