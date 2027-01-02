-- F-231–F-244: preserve promotion source on commercial documents.
BEGIN;
ALTER TABLE pharmacy_purchase_order_lines
 ADD COLUMN IF NOT EXISTS scheme_promotion_source_snapshot VARCHAR(20);
ALTER TABLE pharmacy_purchase_lines
 ADD COLUMN IF NOT EXISTS scheme_promotion_source_snapshot VARCHAR(20);
UPDATE pharmacy_purchase_order_lines pol
 SET scheme_promotion_source_snapshot=ss.promotion_source
 FROM pharmacy_purchase_orders po
 JOIN pharmacy_supplier_schemes ss ON ss.business_id=po.business_id AND ss.supplier_id=po.supplier_id
 WHERE po.id=pol.order_id AND ss.scheme_code=pol.scheme_code
   AND pol.scheme_promotion_source_snapshot IS NULL;
UPDATE pharmacy_purchase_lines pl
 SET scheme_promotion_source_snapshot=ss.promotion_source
 FROM pharmacy_purchase_invoices pi
 JOIN pharmacy_supplier_schemes ss ON ss.business_id=pi.business_id AND ss.supplier_id=pi.supplier_id
 WHERE pi.id=pl.purchase_id AND ss.scheme_code=pl.scheme_code
   AND pl.scheme_promotion_source_snapshot IS NULL;
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_F231_F244_SCHEME_SNAPSHOT','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
