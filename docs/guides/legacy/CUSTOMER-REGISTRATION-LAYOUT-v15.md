# DLM Pharmacy — Customer Registration Layout v15

Implemented after approval of the Individual and Business previews.

## Shared account row
- Customer ID — server-generated on save; read-only.
- Customer type — editable, defaults to Individual.
- Set Default Discount (%) — required, defaults to 0 and is checked against the configured discount policy.
- Credit Balance (₹) — read-only, initially ₹0.00. This is not a live customer credit ledger.

## Individual customer
- Four-column aligned rows: Salutation / First name / Middle name / Last name; Gender / Mobile number / Alternate phone / Email; Date of birth / Age / Blood Group / PAN.
- Age remains editable; entering DOB auto-calculates it.

## Business customer
- Business Name (required) and GSTIN only. PAN and individual-personal fields are hidden.
- No separate contact-person, phone, email or alternate-phone fields are shown in the business form.

## Address Information
- First line: one full-width Address field.
- Second line: City / State / PIN Code / Country in four equal columns.
- City label is exactly `City`.
- State defaults to Bihar; Country is a type-ahead input defaulting to India.

## Persistence / validation
- Customer ID is populated from the backend-generated `customer_code` after save.
- Business customer phone and email are stored as null when not supplied; the existing schema permits nullable values.
- GSTIN and PAN validation remain type-specific. The customer default discount is validated against the configured discount policy by both UI and backend.
- Credit Balance remains a zero/read-only placeholder until a customer credit ledger is implemented.

## Checks
- `node --check frontend/Pharmacy.js`
- `node scripts/test-pharmacy-v15-customer-registration-layout.js`
- `node scripts/test-pharmacy-v13-masters-billing.js`
- Maven compilation not run in this environment.
