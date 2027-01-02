-- PR472: persist reproducible landed-cost allocation by invoice line.
-- Allocation basis: each line's net taxable merchandise value after line discounts/schemes.
-- If all line net values are zero, use accepted quantity as the allocation weight.
-- Effective unit cost is pre-GST and spreads line merchandise value plus allocated freight/other charges
-- across accepted paid and free units from posted GRNs.
BEGIN;
ALTER TABLE pharmacy_purchase_lines
 ADD COLUMN IF NOT EXISTS scheme_code VARCHAR(60);

CREATE TABLE IF NOT EXISTS pharmacy_purchase_line_landed_costs (
 id BIGSERIAL PRIMARY KEY,
 business_id BIGINT NOT NULL REFERENCES businesses(id),
 branch_id BIGINT NOT NULL,
 purchase_invoice_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id),
 purchase_line_id BIGINT NOT NULL REFERENCES pharmacy_purchase_lines(id),
 accepted_quantity NUMERIC(14,3) NOT NULL CHECK(accepted_quantity>0),
 net_merchandise_value NUMERIC(14,2) NOT NULL CHECK(net_merchandise_value>=0),
 freight_allocated NUMERIC(14,2) NOT NULL CHECK(freight_allocated>=0),
 other_cost_allocated NUMERIC(14,2) NOT NULL CHECK(other_cost_allocated>=0),
 total_landed_cost NUMERIC(14,2) NOT NULL CHECK(total_landed_cost>=0),
 effective_cost_per_unit NUMERIC(18,6) NOT NULL CHECK(effective_cost_per_unit>=0),
 allocation_basis VARCHAR(24) NOT NULL CHECK(allocation_basis IN ('NET_LINE_VALUE','ACCEPTED_QUANTITY')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(purchase_line_id),
 FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE INDEX IF NOT EXISTS ix_pr472_landed_cost_invoice ON pharmacy_purchase_line_landed_costs(business_id,branch_id,purchase_invoice_id);
ALTER TABLE pharmacy_purchase_line_landed_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_purchase_line_landed_costs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr472_parent_branch ON pharmacy_purchase_line_landed_costs;
CREATE POLICY pr472_parent_branch ON pharmacy_purchase_line_landed_costs
 USING (EXISTS(SELECT 1 FROM pharmacy_purchase_invoices p WHERE p.id=purchase_invoice_id AND p.business_id=pharmacy_purchase_line_landed_costs.business_id AND p.branch_id=pharmacy_purchase_line_landed_costs.branch_id))
 WITH CHECK (EXISTS(SELECT 1 FROM pharmacy_purchase_invoices p WHERE p.id=purchase_invoice_id AND p.business_id=business_id AND p.branch_id=branch_id));
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_LANDED_COST_ALLOC','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
