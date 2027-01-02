-- PR472 F-222 to F-230: supplier invoice editing, duplicate rule, supplier claims,
-- price-difference approval, GST on charges and reversal tracking.
-- Existing invoices are not rewritten. New amounts default to zero.
BEGIN;
ALTER TABLE pharmacy_purchase_invoices
 ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS last_edited_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS last_edited_at TIMESTAMPTZ,
 ADD COLUMN IF NOT EXISTS price_set_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS price_approval_status VARCHAR(12) CHECK(price_approval_status IN ('APPROVED','REJECTED')),
 ADD COLUMN IF NOT EXISTS price_approval_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS price_approval_at TIMESTAMPTZ,
 ADD COLUMN IF NOT EXISTS price_approval_reason VARCHAR(500),
 ADD COLUMN IF NOT EXISTS freight_gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(freight_gst_rate BETWEEN 0 AND 100),
 ADD COLUMN IF NOT EXISTS other_landed_cost_gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(other_landed_cost_gst_rate BETWEEN 0 AND 100),
 ADD COLUMN IF NOT EXISTS charges_cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(charges_cgst_amount>=0),
 ADD COLUMN IF NOT EXISTS charges_sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(charges_sgst_amount>=0),
 ADD COLUMN IF NOT EXISTS charges_igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(charges_igst_amount>=0),
 ADD COLUMN IF NOT EXISTS supplier_claim_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(supplier_claim_amount>=0),
 ADD COLUMN IF NOT EXISTS supplier_claim_reason VARCHAR(500);
ALTER TABLE pharmacy_purchase_invoices
 ADD COLUMN IF NOT EXISTS payable_amount NUMERIC(14,2) GENERATED ALWAYS AS (grand_total-supplier_claim_amount) STORED;

ALTER TABLE pharmacy_purchase_lines
 ADD COLUMN IF NOT EXISTS approved_rate NUMERIC(14,4),
 ADD COLUMN IF NOT EXISTS claim_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(claim_quantity>=0),
 ADD COLUMN IF NOT EXISTS claim_rejected_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(claim_rejected_quantity>=0),
 ADD COLUMN IF NOT EXISTS claim_taxable_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(claim_taxable_amount>=0),
 ADD COLUMN IF NOT EXISTS claim_cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(claim_cgst_amount>=0),
 ADD COLUMN IF NOT EXISTS claim_sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(claim_sgst_amount>=0),
 ADD COLUMN IF NOT EXISTS claim_igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(claim_igst_amount>=0),
 ADD COLUMN IF NOT EXISTS claim_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(claim_amount>=0);

ALTER TABLE pharmacy_goods_receipt_lines
 ADD COLUMN IF NOT EXISTS reversed_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(reversed_quantity>=0),
 ADD COLUMN IF NOT EXISTS reversed_free_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(reversed_free_quantity>=0),
 ADD COLUMN IF NOT EXISTS reversed_rejected_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(reversed_rejected_quantity>=0);

-- The live database owner is also subject to branch isolation, so lift it only for the checks below.
ALTER TABLE pharmacy_purchase_invoices NO FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_procurement_audit NO FORCE ROW LEVEL SECURITY;
UPDATE pharmacy_purchase_invoices i SET created_by=a.actor_id,price_set_by=a.actor_id
FROM (SELECT DISTINCT ON(entity_id) entity_id,actor_id FROM pharmacy_procurement_audit
      WHERE entity_type='PURCHASE_INVOICE' AND action='CREATED' AND actor_id IS NOT NULL ORDER BY entity_id,id) a
WHERE a.entity_id=i.id AND i.created_by IS NULL;

-- Duplicate rule: one live invoice per supplier, number and Indian financial year (1 April to 31 March)
-- across every branch of the business. Letter case and spaces are ignored. Cancelled numbers can be used again.
DO $$
DECLARE c RECORD; clash TEXT;
BEGIN
 FOR c IN SELECT conname FROM pg_constraint
  WHERE conrelid='pharmacy_purchase_invoices'::regclass AND contype='u'
   AND pg_get_constraintdef(oid) ILIKE '%supplier_invoice_number%'
 LOOP EXECUTE format('ALTER TABLE pharmacy_purchase_invoices DROP CONSTRAINT %I',c.conname); END LOOP;
 FOR c IN SELECT indexname FROM pg_indexes
  WHERE schemaname=current_schema() AND tablename='pharmacy_purchase_invoices'
   AND indexdef ILIKE 'CREATE UNIQUE%supplier_invoice_number%' AND indexname<>'uq_f225_purchase_invoice_supplier_number_year'
 LOOP EXECUTE format('DROP INDEX %I',c.indexname); END LOOP;
 SELECT string_agg(ids,'; ') INTO clash FROM (
  SELECT string_agg(id::text,', ' ORDER BY id) AS ids FROM pharmacy_purchase_invoices
  WHERE intake_status<>'CANCELLED'
  GROUP BY business_id,supplier_id,UPPER(REGEXP_REPLACE(supplier_invoice_number,'\s+','','g')),EXTRACT(YEAR FROM (invoice_date-INTERVAL '3 months'))
  HAVING COUNT(*)>1) d;
 IF clash IS NOT NULL THEN
  RAISE EXCEPTION 'Duplicate supplier invoices must be cancelled or corrected before this update. Invoice record IDs: %',clash;
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS uq_f225_purchase_invoice_supplier_number_year
 ON pharmacy_purchase_invoices(business_id,supplier_id,(UPPER(REGEXP_REPLACE(supplier_invoice_number,'\s+','','g'))),(EXTRACT(YEAR FROM (invoice_date-INTERVAL '3 months'))))
 WHERE intake_status<>'CANCELLED';
ALTER TABLE pharmacy_purchase_invoices FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_procurement_audit FORCE ROW LEVEL SECURITY;
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_F222_F230_INVOICE_CONTROLS','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
