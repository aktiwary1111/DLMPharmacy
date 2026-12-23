-- PR472 persistent Procurement Register identity and requisition association.
BEGIN;
CREATE SEQUENCE IF NOT EXISTS pharmacy_procurement_number_seq START WITH 1 INCREMENT BY 1;
CREATE TABLE IF NOT EXISTS pharmacy_procurement_records (id BIGSERIAL PRIMARY KEY,business_id BIGINT NOT NULL,branch_id BIGINT NOT NULL,procurement_number VARCHAR(40) NOT NULL,status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','COMPLETED','CANCELLED')),created_by UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT uq_pr472_procurement_number UNIQUE(business_id,branch_id,procurement_number),CONSTRAINT fk_pr472_procurement_branch FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id));
ALTER TABLE pharmacy_purchase_requisitions ADD COLUMN IF NOT EXISTS procurement_record_id BIGINT;
ALTER TABLE pharmacy_purchase_requisitions ADD CONSTRAINT fk_pr472_requisition_procurement FOREIGN KEY(procurement_record_id) REFERENCES pharmacy_procurement_records(id);
CREATE INDEX IF NOT EXISTS ix_pr472_procurement_branch_created ON pharmacy_procurement_records(business_id,branch_id,created_at DESC);
CREATE INDEX IF NOT EXISTS ix_pr472_requisition_procurement ON pharmacy_purchase_requisitions(procurement_record_id);
ALTER TABLE pharmacy_procurement_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_procurement_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr471_pr472_procurement_branch_isolation ON pharmacy_procurement_records;
CREATE POLICY pr471_pr472_procurement_branch_isolation ON pharmacy_procurement_records USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT) WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
INSERT INTO dlm_schema_migrations(version,status) VALUES ('PR472_PROCUREMENT_ID_LIFECYCLE','APPLIED') ON CONFLICT(version) DO NOTHING;
COMMIT;
