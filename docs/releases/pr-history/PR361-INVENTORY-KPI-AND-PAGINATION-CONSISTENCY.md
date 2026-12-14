# PR361 — Inventory KPI and Pagination Consistency

## Scope
Refine only the Inventory landing page. Customer, Doctor, Employee, Medicine Master, Supplier, Stock Alerts, Purchase Invoices and Purchase Returns workflows are not functionally changed by this PR.

## Changes
- Replaced the four large nested summary cards with a compact single-row KPI strip for Units on hand, Active batches, Expiring within 90 days and Expired batches.
- Kept the existing summary API values and warning colours; no API, database or calculation logic was changed.
- Matched Inventory pagination height and control sizing to Medicine & Product Master: 28px height, compact buttons/select, single-line controls, and pinned immediately above the application footer.
- Preserved Inventory search, expiry filter, per-column filtering, sorting, column visibility, product detail navigation, empty-row filling and selected-page-size row-height calculation.
- Kept Inventory JavaScript and CSS independent and synchronized frontend/backend copies.
- Updated Inventory asset cache tokens to PR361.

## Validation
- `node --check frontend/Inventory/Inventory.js` — passed.
- `node qa/pr358-all-landing-columns-contract.js` — passed, including frontend/backend parity.
- `node scripts/test-pr357-module-isolation.js` — passed.
- `python qa/pr360-stock-alerts-purchase-returns-smoke.py` — passed.
- `python qa/pr361-inventory-layout-smoke.py` — passed: four KPI values, 28px pagination, 10/15/20 row counts, row-height formula and responsive widths; no browser errors.
- ZIP integrity check — passed.

## Verification boundary
Browser checks use mocked API responses. Maven compilation, live PostgreSQL persistence, authentication and deployment were not run in this environment.
