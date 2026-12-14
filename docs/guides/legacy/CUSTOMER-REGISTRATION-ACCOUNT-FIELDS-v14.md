# DLM Pharmacy — Customer Registration Account Fields v14

Based on `DLM-Pharmacy-Staff-Doctor-Masters-Billing-Refinement-v13.zip`.

## Approved Customer Information top row
- Customer ID — server-generated on save; read-only in the form.
- Customer Type — editable; defaults to Individual.
- Set Default Discount (%) — editable; defaults to 0 and remains subject to the configured customer discount policy.
- Credit Balance (₹) — read-only; initially ₹0.00.

## Layout
- The four account fields share one four-column grid and common form boundaries.
- Individual fields use four columns: Salutation / First / Middle / Last; Gender / Mobile / Alternate Phone / Email; DOB / Age / Blood Group / PAN.
- Address Information follows directly and uses two rows: Address + City/District; State + PIN + Country.
- State defaults to Bihar. Country is a type-ahead input defaulting to India.

## Persistence notes
- The permanent Customer ID is the existing backend-generated `customer_code`, populated into the read-only field after the save response.
- Credit Balance is displayed read-only at ₹0.00. The current schema/API does not yet implement a customer credit ledger or calculate outstanding balance; do not treat this display as a live ledger balance until that capability is implemented.
- No credit limit, credit terms, opening balance, opening balance type or opening balance date fields were added.

## Validation performed
- `node --check backend/src/main/resources/static/Pharmacy.js`
- `node scripts/test-pharmacy-v14-customer-account-fields.js`
- `node scripts/test-pharmacy-v13-masters-billing.js`
- Maven compile was not run because Maven is not installed in this environment.
