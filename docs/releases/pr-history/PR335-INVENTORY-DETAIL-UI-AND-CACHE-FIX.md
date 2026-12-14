# PR335 — Medicine Catalogue and Inventory Detail UI

## Purpose
Address the reported absence of visible changes after PR334 and provide a medicine-level inventory detail experience using the existing DLM Pharmacy visual language.

## Changes
- Replaced the PR331 JavaScript cache token with `PR335-INVENTORY-DETAIL-UI` in both active and frontend index files.
- Medicine Master editor now uses a responsive three-column field layout on desktop, two columns on tablet and one column on narrow screens; existing fields and save behaviour are retained.
- Inventory batch rows now include a **View product** action.
- Added a medicine-level detail page with product summary and tabs for Batches, Purchases, Purchase Returns, Sales, Stock Ledger and Additional Info.
- Added a read-only stock-ledger endpoint scoped to a medicine.
- Kept purchase receipt and billing posting rules unchanged in this UI-focused release.
- Kept backend/static and frontend copies of Pharmacy.js, Pharmacy.css and index.html synchronized.

## Important scope notes
- The Sales and Purchase Returns tabs currently show their respective existing registers, not a medicine-filtered transaction history. The current APIs do not expose medicine-specific sales/return detail in a single query.
- PO, Stock Transfer, Blocked Stock and QR actions shown in the reference screenshots are not represented as functional tabs in this release because corresponding end-to-end workflows are not established by the current APIs.
- The medicine summary does not invent a standard MRP if the medicine master record does not contain one. Batch MRP remains authoritative in the Batches tab.

## Validation
- `node --check backend/src/main/resources/static/Pharmacy.js` passed.
- ZIP integrity checked after packaging.
- Maven compilation, PostgreSQL migration/startup and browser end-to-end testing were not run in this environment. Apply to a backup/staging database first and verify against the running application.
