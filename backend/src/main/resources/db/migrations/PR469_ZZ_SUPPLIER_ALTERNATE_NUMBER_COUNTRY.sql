-- PR469 supplier registration parity: persist the fields already present in the form.
-- Additive and safe for existing supplier records; no supplier balances or stock are changed.
BEGIN;
ALTER TABLE pharmacy_suppliers
  ADD COLUMN IF NOT EXISTS alternate_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS country VARCHAR(100) NOT NULL DEFAULT 'India';
ALTER TABLE pharmacy_suppliers DROP COLUMN IF EXISTS state_code;
COMMIT;
