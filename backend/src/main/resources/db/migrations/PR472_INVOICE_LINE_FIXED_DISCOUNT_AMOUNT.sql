-- Preserve supplier invoice fixed discount amounts separately from percentage discounts and schemes.
BEGIN;
ALTER TABLE pharmacy_purchase_lines
 ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0
 CHECK(discount_amount>=0);
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_INVOICE_LINE_FIXED_DISCOUNT_AMOUNT','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
