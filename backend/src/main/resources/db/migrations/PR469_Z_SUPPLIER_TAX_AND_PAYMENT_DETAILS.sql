-- PR469 additive supplier tax and payment details. Existing supplier and ledger data is preserved.
ALTER TABLE pharmacy_suppliers
  ADD COLUMN IF NOT EXISTS state_code VARCHAR(5),
  ADD COLUMN IF NOT EXISTS state_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS bank_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS account_holder_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS account_number VARCHAR(80),
  ADD COLUMN IF NOT EXISTS ifsc_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS upi_id VARCHAR(120);
