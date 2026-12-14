# PR374 Medicine Master Alignment Repair

## Defect addressed
The reported runtime screenshot showed the Medicine & Product Master headings and row values drifting horizontally, with the View / Edit control appearing under a non-Action heading.

## Code correction
- Replaced fractional `fr`/`minmax()` grid tracks with deterministic per-column pixel tracks generated once from the same visible-column list for both the header and each data row.
- Removed the fixed 1540px grid minimum that allowed max-content sizing to vary independently between header and body rows.
- Kept header and data rows inside the same horizontal scroll container.
- Added a response-field normalizer for canonical snake_case and supported camelCase aliases without changing the API contract or database schema.
- Kept Action as a non-hideable final column; View / Edit is rendered only in that column.
- Mirrored the corrected frontend JS/CSS byte-for-byte into Spring Boot static resources.

## Verification performed
- `node --check` on frontend and backend MedicineMaster.js: PASS.
- `qa/pr374-medicine-master-browser.py`: PASS using mocked API data, including header-to-cell x-position and width equality for every visible column, Action at far right, configurable columns, sorting, filtering, barcode display, and shared horizontal scrolling.
- Frontend/backend MedicineMaster.js and MedicineMaster.css byte parity: PASS.

## Scope and limitations
This repair targets the Medicine Master alignment defect shown in the user's screenshot. The browser regression uses fixture API responses; it does not prove the live PostgreSQL records contain correct product values. Unexpected values already stored in product records (for example `???` or `500` in the wrong business field) must be investigated against the live `/api/v1/pharmacy/medicines` response and the corresponding database row. No database values were rewritten by this UI repair.
