# DLM Pharmacy v11 — Customer Validation and Billing UI Fixes

## Customer registration
- Date of Birth is optional when Age is supplied.
- If Date of Birth is entered, Age is calculated automatically and remains editable.
- Age is required for Individual customers; if Age is omitted by an API client but DOB is present, the backend derives Age.
- Gender is optional.
- Blood Group defaults to `Unknown`; this value is accepted without forcing a user selection.
- The backend no longer requires Gender or an explicit Blood Group selection.
- Customer fields use balanced, responsive grids for consistent alignment.

## Pharmacy billing UI
- Retains pharmacy billing concepts and fields: customer / counter bill, billing-for, dispensed-by, bill date, salesperson, payment, fulfilment, medicine, batch, expiry, MRP, quantity, discount, rate, GST, notes, invoice sharing and totals.
- Adds a Doctor search field using the existing `/api/v1/doctors` directory endpoint, with name, registration number and mobile lookup. Doctor selection is optional.
- Billing cards and workspace use the DLMClinicFlow visual language while retaining pharmacy-specific fields and workflow.

## Scope and limitations
- Invoice posting remains intentionally blocked until batch inventory and stock-linked billing APIs are implemented.
- Maven compilation and live PostgreSQL/API tests must be run in the target development environment.
