# DLM Pharmacy — Customer Registration Final Structure v9

## Sections
1. **Customer & Personal Information** — Salutation, First Name (required), Middle Name, Last Name (required), Gender, Mobile Number (required), Alternate Phone, Email, Date of Birth, editable Age (auto-filled from DOB), Blood Group.
2. **Address Information** — Address, City / District, State, PIN Code, Country.
3. **Business & Pricing Information** — Customer Type (Individual / Business), Business Name (shown for Business), GSTIN (shown for Business), PAN, Set Default Discount (%) (required; defaults to 0%).

## Removed from registration UI
Customer Category, Tax Profile, Preferred Contact, Marketing Opt-in, Business Type, Preferred Branch, Occupation, Referred By, Customer Status, Loyalty ID, Credit Limit, Credit Terms, Opening Balance, Opening Balance Type, Opening Balance As-Of Date, account notes, and clinical/emergency-contact fields.

## Data compatibility
The existing database schema is retained. The customer endpoint stores the selected Customer Type in the existing `business_type` column, uses the RETAIL discount policy internally (not as a user-visible category), and sets legacy credit/opening-balance values to zero/defaults. No destructive schema migration is included. Server-side validation checks Customer Type, Business Name for business customers, GSTIN and PAN formats, and discount range.

## Verification
- `node --check frontend/Pharmacy.js` passed.
- `scripts/test-pharmacy-customer-form-routing.js` passed.
- `scripts/test-customer-dob-age-fix.js` passed (5 assertions).
- Frontend and packaged static `Pharmacy.js` files are byte-identical.
- Maven build was not run because Maven is not installed in the execution environment.
- No live PostgreSQL/API/browser test was performed.
