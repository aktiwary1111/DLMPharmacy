-- PR472: preserve the explicit supplier invoice round-off separately from calculated line/tax totals.
-- Existing invoices retain a zero round-off and are not rewritten.
BEGIN;
ALTER TABLE pharmacy_purchase_invoices
 ADD COLUMN IF NOT EXISTS round_off_amount NUMERIC(14,2) NOT NULL DEFAULT 0
 CHECK(round_off_amount BETWEEN -0.50 AND 0.50);
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_INVOICE_ROUND_OFF_RECON','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
