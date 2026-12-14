# PR449 — Inventory Batch Stock Register Compact Toolbar

## Scope
Reduced the vertical height of the Inventory Batch stock register title/record-count row and its Search, Expiry status, Clear filters, and Columns controls. Added stronger visible borders to the search input, expiry selector, and both action buttons so their boundaries are easy to distinguish against the white page background.

## Implementation
- Toolbar row: 38px minimum height with compact vertical padding.
- Register heading: 13px, compact line-height; record count: 10px.
- Search input, Expiry status selector, Clear filters, and Columns buttons: 30px high.
- Search and selector borders: `#b7c8d8`; action-button borders: `#aebfd0`.
- Added teal hover/focus feedback to the action buttons and search field.
- Preserved all Inventory JS, API requests, filtering, column chooser behavior, sorting, pagination, table sizing, full-width alignment, and 1120px minimum table width.
- Frontend and backend static-resource CSS copies are byte-identical.

## Files changed
1. `frontend/Inventory/Inventory.css` — modified; 14 added / 7 deleted lines relative to PR448.
2. `backend/src/main/resources/static/Inventory/Inventory.css` — exact mirrored copy; 14 added / 7 deleted lines relative to PR448.
3. `docs/releases/PR449-INVENTORY-COMPACT-REGISTER-TOOLBAR.md` — added.
4. `verification/pr449/pr449-static-contract.py` — added.
5. `verification/pr449/run_pr449_validation.py` — added.
6. `verification/pr449/browser-results.json` — added.
7. `verification/pr449/PR449-Inventory-Compact-Toolbar.png` — added browser preview.

## Validation
- Chromium browser validation at 1918×886, 1366×768, 1024×768, 768×1024, and 480×900.
- At 1918×886, toolbar row measured 38px; Search, Expiry status, Clear filters, and Columns each measured 30px.
- Action buttons computed border: 1px solid `rgb(174, 191, 208)`; search border: `rgb(183, 200, 216)`.
- Columns menu opened successfully; Clear filters remained clickable.
- Table horizontal scrolling remained enabled at narrow widths; no JS behavior was changed.
- Static contract: 11/11 checks passed.
- `node --check frontend/Inventory/Inventory.js`: passed (unchanged JS).
- Frontend/backend Inventory CSS parity: passed.
- Frontend/backend Inventory JS parity: passed.
- ZIP integrity: verified after packaging.

## Limitations
Browser validation used the actual Inventory page JavaScript and CSS in a reconstructed application shell with controlled API fixture responses. Live Spring Boot/PostgreSQL integration and production-data validation were not run for this UI-only change.
