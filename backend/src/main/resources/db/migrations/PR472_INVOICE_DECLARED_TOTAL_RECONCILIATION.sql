-- PR472: persist the supplier-declared invoice grand total separately from the calculated payable.
-- Safe for populated databases; existing invoices remain NULL and are not rewritten.
BEGIN;
ALTER TABLE pharmacy_purchase_invoices
 ADD COLUMN IF NOT EXISTS supplier_declared_grand_total NUMERIC(14,2);
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_INV_DECLARED_TOTAL_RECON','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
