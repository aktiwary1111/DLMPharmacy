# PR385 — Reports landing and full-width detail navigation

## Approved behaviour
- The Reports landing page shows the searchable report catalogue on the left and the selected report workspace on the right.
- Selecting any report type hides the catalogue and opens the report in a full-width detail workspace.
- The detail heading is a breadcrumb: `Reports > <Selected report>`.
- Clicking `Reports` in the breadcrumb returns to the Reports landing page and restores the left catalogue.
- The behaviour applies consistently across GST, Sales, Purchase, Stock, Financial & Accounting, and Other report groups.
- Existing DLM Pharmacy theme, navigation shell, report APIs, and independent Reports page JS/CSS ownership are retained.

## Implementation
- Added explicit `reportDetailView` state to `frontend/Reports/Reports.js`.
- Landing mode renders the catalogue; detail mode omits the catalogue from the DOM and renders the workspace at full available width.
- Added an accessible `Reports` breadcrumb button to return to the landing page.
- Kept existing report loaders and API contracts unchanged.
- Added detail-mode styles in `frontend/Reports/Reports.css`.
- Synchronized frontend and Spring Boot static copies of Reports JS/CSS.
- Updated asset cache keys in both frontend and backend `index.html` files.

## Verification
- `node --check frontend/Reports/Reports.js` — PASS.
- `qa/pr385-report-detail-navigation-browser.py` — PASS: landing catalogue visible; selecting Purchase Register hides the catalogue; detail workspace spans available width; Reports breadcrumb restores the landing catalogue; GST Sales Register follows the same behaviour; all 41 report links across all report groups enter detail mode and expose the breadcrumb.
- `qa/pr383-reports-layout-browser.py` — PASS: desktop catalogue/workspace do not overlap; mobile layout has no horizontal page overflow.
- `qa/pr384-reports-browser.py` — PASS: desktop heading/filter layout, compact filter row, inline advanced filters, and mobile no-horizontal-overflow checks.
- `qa/pr382-reports-approved-ui-contract.py` — 16/16 PASS.
- `qa/pr377-reports-module-contract.py` — 14/14 PASS.
- `qa/pr378-reports-expansion-contract.py` — 12/12 PASS.
- `qa/pr380-reports-drawer-contract.py` — 9/9 PASS.
- Frontend/backend Reports JS, Reports CSS, and `index.html` copies are byte-identical.

## Verification limitations
- Browser interaction tests use mocked empty API responses; they verify UI behaviour and navigation, not live transaction data.
- Live PostgreSQL/API end-to-end verification and a full Maven build were not performed for this UI navigation change.
