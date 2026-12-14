# DLM Pharmacy — Customer Registration Simplification v8

## Changes
- Removed Credit Terms and Account Note from the customer registration UI and submission contract.
- Kept Credit Limit and Opening Balance together in a compact **Account Balance** section.
- Renamed **Customer Category & Discount** to **Customer Preferences**.
- Renamed **Business & Tax Information** to **Business Details**.
- Kept the requested Customer Category, Default Discount, Tax Profile, Preferred Contact, Marketing Opt-in, Business Name, Business Type, GSTIN, PAN and Preferred Branch fields.
- Kept Gender, Blood Group, required DOB, editable Age with DOB auto-calculation, and existing customer fields.
- Backend now uses a fixed legacy credit-terms default for schema compatibility and does not map any Account Note input. Existing database columns are retained to avoid a destructive migration.

## Verification
- JavaScript syntax check.
- Customer registration route regression test.
- Explicit checks that Credit Terms and Account Note are absent from the rendered form source.
- Frontend/backend Pharmacy.js and Pharmacy.css byte-for-byte comparison.
- ZIP integrity check.

No Maven build, PostgreSQL migration, or live browser/API test was performed.
