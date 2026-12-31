-- PR472 GRN closure hardening: explicit cold-chain policy, reversal metadata and indexes.
BEGIN;

ALTER TABLE pharmacy_medicines
 ADD COLUMN IF NOT EXISTS cold_chain_min_temp_c NUMERIC(8,2),
 ADD COLUMN IF NOT EXISTS cold_chain_max_temp_c NUMERIC(8,2),
 ADD COLUMN IF NOT EXISTS cold_chain_max_excursion_minutes INTEGER;

DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_pr472_medicine_cold_chain_range') THEN
  ALTER TABLE pharmacy_medicines ADD CONSTRAINT ck_pr472_medicine_cold_chain_range
   CHECK (
    (cold_chain_min_temp_c IS NULL AND cold_chain_max_temp_c IS NULL)
    OR (cold_chain_min_temp_c IS NOT NULL AND cold_chain_max_temp_c IS NOT NULL
        AND cold_chain_min_temp_c <= cold_chain_max_temp_c)
   );
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_pr472_medicine_cold_chain_excursion') THEN
  ALTER TABLE pharmacy_medicines ADD CONSTRAINT ck_pr472_medicine_cold_chain_excursion
   CHECK (cold_chain_max_excursion_minutes IS NULL OR cold_chain_max_excursion_minutes >= 0);
 END IF;
END $$;

DO $
DECLARE status_constraint TEXT;
BEGIN
 SELECT conname INTO status_constraint FROM pg_constraint
 WHERE conrelid='pharmacy_goods_receipts'::regclass AND contype='c'
   AND pg_get_constraintdef(oid) ILIKE '%status%';
 IF status_constraint IS NOT NULL THEN
  EXECUTE format('ALTER TABLE pharmacy_goods_receipts DROP CONSTRAINT %I',status_constraint);
 END IF;
 ALTER TABLE pharmacy_goods_receipts ADD CONSTRAINT ck_pr472_grn_status
  CHECK(status IN ('DRAFT','PENDING_INSPECTION','PENDING_APPROVAL','APPROVED','POSTED','REJECTED','CANCELLED','REVERSED'));
END $;

ALTER TABLE pharmacy_goods_receipts
 ADD COLUMN IF NOT EXISTS reversed_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS reversed_at TIMESTAMPTZ,
 ADD COLUMN IF NOT EXISTS reversal_reason VARCHAR(500);

CREATE INDEX IF NOT EXISTS ix_pr472_grn_history_lookup
 ON pharmacy_procurement_audit(business_id,branch_id,entity_type,entity_id,created_at,id)
 WHERE entity_type='GRN';

CREATE INDEX IF NOT EXISTS ix_pr472_grn_invoice_line_received
 ON pharmacy_goods_receipt_lines(supplier_invoice_line_id,grn_id)
 WHERE supplier_invoice_line_id IS NOT NULL;

INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_GRN_CLOSURE_HARDENING','APPLIED')
ON CONFLICT(version) DO NOTHING;

COMMIT;
