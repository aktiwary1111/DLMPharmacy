# PR329 — Product Catalogue Expansion and Pack-to-Stock Conversion

## Scope

Expands Medicine Master into a product catalogue that supports medicines, medical devices, surgical products, consumables, personal care, baby care, cosmetics, health supplements and general retail products.

## Medicine / Product Master

The form is grouped into five sections:

1. Basic information: SKU, product name, generic/salt, brand, manufacturer, marketer, product category and product type.
2. Composition and specifications: dosage form, strength, concentration, route, composition, pack description, purchase unit, base stock unit, units per purchase pack, loose-sale flag, barcode and device-specific details (material, size, capacity, volume, sterile status and warranty).
3. Tax and regulatory details: HSN, GST rate/treatment, prescription requirement, drug schedule, controlled-medicine flag and regulatory/licence notes.
4. Inventory and storage: minimum/maximum stock, reorder quantity, storage condition and cold-chain flag.
5. Additional information: image URL, description, notes and active status.

Medicine-specific and non-medicine fields are conditionally shown based on Product Category. A product identity duplicate check compares product name, manufacturer, dosage form, strength and pack description. Batches remain separate inventory records and must not be entered as duplicate products.

## Pack-to-base-stock conversion

`units_per_purchase_pack` defines how many base stock units are received per purchase pack. Purchase posting multiplies invoice quantity (including free quantity) by this factor before increasing batch stock. Batch purchase cost and MRP are normalized to the base stock unit by dividing the entered per-pack amount by the factor. Purchase returns accept original purchase-pack quantities and convert the stock decrement and ledger movement back to base units.

Example: purchase unit = Strip, base stock unit = Tablet, units per purchase pack = 10. Receiving 5 strips adds 50 tablets to batch inventory. The purchase invoice still retains the supplier's purchase-pack quantity and values.

**Operational rule:** Enter purchase rate and MRP per purchase pack in the purchase invoice. Medicine Master defines the conversion factor and base stock unit. Verify the factor for every product before posting invoices.

## Database upgrade

- New migration: `backend/src/main/resources/db/migrations/PR329_PRODUCT_CATALOGUE_EXPANSION.sql`
- Fresh schema and existing-database startup upgrade: `backend/src/main/resources/db/schema.sql` contains the idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` block.
- Spring SQL initialization is configured as `mode: always` with `db/schema.sql`.

Take a PostgreSQL backup before deploying any schema change. Confirm startup logs show schema initialization succeeded before using the new fields.

## Opening-stock workbook

`templates/DLM-Pharmacy-Product-Master-and-Opening-Stock-Template.xlsx` contains Product Master, Opening Batches and field guidance. It is a capture template, not yet a direct Excel upload/import screen. Product master records must be created in the application before opening batch stock is posted.

## Tax and data-quality safeguards

- GST is not assumed to be 5%. Enter the verified applicable rate and GST treatment; confirm HSN/tax classification before issuing tax invoices.
- Unknown historical purchase costs remain blank/unknown; MRP must not be substituted for cost.
- Expired, damaged, recalled and quarantined stock must be recorded separately and must not be made saleable.
- Product images are currently stored as an optional URL/reference; local image upload and image processing are not part of this change.

## Verification performed

- 13 PR329 static regression assertions passed.
- Existing PR328 operations static regression assertions passed.
- `node --check` passed for both frontend and served static Pharmacy.js copies.
- Maven/Java dependency compilation, PostgreSQL migration execution and interactive browser end-to-end tests were not run in this environment. Do not treat this archive as production-certified until those tests are completed on the target Windows/PostgreSQL machine.
