-- PR472 F-210: retain supplier drug-licence identity and validity at invoice intake.
-- Additive only. Existing invoices are not backfilled from current supplier master values,
-- because doing so would falsely represent present-day licence data as historical snapshots.
BEGIN;
ALTER TABLE pharmacy_purchase_invoices
  ADD COLUMN IF NOT EXISTS supplier_drug_license_snapshot VARCHAR(120),
  ADD COLUMN IF NOT EXISTS supplier_licence_type_snapshot VARCHAR(60),
  ADD COLUMN IF NOT EXISTS supplier_licence_valid_from_snapshot DATE,
  ADD COLUMN IF NOT EXISTS supplier_licence_valid_to_snapshot DATE;
COMMIT;
