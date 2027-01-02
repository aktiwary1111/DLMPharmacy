-- PR472 explicit GRN source lineage: PO line or direct supplier-invoice line.
-- Existing direct receipts are retained as LEGACY_DIRECT; new writes must use one of the two explicit source types.
BEGIN;
ALTER TABLE pharmacy_goods_receipts
 ADD COLUMN IF NOT EXISTS source_type VARCHAR(24) NOT NULL DEFAULT 'LEGACY_DIRECT',
 ADD COLUMN IF NOT EXISTS supplier_invoice_id BIGINT REFERENCES pharmacy_purchase_invoices(id) ON DELETE RESTRICT;
UPDATE pharmacy_goods_receipts
 SET source_type='PO'
 WHERE order_id IS NOT NULL AND source_type='LEGACY_DIRECT';
ALTER TABLE pharmacy_goods_receipts
 ADD CONSTRAINT ck_pr472_grn_source_header CHECK (
  (source_type='PO' AND order_id IS NOT NULL AND supplier_invoice_id IS NULL)
  OR (source_type='DIRECT_INVOICE' AND order_id IS NULL AND supplier_invoice_id IS NOT NULL)
  OR source_type='LEGACY_DIRECT'
 );
ALTER TABLE pharmacy_goods_receipt_lines
 ADD COLUMN IF NOT EXISTS supplier_invoice_line_id BIGINT REFERENCES pharmacy_purchase_lines(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS ix_pr472_grn_invoice_source ON pharmacy_goods_receipts(business_id,branch_id,supplier_invoice_id);
CREATE INDEX IF NOT EXISTS ix_pr472_grn_invoice_line_source ON pharmacy_goods_receipt_lines(supplier_invoice_line_id);
CREATE OR REPLACE FUNCTION pr472_validate_grn_line_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE source_kind VARCHAR(24); invoice_id BIGINT; order_id_value BIGINT; invoice_line_owner BIGINT;
BEGIN
 SELECT source_type,supplier_invoice_id,order_id INTO source_kind,invoice_id,order_id_value
 FROM pharmacy_goods_receipts WHERE id=NEW.grn_id;
 IF source_kind='PO' THEN
  IF NEW.order_line_id IS NULL OR NEW.supplier_invoice_line_id IS NOT NULL THEN
   RAISE EXCEPTION 'PO GRN line requires a purchase-order line and cannot reference an invoice line';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pharmacy_purchase_order_lines WHERE id=NEW.order_line_id AND order_id=order_id_value) THEN
   RAISE EXCEPTION 'GRN purchase-order line does not belong to its selected order';
  END IF;
 ELSIF source_kind='DIRECT_INVOICE' THEN
  IF NEW.order_line_id IS NOT NULL OR NEW.supplier_invoice_line_id IS NULL THEN
   RAISE EXCEPTION 'Direct-invoice GRN line requires a supplier-invoice line and cannot reference a PO line';
  END IF;
  SELECT purchase_id INTO invoice_line_owner FROM pharmacy_purchase_lines WHERE id=NEW.supplier_invoice_line_id;
  IF invoice_line_owner IS DISTINCT FROM invoice_id THEN
   RAISE EXCEPTION 'GRN supplier-invoice line does not belong to its selected invoice';
  END IF;
 ELSIF source_kind<>'LEGACY_DIRECT' THEN
  RAISE EXCEPTION 'Unsupported GRN source type';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_pr472_validate_grn_line_source ON pharmacy_goods_receipt_lines;
CREATE TRIGGER trg_pr472_validate_grn_line_source
 BEFORE INSERT OR UPDATE OF grn_id,order_line_id,supplier_invoice_line_id
 ON pharmacy_goods_receipt_lines FOR EACH ROW EXECUTE FUNCTION pr472_validate_grn_line_source();
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_GRN_EXPLICIT_SOURCE_LINEAGE','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
