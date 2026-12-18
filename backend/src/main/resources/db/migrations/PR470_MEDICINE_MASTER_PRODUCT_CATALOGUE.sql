-- Ensure the PR469 medicine classification/unit prerequisites exist even when
-- an installation has not yet applied the PR469 additive migration.
ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS category_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS subcategory_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS sale_unit VARCHAR(40);
UPDATE pharmacy_medicines
SET sale_unit = COALESCE(NULLIF(trim(base_stock_unit),''), NULLIF(trim(unit_of_measure),''), 'UNIT')
WHERE sale_unit IS NULL OR trim(sale_unit)='';
ALTER TABLE pharmacy_medicines ALTER COLUMN sale_unit SET DEFAULT 'UNIT';
ALTER TABLE pharmacy_medicines ALTER COLUMN sale_unit SET NOT NULL;
ALTER TABLE pharmacy_medicines DROP CONSTRAINT IF EXISTS ck_medicine_subcategory_requires_category;
ALTER TABLE pharmacy_medicines ADD CONSTRAINT ck_medicine_subcategory_requires_category
  CHECK (subcategory_name IS NULL OR (category_name IS NOT NULL AND trim(category_name) <> '')) NOT VALID;
ALTER TABLE pharmacy_medicines VALIDATE CONSTRAINT ck_medicine_subcategory_requires_category;
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_category_hierarchy
  ON pharmacy_medicines(lower(category_name),lower(subcategory_name));

-- PR470 F-085..F-133: medicine product configuration, effective-dated pricing,
-- batch compliance snapshots, audited catalogue maintenance and import support.
-- Additive only. Does not create batches/stock, rewrite existing rates, or reset data.
DO $pr470_preflight$
BEGIN
  IF to_regclass('public.pharmacy_medicines') IS NULL
     OR to_regclass('public.pharmacy_stock_batches') IS NULL
     OR to_regclass('public.pharmacy_audit_log') IS NULL THEN
    RAISE EXCEPTION 'PR470 preflight failed: required medicine, batch or audit tables are missing; no changes applied';
  END IF;
END
$pr470_preflight$;

ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS units_per_strip NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS strips_per_box NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS units_per_carton NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS loose_tablet_sale BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS loose_capsule_sale BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS allow_fractional_conversion BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS max_retail_price NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS default_purchase_price NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS default_ptr NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS default_pts NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS default_mrp NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS default_wholesale_price NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS default_retail_price NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS price_tax_mode VARCHAR(16) NOT NULL DEFAULT 'EXCLUSIVE',
  ADD COLUMN IF NOT EXISTS restricted_sale BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS pharmacist_supervision_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS patient_details_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS prescriber_details_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS batch_tracking_required BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS expiry_tracking_required BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS recall_control_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS quarantine_control_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS controlled_stock_register_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS product_merge_locked BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deactivated_by VARCHAR(160);

ALTER TABLE pharmacy_medicines
  ADD CONSTRAINT ck_pr470_units_positive CHECK (
    (units_per_strip IS NULL OR units_per_strip > 0) AND
    (strips_per_box IS NULL OR strips_per_box > 0) AND
    (units_per_carton IS NULL OR units_per_carton > 0)
  ) NOT VALID;
ALTER TABLE pharmacy_medicines VALIDATE CONSTRAINT ck_pr470_units_positive;
ALTER TABLE pharmacy_medicines
  ADD CONSTRAINT ck_pr470_product_prices_nonnegative CHECK (
    (default_purchase_price IS NULL OR default_purchase_price >= 0) AND
    (default_ptr IS NULL OR default_ptr >= 0) AND
    (default_pts IS NULL OR default_pts >= 0) AND
    (default_mrp IS NULL OR default_mrp >= 0) AND
    (max_retail_price IS NULL OR max_retail_price >= 0) AND
    (default_wholesale_price IS NULL OR default_wholesale_price >= 0) AND
    (default_retail_price IS NULL OR default_retail_price >= 0)
  ) NOT VALID;
ALTER TABLE pharmacy_medicines VALIDATE CONSTRAINT ck_pr470_product_prices_nonnegative;
ALTER TABLE pharmacy_medicines
  ADD CONSTRAINT ck_pr470_tax_mode CHECK (price_tax_mode IN ('INCLUSIVE','EXCLUSIVE')) NOT VALID;
ALTER TABLE pharmacy_medicines VALIDATE CONSTRAINT ck_pr470_tax_mode;

-- Product packaging is configuration only. Conversion history is immutable evidence
-- of changes to the product's conversion rules, not a batch or stock movement.
CREATE TABLE IF NOT EXISTS medicine_packaging_conversions (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  from_unit VARCHAR(40) NOT NULL,
  to_unit VARCHAR(40) NOT NULL,
  conversion_factor NUMERIC(18,6) NOT NULL CHECK (conversion_factor > 0),
  is_sale_conversion BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(160),
  CHECK (lower(from_unit) <> lower(to_unit))
);
CREATE INDEX IF NOT EXISTS idx_pr470_pack_conversion_product
  ON medicine_packaging_conversions(medicine_id,active);

