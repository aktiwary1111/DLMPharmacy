-- F-231–F-244: persist landed-cost allocation at accepted GRN-line/batch granularity.
BEGIN;
ALTER TABLE pharmacy_purchase_line_landed_costs
 DROP CONSTRAINT IF EXISTS pharmacy_purchase_line_landed_costs_purchase_line_id_key;
ALTER TABLE pharmacy_purchase_line_landed_costs
 ADD COLUMN IF NOT EXISTS grn_id BIGINT REFERENCES pharmacy_goods_receipts(id),
 ADD COLUMN IF NOT EXISTS grn_line_id BIGINT REFERENCES pharmacy_goods_receipt_lines(id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_pr472_line_grn_landed_cost
 ON pharmacy_purchase_line_landed_costs(purchase_line_id,grn_line_id)
 WHERE grn_line_id IS NOT NULL;
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_F231_F244_GRN_LANDED_COST','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
