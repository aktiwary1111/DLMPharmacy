# PR416 Pharmacy CSS Isolation — Phase 4 Report

## Scope
Moved the active Pharmacy bill-form stylesheet dependency out of the generic `Billing/Billing.css` file and into the owning page stylesheet, `Billing/PharmacyBillForm.css`. This removes a generic/legacy stylesheet from the Pharmacy entry point while preserving cascade order.

## Changes
- `frontend/Billing/Billing.css`: deleted (2,660 lines before migration).
- `frontend/Billing/PharmacyBillForm.css`: prepended the former billing stylesheet rules before the existing bill-form rules; the former link order was preserved. Result: 2,536 CSS rules parsed successfully.
- `frontend/index.html`: removed the `/Billing/Billing.css` stylesheet reference.
- Mirrored `index.html` and `Billing/PharmacyBillForm.css` into `backend/src/main/resources/static/` byte-for-byte; deleted the backend static `Billing/Billing.css` copy.

## Verification actually performed
- `tinycss2` parsed `ApplicationCore.css`, `Pharmacy.css`, and the merged `PharmacyBillForm.css`: zero parse errors.
- No remaining `/Billing/Billing.css` references found in frontend or backend HTML/JS.
- Frontend/backend `index.html` copies are identical.
- Frontend/backend `Billing/PharmacyBillForm.css` copies are identical.
- Both old `Billing.css` copies are absent.

## Remaining CSS isolation work
- `ApplicationCore.css` remains loaded because it contains base document and shell styling; it still needs a selector-by-selector ownership audit before it can be removed or reduced.
- `Pharmacy.css` remains loaded and contains Pharmacy header/login styling; its remaining selectors need classification into genuine application-shell styles versus page-owned styles.
- No browser visual regression, Maven build, or PostgreSQL test was run. CSS parsing and file parity do not prove visual equivalence.

## Release status
No release ZIP created. This is a source-level CSS ownership change only.