CREATE TABLE IF NOT EXISTS medicine_packaging_conversion_history (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  conversion_id BIGINT,
  action VARCHAR(20) NOT NULL CHECK (action IN ('CREATED','UPDATED','DEACTIVATED')),
  before_values JSONB,
  after_values JSONB NOT NULL,
  changed_by VARCHAR(160),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_pr470_conversion_history
  ON medicine_packaging_conversion_history(medicine_id,changed_at DESC);

-- Product-level price policies/defaults and effective-dated customer/distributor rules.
CREATE TABLE IF NOT EXISTS medicine_price_rules (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  price_type VARCHAR(24) NOT NULL CHECK (price_type IN
    ('PURCHASE','PTR','PTS','MRP','SELLING','MAX_RETAIL','WHOLESALE','RETAIL','DISCOUNT')),
  customer_category_code VARCHAR(40),
  distributor_code VARCHAR(80),
  amount NUMERIC(14,4) NOT NULL CHECK (amount >= 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  tax_mode VARCHAR(16) NOT NULL DEFAULT 'EXCLUSIVE' CHECK (tax_mode IN ('INCLUSIVE','EXCLUSIVE')),
  discount_basis VARCHAR(16) NOT NULL DEFAULT 'PERCENT' CHECK (discount_basis IN ('PERCENT','AMOUNT')),
  effective_from DATE NOT NULL,
  effective_to DATE,
  approval_status VARCHAR(16) NOT NULL DEFAULT 'APPROVED'
    CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')),
  created_by VARCHAR(160),
  approved_by VARCHAR(160),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (effective_to IS NULL OR effective_to >= effective_from),
  CHECK ((approval_status='APPROVED' AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
      OR approval_status<>'APPROVED')
);
CREATE INDEX IF NOT EXISTS idx_pr470_price_rules_lookup
  ON medicine_price_rules(medicine_id,price_type,effective_from DESC,approval_status);
CREATE INDEX IF NOT EXISTS idx_pr470_price_rules_customer
  ON medicine_price_rules(medicine_id,customer_category_code,distributor_code);

CREATE TABLE IF NOT EXISTS medicine_price_history (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  price_rule_id BIGINT REFERENCES medicine_price_rules(id),
  price_type VARCHAR(24) NOT NULL,
  previous_amount NUMERIC(14,4),
  new_amount NUMERIC(14,4) NOT NULL,
  effective_from DATE NOT NULL,
  tax_mode VARCHAR(16) NOT NULL,
  changed_by VARCHAR(160),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_pr470_price_history
  ON medicine_price_history(medicine_id,changed_at DESC);

CREATE TABLE IF NOT EXISTS medicine_price_approvals (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  price_rule_id BIGINT NOT NULL REFERENCES medicine_price_rules(id),
  requested_by VARCHAR(160) NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decision VARCHAR(16) NOT NULL DEFAULT 'PENDING'
    CHECK (decision IN ('PENDING','APPROVED','REJECTED')),
  decided_by VARCHAR(160),
  decided_at TIMESTAMPTZ,
  decision_note VARCHAR(1000),
  CHECK ((decision='PENDING' AND decided_by IS NULL AND decided_at IS NULL)
      OR (decision<>'PENDING' AND decided_by IS NOT NULL AND decided_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_pr470_price_approval_queue
  ON medicine_price_approvals(decision,requested_at);

-- Product-level compliance flags stay on pharmacy_medicines. These records attach
-- actual events/status to an existing batch only; they never create batch/stock rows.
CREATE TABLE IF NOT EXISTS medicine_batch_compliance (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id),
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  purchase_rate NUMERIC(14,4),
  batch_mrp NUMERIC(14,4),
  gst_rate NUMERIC(7,4),
  gst_amount NUMERIC(14,4),
  batch_status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
    CHECK (batch_status IN ('AVAILABLE','RECALLED','QUARANTINED','RELEASED','EXPIRED')),
  cold_chain_verified BOOLEAN,
  cold_chain_notes VARCHAR(1000),
  recall_reference VARCHAR(160),
  quarantine_reason VARCHAR(1000),
  updated_by VARCHAR(160),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(batch_id),
  CHECK (purchase_rate IS NULL OR purchase_rate >= 0),
  CHECK (batch_mrp IS NULL OR batch_mrp >= 0),
  CHECK (gst_rate IS NULL OR gst_rate BETWEEN 0 AND 100),
  CHECK (gst_amount IS NULL OR gst_amount >= 0)
);
CREATE INDEX IF NOT EXISTS idx_pr470_batch_compliance_status
  ON medicine_batch_compliance(batch_status,updated_at DESC);

-- Product merge is a reversible reference/audit operation; source products and
-- historical transaction rows are retained and source product is only deactivated.
CREATE TABLE IF NOT EXISTS medicine_product_merges (
  id BIGSERIAL PRIMARY KEY,
  source_medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  target_medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  reason VARCHAR(1000) NOT NULL,
  merged_by VARCHAR(160) NOT NULL,
  merged_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  source_snapshot JSONB NOT NULL,
  CHECK (source_medicine_id <> target_medicine_id),
  UNIQUE(source_medicine_id)
);
CREATE INDEX IF NOT EXISTS idx_pr470_product_merge_target
  ON medicine_product_merges(target_medicine_id);

CREATE TABLE IF NOT EXISTS medicine_catalogue_import_audit (
  id BIGSERIAL PRIMARY KEY,
  import_type VARCHAR(24) NOT NULL CHECK (import_type IN
    ('MEDICINES','PRICE_UPDATE','TAX_UPDATE','MANUFACTURERS','CATEGORIES')),
  file_name VARCHAR(255),
  row_count INTEGER NOT NULL DEFAULT 0,
  accepted_count INTEGER NOT NULL DEFAULT 0,
  rejected_count INTEGER NOT NULL DEFAULT 0,
  imported_by VARCHAR(160),
  imported_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  result_summary JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_pr470_import_audit_time
  ON medicine_catalogue_import_audit(imported_at DESC);

-- A schema marker is used by release checks; it does not trigger a migration itself.
CREATE TABLE IF NOT EXISTS dlm_schema_migrations (
  version VARCHAR(40) PRIMARY KEY,
  status VARCHAR(16) NOT NULL CHECK (status IN ('APPLIED')),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR470','APPLIED') ON CONFLICT(version) DO NOTHING;
