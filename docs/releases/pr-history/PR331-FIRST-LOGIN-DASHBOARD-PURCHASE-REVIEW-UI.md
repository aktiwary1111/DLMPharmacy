# PR331 — First-login dashboard and Purchase Review UI consistency

## Changes
- Wrapped the first-login dashboard in the existing Pharmacy module page shell so its four KPI cards render as a balanced responsive grid rather than full-width stacked blocks.
- Applied the same compact page header, white panel, border, typography and spacing treatment used by the Pharmacy master/landing pages to Purchase Review.
- Styled purchase line items as a readable bordered table with horizontal overflow contained inside the table area.
- Aligned subtotal, tax and grand total labels/values in a compact summary panel; preserved invoice data, posted status, back navigation and Confirm & Post Goods Receipt action.
- Synchronized `frontend/Pharmacy.js`, `frontend/Pharmacy.css`, and `frontend/index.html` with the Spring Boot served copies under `backend/src/main/resources/static/`.
- Updated asset query versions to force browsers to load the corrected files.

## Verification
- `node --check` passed for frontend and served `Pharmacy.js`.
- `qa/pr331-dashboard-purchase-review-regression.py`: 7/7 checks passed.
- Two older unrelated repository scripts currently fail on existing assertions about doctor directory loading and business customer form fields; no changes were made to those workflows.
- No browser-based visual/runtime test was run in this environment.
