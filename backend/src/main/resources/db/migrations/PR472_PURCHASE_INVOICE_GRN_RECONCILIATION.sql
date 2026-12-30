-- PR472 invoice-to-GRN many-to-many and line-level quantity reconciliation.
BEGIN;
CREATE TABLE IF NOT EXISTS pharmacy_purchase_invoice_grns (
 id BIGSERIAL PRIMARY KEY,
 purchase_invoice_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id) ON DELETE RESTRICT,
 grn_id BIGINT NOT NULL REFERENCES pharmacy_goods_receipts(id) ON DELETE RESTRICT,
 business_id BIGINT NOT NULL REFERENCES businesses(id),
 branch_id BIGINT NOT NULL,
 linked_by UUID REFERENCES app_users(id),
 linked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(purchase_invoice_id,grn_id),
 FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_purchase_invoice_grn_allocations (
 id BIGSERIAL PRIMARY KEY,
 purchase_invoice_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id) ON DELETE RESTRICT,
 purchase_line_id BIGINT NOT NULL REFERENCES pharmacy_purchase_lines(id) ON DELETE RESTRICT,
 grn_id BIGINT NOT NULL REFERENCES pharmacy_goods_receipts(id) ON DELETE RESTRICT,
 grn_line_id BIGINT NOT NULL REFERENCES pharmacy_goods_receipt_lines(id) ON DELETE RESTRICT,
 allocated_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(allocated_quantity>=0),
 allocated_free_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(allocated_free_quantity>=0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(purchase_line_id,grn_line_id),
 CHECK(allocated_quantity>0 OR allocated_free_quantity>0)
);
CREATE INDEX IF NOT EXISTS ix_pr472_invoice_grn_grn ON pharmacy_purchase_invoice_grns(grn_id);
CREATE INDEX IF NOT EXISTS ix_pr472_invoice_grn_alloc_invoice ON pharmacy_purchase_invoice_grn_allocations(purchase_invoice_id);
CREATE INDEX IF NOT EXISTS ix_pr472_invoice_grn_alloc_receipt ON pharmacy_purchase_invoice_grn_allocations(grn_line_id);
ALTER TABLE pharmacy_purchase_invoice_grns ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_purchase_invoice_grns FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr472_business_branch_isolation ON pharmacy_purchase_invoice_grns;
CREATE POLICY pr472_business_branch_isolation ON pharmacy_purchase_invoice_grns USING (business_id=current_setting('app.business_id',true)::bigint AND branch_id=current_setting('app.branch_id',true)::bigint) WITH CHECK (business_id=current_setting('app.business_id',true)::bigint AND branch_id=current_setting('app.branch_id',true)::bigint);
COMMIT;
