-- PR472 F-201: auditable GRN cold-chain remediation and authorised release.
BEGIN;
CREATE TABLE IF NOT EXISTS pharmacy_grn_cold_chain_releases (
 id BIGSERIAL PRIMARY KEY,
 business_id BIGINT NOT NULL,
 branch_id BIGINT NOT NULL,
 grn_id BIGINT NOT NULL REFERENCES pharmacy_goods_receipts(id) ON DELETE RESTRICT,
 observed_min_c NUMERIC(8,2) NOT NULL,
 observed_max_c NUMERIC(8,2) NOT NULL,
 evidence_reference VARCHAR(240) NOT NULL,
 corrective_action VARCHAR(1000) NOT NULL,
 release_reason VARCHAR(500) NOT NULL,
 released_by UUID NOT NULL REFERENCES app_users(id),
 released_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(observed_min_c<=observed_max_c),
 FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id),
 UNIQUE(grn_id)
);
CREATE INDEX IF NOT EXISTS ix_pr472_grn_cold_chain_release_scope
 ON pharmacy_grn_cold_chain_releases(business_id,branch_id,grn_id);
ALTER TABLE pharmacy_grn_cold_chain_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_grn_cold_chain_releases FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr472_cold_chain_release_scope ON pharmacy_grn_cold_chain_releases;
CREATE POLICY pr472_cold_chain_release_scope ON pharmacy_grn_cold_chain_releases
 USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
    AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT)
 WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
    AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
    AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_GRN_COLD_CHAIN_RELEASE_WORKFLOW','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
