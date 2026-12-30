-- PR472 procurement lifecycle foundation: requisitions, orders, GRNs, invoice reconciliation,
-- supplier schemes, payment allocation and immutable audit events. Additive and non-destructive.
BEGIN;

CREATE TABLE IF NOT EXISTS pharmacy_purchase_requisitions (
 id BIGSERIAL PRIMARY KEY, business_id BIGINT NOT NULL REFERENCES businesses(id),
 branch_id BIGINT NOT NULL, requisition_number VARCHAR(40) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','SUBMITTED','APPROVED','REJECTED','CANCELLED','ORDERED')),
 requested_by UUID NOT NULL REFERENCES app_users(id), approved_by UUID REFERENCES app_users(id),
 requested_at TIMESTAMPTZ, approved_at TIMESTAMPTZ, notes VARCHAR(1000),
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(business_id,branch_id,requisition_number),
 FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_purchase_requisition_lines (
 id BIGSERIAL PRIMARY KEY, requisition_id BIGINT NOT NULL REFERENCES pharmacy_purchase_requisitions(id) ON DELETE CASCADE,
 medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
 available_stock NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(available_stock>=0),
 minimum_stock NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(minimum_stock>=0),
 expected_demand NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(expected_demand>=0),
 reorder_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(reorder_quantity>=0),
 requested_quantity NUMERIC(14,3) NOT NULL CHECK(requested_quantity>0),
 preferred_supplier_id BIGINT REFERENCES pharmacy_suppliers(id), notes VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS pharmacy_purchase_orders (
 id BIGSERIAL PRIMARY KEY, business_id BIGINT NOT NULL REFERENCES businesses(id), branch_id BIGINT NOT NULL,
 supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id), requisition_id BIGINT REFERENCES pharmacy_purchase_requisitions(id),
 order_number VARCHAR(40) NOT NULL, order_date DATE NOT NULL DEFAULT CURRENT_DATE, expected_delivery_date DATE,
 status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PENDING_APPROVAL','APPROVED','PARTIALLY_RECEIVED','RECEIVED','CANCELLED')),
 terms_conditions TEXT, subtotal NUMERIC(14,2) NOT NULL DEFAULT 0, discount_total NUMERIC(14,2) NOT NULL DEFAULT 0,
 tax_total NUMERIC(14,2) NOT NULL DEFAULT 0, expected_total NUMERIC(14,2) NOT NULL DEFAULT 0,
 created_by UUID NOT NULL REFERENCES app_users(id), approved_by UUID REFERENCES app_users(id), approved_at TIMESTAMPTZ,
 cancelled_by UUID REFERENCES app_users(id), cancelled_at TIMESTAMPTZ, cancel_reason VARCHAR(500),
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(business_id,branch_id,order_number), FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_purchase_order_lines (
 id BIGSERIAL PRIMARY KEY, order_id BIGINT NOT NULL REFERENCES pharmacy_purchase_orders(id) ON DELETE CASCADE,
 medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id), ordered_quantity NUMERIC(14,3) NOT NULL CHECK(ordered_quantity>0),
 free_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(free_quantity>=0), received_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(received_quantity>=0),
 rejected_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(rejected_quantity>=0), outstanding_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(outstanding_quantity>=0),
 batch_number VARCHAR(100), ptr NUMERIC(14,4) NOT NULL DEFAULT 0, pts NUMERIC(14,4) NOT NULL DEFAULT 0,
 discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(discount_pct BETWEEN 0 AND 100),
 scheme_code VARCHAR(60), scheme_amount NUMERIC(14,2) NOT NULL DEFAULT 0, gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
 line_total NUMERIC(14,2) NOT NULL DEFAULT 0, notes VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS pharmacy_goods_receipts (
 id BIGSERIAL PRIMARY KEY, business_id BIGINT NOT NULL REFERENCES businesses(id), branch_id BIGINT NOT NULL,
 order_id BIGINT REFERENCES pharmacy_purchase_orders(id), supplier_id BIGINT REFERENCES pharmacy_suppliers(id), grn_number VARCHAR(40) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PENDING_INSPECTION','PENDING_APPROVAL','APPROVED','POSTED','REJECTED','CANCELLED')),
 supplier_document_name VARCHAR(255), supplier_document_path TEXT, inspection_notes VARCHAR(1000),
 cold_chain_status VARCHAR(30) NOT NULL DEFAULT 'NOT_APPLICABLE',
 received_by UUID NOT NULL REFERENCES app_users(id), approved_by UUID REFERENCES app_users(id), approved_at TIMESTAMPTZ, posted_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(business_id,branch_id,grn_number), FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_procurement_attachments (
 id BIGSERIAL PRIMARY KEY,business_id BIGINT NOT NULL REFERENCES businesses(id),branch_id BIGINT NOT NULL,kind VARCHAR(24) NOT NULL CHECK(kind IN ('SUPPLIER_DOCUMENT','INSPECTION_PHOTO')),original_name VARCHAR(255) NOT NULL,stored_name VARCHAR(100) NOT NULL UNIQUE,mime_type VARCHAR(100) NOT NULL,file_size BIGINT NOT NULL CHECK(file_size>0 AND file_size<=10485760),uploaded_by UUID NOT NULL REFERENCES app_users(id),created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE INDEX IF NOT EXISTS ix_pr472_attachment_scope ON pharmacy_procurement_attachments(business_id,branch_id,kind);

CREATE TABLE IF NOT EXISTS pharmacy_goods_receipt_lines (
 id BIGSERIAL PRIMARY KEY, grn_id BIGINT NOT NULL REFERENCES pharmacy_goods_receipts(id) ON DELETE CASCADE,
 order_line_id BIGINT REFERENCES pharmacy_purchase_order_lines(id), purchase_rate NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(purchase_rate>=0), medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
 barcode VARCHAR(80), batch_number VARCHAR(100), manufacturing_date DATE, expiry_date DATE, mrp NUMERIC(14,2) NOT NULL DEFAULT 0,
 received_quantity NUMERIC(14,3) NOT NULL DEFAULT 0, free_quantity NUMERIC(14,3) NOT NULL DEFAULT 0,
 damaged_quantity NUMERIC(14,3) NOT NULL DEFAULT 0, short_quantity NUMERIC(14,3) NOT NULL DEFAULT 0,
 excess_quantity NUMERIC(14,3) NOT NULL DEFAULT 0, wrong_medicine BOOLEAN NOT NULL DEFAULT FALSE,
 rejected_quantity NUMERIC(14,3) NOT NULL DEFAULT 0, accepted_quantity NUMERIC(14,3) NOT NULL DEFAULT 0,
 inspection_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK(inspection_status IN ('PENDING','ACCEPTED','REJECTED')),
 photo_paths TEXT[], notes VARCHAR(500),
 CHECK(accepted_quantity>=0 AND rejected_quantity>=0 AND damaged_quantity>=0 AND short_quantity>=0 AND excess_quantity>=0)
);

ALTER TABLE pharmacy_goods_receipts ADD COLUMN IF NOT EXISTS supplier_id BIGINT REFERENCES pharmacy_suppliers(id);
UPDATE pharmacy_goods_receipts g SET supplier_id=o.supplier_id FROM pharmacy_purchase_orders o WHERE o.id=g.order_id AND g.supplier_id IS NULL;
ALTER TABLE pharmacy_goods_receipts ALTER COLUMN order_id DROP NOT NULL;
ALTER TABLE pharmacy_goods_receipts ALTER COLUMN supplier_id SET NOT NULL;
ALTER TABLE pharmacy_goods_receipt_lines ADD COLUMN IF NOT EXISTS purchase_rate NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(purchase_rate>=0);

ALTER TABLE pharmacy_purchase_invoices
 ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id),
 ADD COLUMN IF NOT EXISTS branch_id BIGINT,
 ADD COLUMN IF NOT EXISTS goods_receipt_id BIGINT REFERENCES pharmacy_goods_receipts(id),
 ADD COLUMN IF NOT EXISTS purchase_order_id BIGINT REFERENCES pharmacy_purchase_orders(id),
 ADD COLUMN IF NOT EXISTS freight_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS other_landed_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS invoice_posted_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS cancelled_by UUID REFERENCES app_users(id),
 ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
 ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(500);
UPDATE pharmacy_purchase_invoices p SET business_id=s.business_id
FROM pharmacy_suppliers s WHERE p.supplier_id=s.id AND p.business_id IS NULL;
CREATE INDEX IF NOT EXISTS ix_pr472_purchase_invoice_scope ON pharmacy_purchase_invoices(business_id,branch_id,intake_status);

CREATE TABLE IF NOT EXISTS pharmacy_supplier_schemes (
 id BIGSERIAL PRIMARY KEY, business_id BIGINT NOT NULL REFERENCES businesses(id), supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id),
 medicine_id BIGINT REFERENCES pharmacy_medicines(id), scheme_code VARCHAR(60) NOT NULL, scheme_name VARCHAR(160) NOT NULL,
 scheme_type VARCHAR(24) NOT NULL CHECK(scheme_type IN ('BUY_X_GET_Y','PERCENT_DISCOUNT','FIXED_DISCOUNT','FREE_QUANTITY','BONUS_STOCK')),
 buy_quantity NUMERIC(14,3), free_quantity NUMERIC(14,3), discount_value NUMERIC(14,2), valid_from DATE NOT NULL, valid_to DATE,
 promotion_source VARCHAR(20) NOT NULL DEFAULT 'DISTRIBUTOR' CHECK(promotion_source IN ('MANUFACTURER','DISTRIBUTOR')),
 active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(business_id,supplier_id,scheme_code), CHECK(valid_to IS NULL OR valid_to>=valid_from)
);

CREATE TABLE IF NOT EXISTS pharmacy_supplier_payment_vouchers (
 id BIGSERIAL PRIMARY KEY, business_id BIGINT NOT NULL REFERENCES businesses(id), branch_id BIGINT NOT NULL,
 supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id), voucher_number VARCHAR(40) NOT NULL,
 payment_date DATE NOT NULL DEFAULT CURRENT_DATE, payment_mode VARCHAR(24) NOT NULL CHECK(payment_mode IN ('CASH','BANK','UPI','NEFT','RTGS','IMPS','CHEQUE')),
 amount NUMERIC(14,2) NOT NULL CHECK(amount>0), reference_number VARCHAR(120), cheque_number VARCHAR(80),
 status VARCHAR(20) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK(status IN ('PENDING_APPROVAL','APPROVED','POSTED','CANCELLED','REVERSED')),
 notes VARCHAR(500), created_by UUID NOT NULL REFERENCES app_users(id), approved_by UUID REFERENCES app_users(id),
 approved_at TIMESTAMPTZ, cancelled_by UUID REFERENCES app_users(id), cancelled_at TIMESTAMPTZ, cancellation_reason VARCHAR(500),
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(business_id,branch_id,voucher_number),
 FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_supplier_payment_invoice_allocations (
 id BIGSERIAL PRIMARY KEY, voucher_id BIGINT NOT NULL REFERENCES pharmacy_supplier_payment_vouchers(id),
 purchase_invoice_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id),
 amount NUMERIC(14,2) NOT NULL CHECK(amount>0), UNIQUE(voucher_id,purchase_invoice_id)
);
CREATE TABLE IF NOT EXISTS pharmacy_procurement_audit (
 id BIGSERIAL PRIMARY KEY, business_id BIGINT NOT NULL REFERENCES businesses(id), branch_id BIGINT NOT NULL,
 entity_type VARCHAR(30) NOT NULL, entity_id BIGINT NOT NULL, action VARCHAR(40) NOT NULL,
 actor_id UUID NOT NULL REFERENCES app_users(id), before_state JSONB, after_state JSONB,
 reason VARCHAR(500), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);

CREATE INDEX IF NOT EXISTS ix_pr472_requisitions_branch ON pharmacy_purchase_requisitions(business_id,branch_id,status);
CREATE INDEX IF NOT EXISTS ix_pr472_orders_branch ON pharmacy_purchase_orders(business_id,branch_id,status,supplier_id);
CREATE INDEX IF NOT EXISTS ix_pr472_grn_branch ON pharmacy_goods_receipts(business_id,branch_id,status,order_id);
CREATE INDEX IF NOT EXISTS ix_pr472_payment_branch ON pharmacy_supplier_payment_vouchers(business_id,branch_id,supplier_id,status);
CREATE INDEX IF NOT EXISTS ix_pr472_payment_alloc_invoice ON pharmacy_supplier_payment_invoice_allocations(purchase_invoice_id);

-- Procurement tables use the same two-context branch RLS contract as PR471.
DO $rls$
DECLARE t TEXT;
BEGIN
 FOREACH t IN ARRAY ARRAY['pharmacy_purchase_requisitions','pharmacy_purchase_orders','pharmacy_goods_receipts','pharmacy_supplier_payment_vouchers','pharmacy_procurement_audit'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('DROP POLICY IF EXISTS pr472_business_branch_isolation ON %I',t);
  EXECUTE format('CREATE POLICY pr472_business_branch_isolation ON %I USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT) WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
 END LOOP;
END $rls$;

-- Child records inherit the owning branch's visibility; schemes are business-wide.
DO $child_rls$
BEGIN
 ALTER TABLE pharmacy_purchase_requisition_lines ENABLE ROW LEVEL SECURITY;
 ALTER TABLE pharmacy_purchase_requisition_lines FORCE ROW LEVEL SECURITY;
 DROP POLICY IF EXISTS pr472_parent_branch ON pharmacy_purchase_requisition_lines;
 CREATE POLICY pr472_parent_branch ON pharmacy_purchase_requisition_lines
  USING (EXISTS(SELECT 1 FROM pharmacy_purchase_requisitions p WHERE p.id=requisition_id))
  WITH CHECK (EXISTS(SELECT 1 FROM pharmacy_purchase_requisitions p WHERE p.id=requisition_id));
 ALTER TABLE pharmacy_purchase_order_lines ENABLE ROW LEVEL SECURITY;
 ALTER TABLE pharmacy_purchase_order_lines FORCE ROW LEVEL SECURITY;
 DROP POLICY IF EXISTS pr472_parent_branch ON pharmacy_purchase_order_lines;
 CREATE POLICY pr472_parent_branch ON pharmacy_purchase_order_lines
  USING (EXISTS(SELECT 1 FROM pharmacy_purchase_orders p WHERE p.id=order_id))
  WITH CHECK (EXISTS(SELECT 1 FROM pharmacy_purchase_orders p WHERE p.id=order_id));
 ALTER TABLE pharmacy_procurement_attachments ENABLE ROW LEVEL SECURITY;
 ALTER TABLE pharmacy_procurement_attachments FORCE ROW LEVEL SECURITY;
 DROP POLICY IF EXISTS pr472_business_scope ON pharmacy_procurement_attachments;
 CREATE POLICY pr472_business_scope ON pharmacy_procurement_attachments USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT) WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT);
 ALTER TABLE pharmacy_goods_receipt_lines ENABLE ROW LEVEL SECURITY;
 ALTER TABLE pharmacy_goods_receipt_lines FORCE ROW LEVEL SECURITY;
 DROP POLICY IF EXISTS pr472_parent_branch ON pharmacy_goods_receipt_lines;
 CREATE POLICY pr472_parent_branch ON pharmacy_goods_receipt_lines
  USING (EXISTS(SELECT 1 FROM pharmacy_goods_receipts p WHERE p.id=grn_id))
  WITH CHECK (EXISTS(SELECT 1 FROM pharmacy_goods_receipts p WHERE p.id=grn_id));
 ALTER TABLE pharmacy_supplier_schemes ENABLE ROW LEVEL SECURITY;
 ALTER TABLE pharmacy_supplier_schemes FORCE ROW LEVEL SECURITY;
 DROP POLICY IF EXISTS pr472_business_scope ON pharmacy_supplier_schemes;
 CREATE POLICY pr472_business_scope ON pharmacy_supplier_schemes
  USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT)
  WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);
 ALTER TABLE pharmacy_supplier_payment_invoice_allocations ENABLE ROW LEVEL SECURITY;
 ALTER TABLE pharmacy_supplier_payment_invoice_allocations FORCE ROW LEVEL SECURITY;
 DROP POLICY IF EXISTS pr472_parent_branch ON pharmacy_supplier_payment_invoice_allocations;
 CREATE POLICY pr472_parent_branch ON pharmacy_supplier_payment_invoice_allocations
  USING (EXISTS(SELECT 1 FROM pharmacy_supplier_payment_vouchers p WHERE p.id=voucher_id))
  WITH CHECK (EXISTS(SELECT 1 FROM pharmacy_supplier_payment_vouchers p WHERE p.id=voucher_id));
END
$child_rls$;

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS supplier_declared_grand_total NUMERIC(14,2);

INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_PURCHASE_LIFECYCLE_F156_F260','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
