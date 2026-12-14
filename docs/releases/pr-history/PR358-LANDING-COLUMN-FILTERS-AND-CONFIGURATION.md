# PR358 — Landing-page column filters and column configuration

## Scope

Provide the same visible funnel filter affordance beside filterable column labels and a page-owned **Columns** configuration control across all record landing pages.

Landing pages covered:

- Medicine & Product Master
- Customers
- Employees
- Doctors
- Suppliers
- Inventory
- Stock Alerts (column configuration is scoped separately to Low stock, Near expiry and Expired tabs)
- Purchases

Customers, Employees, Doctors and Medicine & Product Master already had independent filter and column-configuration implementations; those implementations were retained. Suppliers was upgraded from a fixed optional-column toggle to per-column visibility. Inventory, Stock Alerts and Purchases now have per-column filter controls, sorting and per-page column configuration.

## Behaviour

- Each filter icon opens a filter panel for its own column.
- Multiple column filters can be active simultaneously.
- Sorting remains ascending/descending per selected column.
- Global search remains separate on Suppliers, Inventory and Purchases; Inventory's expiry-status selector is preserved.
- Columns can be shown or hidden individually. At least one data column remains visible; action/detail columns remain available where required for workflow access.
- Column visibility is held in each page's own module state and survives page re-entry during the current application session.
- No landing page calls another page's internal JavaScript or CSS.
- Existing 10/15/20 pagination, empty-row filling, row-height calculation and footer-pinned pagination are preserved.

## Files changed

Frontend and matching Spring Boot static copies:

- `frontend/Suppliers/Suppliers.js`, `frontend/Suppliers/Suppliers.css`
- `frontend/Inventory/Inventory.js`, `frontend/Inventory/Inventory.css`
- `frontend/StockAlerts/StockAlerts.js`, `frontend/StockAlerts/StockAlerts.css`
- `frontend/Purchases/Purchases.js`, `frontend/Purchases/Purchases.css`

Added QA:

- `qa/pr358-all-landing-columns-contract.js`
- `qa/pr358-landing-filter-columns-smoke.py`
- `qa/pr358-landing-filter-columns-evidence.py`
- Screenshots under `qa/evidence/pr358/`

## Verification

Passed:

- JavaScript syntax checks for all changed page modules.
- All existing `scripts/test*.js` regression tests.
- `node qa/pr358-all-landing-columns-contract.js` — all eight landing pages expose per-column filter and column configuration controls; changed frontend/backend assets are byte-identical.
- `python qa/pr357-landing-module-smoke.py` — Suppliers, Inventory, Stock Alerts and Purchases render 10/15/20 rows, compute row heights from available table height, pin pagination above the footer, and have no browser errors. Checked desktop, tablet and mobile viewport widths.
- `python qa/pr358-landing-filter-columns-smoke.py` — verified filter controls and hide/show behaviour of individual columns on all four updated pages.
- `python qa/phase2-purchase-inventory-static-smoke.py` — purchase/inventory workflow static checks.
- Frontend/backend parity checks for all eight updated static assets.

Maven build and live PostgreSQL integration were not run in this environment.

## Scope constraint confirmed for this delivery

Customers, Employees and Doctors landing-page behaviour and styling are left unchanged by the column-filter/column-configuration work. Their existing page-owned modules are retained; the only permitted adjustment in those three pages is the shared landing-page row-height/pagination calculation requirement. No filter UI, column configuration UI, table labels, actions, or other landing-page presentation changes are introduced to those three pages in this delivery.
