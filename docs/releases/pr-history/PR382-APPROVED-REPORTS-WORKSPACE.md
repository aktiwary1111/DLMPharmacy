# PR382 — Approved Reports Workspace UI

## Approved design implemented
- Reports landing page uses a fixed two-column desktop composition: searchable report catalogue on the left and a full-width report workspace on the right.
- The initial selection is **GST & Tax → GSTR-1 Sales Summary**.
- Removed the oversized generic reporting banner so the selected report opens directly in the workspace.
- Added the approved compact filter row: date range, tax type, status, from/to dates, More Filters, Apply Filters and Reset.
- Added four coloured summary cards: Taxable Value, CGST, SGST and IGST.
- Added a report table with invoice/customer/tax columns, search, CSV export and print.
- Added a centred empty state when the selected filters return no records.
- More Filters expands inline within the filter panel; it does not cover the report catalogue or workspace.
- Retained the existing DLM Pharmacy visual theme, navigation shell and independent Reports page JS/CSS ownership.
- Kept the existing GST Sales Register and other report routes available.

## Data behaviour
- GSTR-1 summary reads the existing `/api/v1/pharmacy/sales` endpoint.
- KPI totals and rows are calculated from returned sales records; no sample or hard-coded financial values are displayed by the application.
- The initial status filter is Posted. Status `All` can include other returned statuses.
- Date, tax type, status, minimum/maximum total and invoice/customer/GSTIN search filters are applied before CSV export.
- The report does not generate GST portal JSON. Filing/export functionality that is not implemented remains marked Setup-required in the catalogue.

## Verification
- `node --check frontend/Reports/Reports.js` — passed.
- `qa/pr377-reports-module-contract.py` — 14/14 passed.
- `qa/pr378-reports-expansion-contract.py` — 12/12 passed.
- `qa/pr380-reports-drawer-contract.py` — 9/9 passed.
- Browser test using a mocked sales API — passed: desktop sidebar/workspace non-overlap, no desktop horizontal page overflow, KPI aggregation, posted-status filtering, search, tax filter, reset, category/report navigation, empty-state rendering, no browser page errors, and mobile no-horizontal-overflow.
- Frontend/backend Reports JS and CSS copies are byte-identical.
- Frontend/backend `index.html` copies are byte-identical.

## Verification limitations
- Browser interaction tests used a mocked API response; they do not prove live Spring Boot/PostgreSQL integration.
- Full Maven build and live PostgreSQL end-to-end verification were not run in this environment.
