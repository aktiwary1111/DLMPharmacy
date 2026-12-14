# DLM Pharmacy PR386 — Medicine Master invoice catalogue

## Delivered
- Seed 20 Medicine & Product Master entries transcribed from both pages of invoice A001348 (13-Nov-2026).
- Enriched the verified medicine compositions, strengths, dosage forms, manufacturers/marketers and therapeutic categories where supported by online product listings.
- Left unverified product compositions and ambiguous HSN codes blank; retained verification notes instead of guessing.
- Added Composition / Ingredients, Route and HSN columns to the Medicine Master landing table and included them in global search, sorting, filtering and configurable columns.
- Added a browser-rendered preview at `qa/evidence/pr386/medicine-master-catalogue.png`.

## Strict scope boundary
No Purchase Invoice UI, JS, CSS, API controller, invoice schema, purchase records, supplier records, batch records, stock records, stock ledger or invoice-specific values were changed. No invoice batch number, expiry, MRP, purchase rate, discount or quantity was copied into Medicine Master. The seed creates catalogue records only; it does not create opening stock.

## Database behaviour
`backend/src/main/resources/db/schema.sql` includes the idempotent PR386 seed, and the same standalone migration is at `backend/src/main/resources/db/migrations/PR386_INVOICE_MEDICINE_MASTER_CATALOGUE.sql`. The existing Spring SQL initialization is configured to run `db/schema.sql` at application startup. Existing matching product identities are retained and not overwritten.

## Checks
- PR386 master-only SQL contract: PASS (20 products, idempotency guard, no purchase/batch/stock writes).
- PR386 browser fixture: PASS (20 catalogue rows, 10-row pagination, new columns, no browser errors).
- Existing Medicine Master browser regression: PASS.
- Existing Add Product persistence contract: PASS (53 field mappings and API contract).
- Existing product-specification and Add Product regression checks: PASS.
- Existing purchase invoice / draft / layout / lifecycle smoke tests: PASS; purchase code is unchanged.
- MedicineMaster.js and MedicineMaster.css frontend/backend static parity: PASS.
- PR340 architecture test: PASS.
- PR357 module-isolation test has the same two pre-existing Inventory route/export failures in PR385 baseline and PR386; no Inventory files were changed.
- Full Maven build and live PostgreSQL execution: NOT RUN in this environment. The database seed has not been applied to a live pharmacy database here.
