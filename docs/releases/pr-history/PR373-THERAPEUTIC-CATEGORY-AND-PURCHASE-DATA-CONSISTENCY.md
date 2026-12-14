# PR373 — Therapeutic Category Dropdown and Product/Purchase/Batch Consistency

## Changes
- Replaced the free-text Therapeutic Category control with an optional dropdown.
- Added predefined values: Analgesic, Antibiotic, Antacid, Antihistamine, Antidiabetic, Antihypertensive, Antifungal, Antiviral, Antiseptic, Antipyretic, Cardiovascular, Gastrointestinal, Respiratory, Dermatological, Nutritional Supplement, and Other.
- Selecting Other reveals a required text field. The selected predefined value or custom value is saved through the existing `therapeutic_category` property.
- Existing custom therapeutic-category values hydrate as Other plus the saved text, so editing does not discard them.
- The existing Medicine Master Therapeutic Category column, search, sort and column-filter configuration already use `therapeutic_category`; no separate category table or schema migration is needed.
- Updated the Add Product runtime asset version and kept frontend and Spring Boot static copies synchronized.

## Product / purchase / batch data contract audit
- Add Product persists product identity and attributes to `pharmacy_medicines`; `therapeutic_category` is an existing column and is included in medicine create/update operations.
- Medicine Master reads `pharmacy_medicines` records and already exposes Therapeutic Category as a configurable column; the medicines API search already includes `therapeutic_category`.
- New Purchase Invoice selects an existing medicine by `medicineId`; the purchase line references `pharmacy_medicines(id)` and captures invoice/batch-specific values separately.
- Saving a purchase creates a DRAFT invoice and lines. It does not post stock.
- The explicit goods-receipt posting endpoint creates or updates `pharmacy_stock_batches` and writes `pharmacy_stock_ledger` entries transactionally.
- Batch identity is product + batch number + expiry date. A product may therefore have multiple batches.

## Important scope note
This PR does not introduce a new catalogue/batch schema or alter purchase APIs. Historical purchase line rendering currently joins the current medicine name/SKU from the product master; immutable product-name/SKU snapshots on historical invoice lines are not implemented by this PR and remain a separate migration decision. Supplier/invoice and batch-level transaction fields remain stored on their existing purchase/batch records.

## Validation
- `node --check frontend/AddProduct.js` — passed.
- Frontend AddProduct JS equals Spring Boot static AddProduct JS — passed.
- Frontend MedicineMaster JS equals Spring Boot static MedicineMaster JS — passed.
- Frontend Purchases JS equals Spring Boot static Purchases JS — passed.
- Frontend AddProduct CSS equals Spring Boot static AddProduct CSS — passed.
- Frontend and Spring Boot static index asset version — passed.
- Static contract assertions for Other selection, required custom value, existing `therapeutic_category` persistence, Medicine Master search/column, draft-vs-post stock behaviour — passed.
- Maven/Spring Boot and live PostgreSQL execution — not run (Maven is not installed in this environment).
- Live browser interaction — not run.
