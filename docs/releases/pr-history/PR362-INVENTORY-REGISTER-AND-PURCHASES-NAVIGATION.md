# PR362 — Inventory Register Toolbar and Purchases Menu Behaviour

## Scope
UI-only refinement based on the supplied Inventory and navigation screenshots. Existing Inventory data, summary calculations, API contracts, table filtering/sorting, column visibility, pagination state and purchase workflows remain unchanged.

## Changes
- Kept the Inventory KPI strip compact and unchanged from PR361.
- Kept `Batch stock register`, the live batch-record count, `Clear filters` and `Columns` in one horizontal heading row on desktop.
- Kept the Inventory search input and `Expiry status` selector aligned in one horizontal filter row; responsive layouts may wrap naturally at narrow widths.
- Preserved the Medicine & Product Master pagination geometry from PR361.
- Styled the Purchases dropdown to match the Administration dropdown.
- Purchases and Administration dropdowns now open by click, close when a submenu item is selected, close when clicking outside, and are mutually exclusive.
- Active Purchases route remains highlighted without forcing its submenu open after navigation.
- Kept frontend/backend static copies synchronized and updated cache tokens.

## Validation
- `node --check frontend/core/ApplicationRouter.js` — passed.
- `node --check frontend/Inventory/Inventory.js` — passed.
- `python qa/pr361-inventory-layout-smoke.py` — passed (KPI values, pagination height, 10/15/20 rows, responsive widths, no browser errors).
- `python qa/pr360-stock-alerts-purchase-returns-smoke.py` — passed (Stock Alerts and Purchase Returns workflows).
- `python qa/pr362-inventory-toolbar-purchases-menu.py` — passed (single-line register heading/actions, single-line search/expiry controls, Purchases click toggle, close-on-selection, outside click, and mutual exclusion with Administration).
- Frontend/backend asset parity and ZIP integrity — verified before delivery.

## Verification boundary
Browser tests use mocked API responses. Live PostgreSQL persistence, authentication, Maven compilation and deployment were not run in this environment.
