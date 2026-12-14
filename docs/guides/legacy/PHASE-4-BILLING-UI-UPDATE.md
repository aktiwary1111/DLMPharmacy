# DLM Pharmacy — Billing UI and Customer Navigation Update

Base: `DLM-Pharmacy-Customer-Registration-Parameter32-Fix.zip` (Parameter 32 customer INSERT binding fix retained).

## Implemented in this update
- Added an enabled Billing navigation entry while Inventory and Purchases remain disabled until their phases are implemented.
- Added a DLM Pharmacy-styled New Pharmacy Bill workspace, retaining the existing application shell and design system.
- Added customer search, optional counter billing, and Add New Customer navigation to the full-page registration workflow.
- Renamed the registration page heading to **Register Patient**, matching the existing full-page workflow terminology requested. When launched from Billing, its back action returns to Billing; after successful registration, the newly created customer is selected on the bill.
- Added medicine lookup from Medicine Master and a client-side item cart with quantity, editable MRP/rate, discount, GST and amount calculations.
- Added bill date, salesperson, payment mode, fulfilment, dispensed-by, notes, and email/WhatsApp intent controls.
- Added totals for item count, quantity, subtotal, discount, GST and net payable.
- Copied the updated frontend assets to Spring Boot static resources and bumped the Pharmacy asset cache version.

## Not implemented / not to be treated as production billing
- Batch/expiry/available stock selection is not available because batch inventory is not yet implemented.
- Save Bill does not post an invoice. It deliberately blocks posting with an explanatory message until inventory and stock-linked billing APIs exist.
- Email and WhatsApp controls are UI intent only; no invoice delivery is triggered.
- Reminder scheduling is not connected.

## Verification
- `node --check frontend/Pharmacy.js` passed.
- `node --check backend/src/main/resources/static/Pharmacy.js` passed.
- Frontend and backend static JS/CSS copies were synchronized.
- Java compilation, database migration, browser automation, and end-to-end invoice tests were not run in this environment.
