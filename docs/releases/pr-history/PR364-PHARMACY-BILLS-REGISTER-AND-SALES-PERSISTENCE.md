# PR364 — Pharmacy Bills Register and transaction persistence

## Scope
Implemented a pharmacy-native Bills Register and connected it to the pharmacy sales domain. The implementation does not load, call, or reuse the ClinicFlow service-bills register (`/api/v1/bills`).

## Frontend
- Added independent `Billing/PharmacyBillsRegister.js`, `Billing/PharmacyBillsRegister.css`, and `Billing/PharmacyBillsApi.js` modules.
- Billing navigation now opens the Pharmacy Bills Register; **New Pharmacy Bill** opens the existing pharmacy billing entry form.
- Register reads persisted pharmacy sales, supports invoice/customer search, date range, status filter, pagination (10/15/20), invoice detail, and printable invoice output.
- The bill-entry form now loads Pharmacy Profile and eligible stock batches, selects eligible stock in FEFO order, displays batch/expiry/MRP context, validates available quantity, and submits the sale to the pharmacy sales API.
- Customer and doctor registration return to the in-progress new-bill route.
- Existing frontend and Spring Boot static-resource copies are synchronized.

## Backend and persistence
- Uses the existing pharmacy sales tables: `pharmacy_sales`, `pharmacy_sale_lines`, `pharmacy_sale_payments`, and `pharmacy_stock_ledger`.
- Extends `pharmacy_sales` with billing-for, fulfilment, salesperson, dispensing pharmacist, doctor, and notes fields.
- `POST /api/v1/pharmacy/sales` persists invoice header, batch-allocated lines, payment rows, audit event, and stock-ledger movements in one `@Transactional` operation. Stock is consumed only from non-expired, non-recalled, non-quarantined eligible batches using FEFO. Any validation or persistence failure rolls back the complete transaction.
- `GET /api/v1/pharmacy/sales` supports date range, invoice/customer search and status filtering, and returns item/payment totals for the register.
- `GET /api/v1/pharmacy/sales/{saleId}` returns invoice, customer, line/batch/expiry, staff/doctor and payment details.
- Bill date and payment date are persisted.

## Verification
- Node syntax checks: Pharmacy.js, PharmacyBillsApi.js, PharmacyBillsRegister.js, ApplicationRouter.js — passed.
- Frontend/backend static asset parity — checked.
- Maven package build — not run in this environment because Maven is not installed (`mvn: command not found`).
- Live PostgreSQL transaction and browser testing against a running local instance remain to be performed; no claim is made that the user's database was modified or that a live bill was posted during this build.
