-- PR472 F-156-F166: branch attribution and requisition decision snapshots.
-- No historical rows are assigned to a branch. Unexpected legacy rows stop this migration.
BEGIN;

DO $guard$
BEGIN
 IF EXISTS (SELECT 1 FROM pharmacy_stock_batches) THEN
  RAISE EXCEPTION 'PR472 branch attribution stopped: pharmacy_stock_batches contains rows; do not auto-assign stock to a branch';
 END IF;
 IF EXISTS (SELECT 1 FROM pharmacy_sales) THEN
  RAISE EXCEPTION 'PR472 branch attribution stopped: pharmacy_sales contains rows; do not auto-assign sales to a branch';
 END IF;
END
$guard$;

ALTER TABLE pharmacy_stock_batches
 ADD COLUMN IF NOT EXISTS business_id BIGINT,
 ADD COLUMN IF NOT EXISTS branch_id BIGINT;
ALTER TABLE pharmacy_sales
 ADD COLUMN IF NOT EXISTS business_id BIGINT,
 ADD COLUMN IF NOT EXISTS branch_id BIGINT;

ALTER TABLE pharmacy_stock_batches
 ALTER COLUMN business_id SET NOT NULL,
 ALTER COLUMN branch_id SET NOT NULL;
ALTER TABLE pharmacy_sales
 ALTER COLUMN business_id SET NOT NULL,
 ALTER COLUMN branch_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_branches_business_id_id ON branches(business_id,id);

ALTER TABLE pharmacy_stock_batches
 ADD CONSTRAINT fk_pr472_stock_business_branch FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id);
ALTER TABLE pharmacy_sales
 ADD CONSTRAINT fk_pr472_sales_business_branch FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id);

ALTER TABLE pharmacy_stock_batches
 DROP CONSTRAINT IF EXISTS pharmacy_stock_batches_medicine_id_batch_number_expiry_date_key;
ALTER TABLE pharmacy_stock_batches
 ADD CONSTRAINT uq_pr472_stock_branch_batch UNIQUE(business_id,branch_id,medicine_id,batch_number,expiry_date);

ALTER TABLE pharmacy_purchase_requisitions
 DROP CONSTRAINT IF EXISTS pharmacy_purchase_requisitions_status_check;
ALTER TABLE pharmacy_purchase_requisitions
 ADD CONSTRAINT pharmacy_purchase_requisitions_status_check
 CHECK(status IN ('DRAFT','SUBMITTED','RETURNED','APPROVED','REJECTED','CANCELLED','ORDERED'));
ALTER TABLE pharmacy_purchase_requisitions
 ADD COLUMN IF NOT EXISTS revision_number INTEGER NOT NULL DEFAULT 1,
 ADD COLUMN IF NOT EXISTS decision_reason VARCHAR(500),
 ADD COLUMN IF NOT EXISTS required_by_date DATE;

-- A database sequence guarantees unique, non-editable requisition references.
CREATE SEQUENCE IF NOT EXISTS pharmacy_purchase_requisition_number_seq START WITH 1 INCREMENT BY 1;

ALTER TABLE pharmacy_purchase_requisition_lines
 ADD COLUMN IF NOT EXISTS system_expected_demand NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(system_expected_demand>=0),
 ADD COLUMN IF NOT EXISTS demand_sales_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(demand_sales_quantity>=0),
 ADD COLUMN IF NOT EXISTS demand_calculated_at TIMESTAMPTZ,
 ADD COLUMN IF NOT EXISTS demand_adjustment NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(demand_adjustment>=0);

ALTER TABLE pharmacy_stock_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_stock_batches FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr471_pr472_branch_isolation ON pharmacy_stock_batches;
CREATE POLICY pr471_pr472_branch_isolation ON pharmacy_stock_batches
 USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
    AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT)
 WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
    AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
    AND current_setting('dlm.active_branch_can_operate',TRUE)='true');

ALTER TABLE pharmacy_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_sales FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr471_pr472_branch_isolation ON pharmacy_sales;
CREATE POLICY pr471_pr472_branch_isolation ON pharmacy_sales
 USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
    AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT)
 WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
    AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
    AND current_setting('dlm.active_branch_can_operate',TRUE)='true');

CREATE INDEX IF NOT EXISTS ix_pr472_stock_branch_medicine
 ON pharmacy_stock_batches(business_id,branch_id,medicine_id,expiry_date);
CREATE INDEX IF NOT EXISTS ix_pr472_sales_branch_date
 ON pharmacy_sales(business_id,branch_id,invoice_date,status);

INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_REQ_BRANCH_F156_F166','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
