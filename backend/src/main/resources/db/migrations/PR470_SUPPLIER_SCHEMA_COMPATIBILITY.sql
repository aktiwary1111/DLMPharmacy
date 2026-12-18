-- PR470 supplier schema compatibility patch.
-- Additive and idempotent: preserves all supplier records, balances and related data.
ALTER TABLE pharmacy_suppliers
  ADD COLUMN IF NOT EXISTS alternate_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS country VARCHAR(100) NOT NULL DEFAULT 'India';

INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR470_SUPPLIER_COMPAT','APPLIED')
ON CONFLICT(version) DO NOTHING;
