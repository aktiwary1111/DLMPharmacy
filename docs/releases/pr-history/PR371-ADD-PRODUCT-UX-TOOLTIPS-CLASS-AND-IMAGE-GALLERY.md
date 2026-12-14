# PR371 — Add Product UX, Tooltips, Product Class and Image Gallery

## Scope
- Standardized Add Product field labels to 14px semibold with consistent controls.
- Added accessible hover/focus tooltips for form fields and native title guidance for repeated ingredient/barcode row controls.
- Renamed `Generic Name / Salt` to `Generic Name`.
- Renamed `Medicine / Product Sub-category` to `Product Class` and supplied business classifications distinct from dosage forms.
- Kept Dosage Form as the separate pharmaceutical presentation field.
- Moved barcode identifiers into a dedicated Product Identifiers & Packaging section; existing identifier records and legacy single barcode values continue to hydrate and save through existing API contracts.
- Added a multi-image local Product Image Gallery with view labels, primary-image selection, preview and removal.
- Preserved legacy FRONT/BACK image rows and backfilled them into the new gallery without deleting original records.
- Added additive `medicine_product_image_gallery` schema and API endpoints; existing image table and APIs remain intact.
- Kept the four product specification fields always visible and editable.

## Database compatibility
`backend/src/main/resources/db/schema.sql` adds the gallery table/indexes and inserts the new Product Class lookup labels with `ON CONFLICT DO NOTHING`. The legacy image table is not dropped or modified. Existing product, batch, stock, barcode, purchase and billing records are not deleted or rewritten.

The standalone migration is `backend/src/main/resources/db/migrations/PR371_PRODUCT_IMAGE_GALLERY.sql`.

## Verification performed
- `node --check frontend/AddProduct.js` — passed.
- `qa/pr369-product-specifications-always-visible.py` — passed (4 specification fields remain visible/editable across categories; values persist when category changes; no browser errors).
- `qa/pr371-add-product-revision-smoke.py` — passed (Add Product render, corrected labels, Product Class separation, tooltips, barcode section and multiple-image upload control).
- Frontend source and runtime static copies were synchronized.

## Not verified in this environment
- Maven/Spring Boot compilation and startup against PostgreSQL were not run because Maven is unavailable in this environment.
- The additive SQL migration has not been executed against the user's local database. Keep a database backup before first startup of this PR, as with any schema update.
