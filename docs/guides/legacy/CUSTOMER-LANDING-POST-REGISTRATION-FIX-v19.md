# DLM Pharmacy — Customer Landing & Feedback Fix v19

## Changes

1. Customer registration success now returns through the active `window.go('customers')` route, which is owned by `MasterLanding.js`. It no longer calls the legacy `pharmacyCustomers()` renderer after save. The billing return path remains unchanged.
2. The post-save destination is the same Customers master landing page used by the navigation ribbon and Register Customer action.
3. The Customers grid now labels the identifier **Customer ID**, uses the agreed **City** label, and binds Status sorting/filtering to the actual `active` field.
4. Customer ID generation checks the generated code against existing customer records before insert. This protects against a restored or pre-existing sequence colliding with an already-used code.
5. Pharmacy API error responses now extract a readable `detail`, `message`, `error`, or `title` from Spring problem JSON rather than showing raw JSON in the toast.

## Customer schema audit

The existing v18 schema already removes legacy medical/CRM fields from `pharmacy_customers` (including allergies, existing conditions, current medications, emergency contacts, credit terms, tax profile, marketing opt-in, preferred contact, business type, preferred branch, account notes, acquisition source, and opening balance after preserving any existing balance in `credit_balance`).

No additional columns were dropped in v19:
- `category_code` remains because the backend uses the customer category policy to validate the permitted default discount range.
- `discount_pct` remains for the saved customer default discount.
- `customer_type`, `business_name`, `gstin`, and `pan` remain for Individual/Business customer records.
- `credit_balance` remains to avoid destructive loss of any previously migrated customer balance; v19 does not alter balance semantics.

## Validation

Automated Chromium UI test (API responses mocked; no live database):
- Registration success returns to the Customers master landing page.
- Registration success toast displays the generated Customer ID.
- Registration failure displays the readable server `detail` without raw JSON.
- Customer grid headings include Customer ID and City; City / District is absent.
- Legacy `Optional customer records` page is not shown after registration.
- No JavaScript page errors during the tested flow.
- No horizontal overflow at 1366×768, 1776×850, and 1920×1080; footer remains at the viewport bottom in those runs.

Static JavaScript syntax checks passed with Node.js for `Pharmacy.js`, `MasterLanding.js`, and `PatientRegistrationPage.js`.

## Not verified in this environment

- Maven is not installed in this runtime, so the Spring Boot build and Java compilation were not run.
- No live PostgreSQL connection was available, so the sequence collision loop and database schema startup/migration were not integration-tested.
- The UI test uses mocked API responses; it validates the browser flow and layout, not end-to-end persistence.
