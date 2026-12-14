# PR332 — Medicine Catalogue, Local Master, Batch Stock and Ledger

## Data model

- `medicine_catalogue`: one shared product identity per distinct product/pack (name, generic/salt, brand, manufacturer, dosage form, strength, pack, composition and barcode).
- `medicine_master`: compatibility view over the existing `pharmacy_medicines` table. This remains the one-store/local record and retains SKU, category, tax configuration, reorder levels, storage settings and other pharmacy-specific settings.
- `medicine_batches`: compatibility view over `pharmacy_stock_batches`. MRP, purchase rate, batch number, expiry and on-hand quantity remain batch-specific.
- `stock_ledger`: compatibility view over the append-only `pharmacy_stock_ledger`.

## Migration and compatibility

The schema migration creates `medicine_catalogue`, adds nullable `catalogue_id` to existing `pharmacy_medicines`, backfills catalogue identities for existing products, and links the existing local master rows. It does not delete or rewrite existing batch quantities, purchase invoices or ledger movements. Existing APIs continue to use the established `pharmacy_*` table names; the requested domain names are exposed as views to avoid breaking older SQL and application code.

New Medicine Master create/update operations synchronize the catalogue identity and link the local master row. Product identity uses product name + manufacturer + dosage form + strength + pack size. Existing duplicate validation remains in place.

## Batch/MRP behaviour

MRP is deliberately not moved into the catalogue. The existing purchase line and stock batch records retain MRP and purchase rate per batch. Therefore Dolo 650 batch A can retain MRP ₹90 while batch B has MRP ₹130, without creating a second product. Existing stock-ledger immutability is preserved.

## Important verification note

This patch was prepared against the supplied PR331 archive. Maven is not installed in the build container, and no PostgreSQL instance is available here, so Java compilation, schema execution against a live database, and end-to-end UI testing could not be run. Run the normal local `mvn test` / `mvn spring-boot:run` and verify the migration on a backup or test database before using it with live stock.
