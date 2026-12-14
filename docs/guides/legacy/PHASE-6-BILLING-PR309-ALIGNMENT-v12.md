# DLM Pharmacy v12 — PR-309 Billing UI Alignment

## Base
Built on `DLM-Pharmacy-Customer-Billing-Validation-UI-Fix-v11.zip`.

## Implemented
- Replaced the pharmacy billing page's standalone layout with the PR-309 DLMClinicFlow billing workspace structure and its original `Billing/Billing.css` design system.
- Kept the DLM Pharmacy application shell, branding, navigation and footer.
- Preserved pharmacy-specific controls and existing element IDs/event handlers for customer selection, counter bill, Add New Customer, medicine search/add, quantity, discount, rate, GST, totals, reminder message and blocked Save Bill behaviour.
- Added/retained the Doctor lookup as an optional field using the existing doctor directory data source.
- Added aligned sections for Medicine Items, Adjustments, Bill Notes, Bill Summary and Payment Information.
- Kept batch and expiry visible, with the existing note that batch selection depends on inventory support.
- Synchronized frontend and Spring Boot static copies of `Pharmacy.js`, `Pharmacy.css`, and `index.html`.
- Updated asset cache-busting versions.

## Intentionally not implemented
- Invoice persistence/posting remains blocked until batch inventory and stock-linked billing APIs are implemented.
- Email/WhatsApp controls remain UI intent only; they do not send invoices.
- Batch/expiry selection and stock deduction are not implemented.
- Payment details shown in the UI are not persisted as an invoice/payment record.

## Verification performed
- `node --check frontend/Pharmacy.js` passed.
- `node scripts/test-pharmacy-customer-form-routing.js` passed.
- `node scripts/test-customer-dob-age-fix.js` passed (5 assertions).
- Frontend and backend static copies of Pharmacy.js, Pharmacy.css and index.html were synchronized.

## Not verified in this environment
- Maven compilation, PostgreSQL migrations, live API integration, browser end-to-end tests and real invoice posting were not run.
