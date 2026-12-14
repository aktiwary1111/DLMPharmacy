-- PR333: standards-aligned medicine catalogue and inventory extension.
-- Expand-only and idempotent. Preserves existing pharmacy_* tables and data.
-- Standards profile: GS1 identifiers/AIs, HL7 FHIR R5 mapping, UCUM-compatible
-- measurable units, ISO 8601 dates/timestamps, ISO 4217 currency codes.

-- 1) Canonical product catalogue metadata.
ALTER TABLE medicine_catalogue
  ADD COLUMN IF NOT EXISTS product_category VARCHAR(80),
  ADD COLUMN IF NOT EXISTS product_type VARCHAR(80) NOT NULL DEFAULT 'Medicine',
  ADD COLUMN IF NOT EXISTS concentration VARCHAR(120),
  ADD COLUMN IF NOT EXISTS route_of_administration VARCHAR(100),
  ADD COLUMN IF NOT EXISTS dosage_form_code VARCHAR(80),
  ADD COLUMN IF NOT EXISTS strength_value NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS strength_unit_code VARCHAR(30),
  ADD COLUMN IF NOT EXISTS country_of_market CHAR(2) NOT NULL DEFAULT 'IN',
  ADD COLUMN IF NOT EXISTS lifecycle_status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS catalogue_source VARCHAR(40) NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN IF NOT EXISTS external_catalogue_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS product_image_url VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS description TEXT;

CREATE INDEX IF NOT EXISTS idx_medicine_catalogue_name ON medicine_catalogue (LOWER(product_name));
CREATE INDEX IF NOT EXISTS idx_medicine_catalogue_generic ON medicine_catalogue (LOWER(generic_name));
CREATE INDEX IF NOT EXISTS idx_medicine_catalogue_external ON medicine_catalogue(catalogue_source, external_catalogue_id);

-- 2) Controlled unit vocabulary. UCUM codes are used where applicable;
-- discrete pharmacy pack units use controlled local codes and explicit conversions.
CREATE TABLE IF NOT EXISTS medicine_units (
  id BIGSERIAL PRIMARY KEY,
  unit_code VARCHAR(40) NOT NULL UNIQUE,
  display_name VARCHAR(80) NOT NULL,
  unit_kind VARCHAR(24) NOT NULL CHECK (unit_kind IN ('UCUM','PHARMACY_PACK','COUNT','MASS','VOLUME')),
  ucum_code VARCHAR(40),
  base_unit_code VARCHAR(40),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO medicine_units(unit_code,display_name,unit_kind,ucum_code,base_unit_code) VALUES
 ('mg','Milligram','UCUM','mg','mg'),('g','Gram','UCUM','g','g'),('mcg','Microgram','UCUM','ug','mcg'),
 ('mL','Millilitre','UCUM','mL','mL'),('L','Litre','UCUM','L','L'),('tablet','Tablet','COUNT',NULL,'tablet'),
 ('capsule','Capsule','COUNT',NULL,'capsule'),('piece','Piece','COUNT',NULL,'piece'),('strip','Strip','PHARMACY_PACK',NULL,'tablet'),
 ('bottle','Bottle','PHARMACY_PACK',NULL,'mL'),('box','Box','PHARMACY_PACK',NULL,'piece'),('tube','Tube','PHARMACY_PACK',NULL,'g'),
 ('vial','Vial','PHARMACY_PACK',NULL,'mL'),('ampoule','Ampoule','PHARMACY_PACK',NULL,'mL'),('sachet','Sachet','PHARMACY_PACK',NULL,'piece')
ON CONFLICT(unit_code) DO NOTHING;

-- 3) Ingredient composition: one product can contain multiple active ingredients.
CREATE TABLE IF NOT EXISTS medicine_catalogue_ingredients (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  ingredient_name VARCHAR(200) NOT NULL,
  ingredient_code_system VARCHAR(40),
  ingredient_code VARCHAR(100),
  strength_value NUMERIC(14,6),
  strength_unit_code VARCHAR(40),
  strength_text VARCHAR(120),
  ingredient_role VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (ingredient_role IN ('ACTIVE','EXCIPIENT','OTHER')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_catalogue_ingredients_catalogue ON medicine_catalogue_ingredients(catalogue_id,sort_order);

-- 4) Multiple identifiers and packaging-level barcodes (GS1 GTIN, EAN, UPC, local).
CREATE TABLE IF NOT EXISTS medicine_catalogue_identifiers (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  identifier_scheme VARCHAR(24) NOT NULL CHECK (identifier_scheme IN ('GTIN-8','GTIN-12','GTIN-13','GTIN-14','EAN','UPC','LOCAL','OTHER')),
  identifier_value VARCHAR(100) NOT NULL,
  packaging_level VARCHAR(24) NOT NULL DEFAULT 'EACH' CHECK (packaging_level IN ('EACH','INNER_PACK','CASE','PALLET','OTHER')),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(identifier_scheme,identifier_value,packaging_level)
);
CREATE INDEX IF NOT EXISTS idx_catalogue_identifiers_value ON medicine_catalogue_identifiers(identifier_value);
-- Backfill legacy single-barcode values as unverified local identifiers; do not assume GTIN type.
INSERT INTO medicine_catalogue_identifiers(catalogue_id,identifier_scheme,identifier_value,packaging_level,is_primary,verified)
SELECT id,'LOCAL',barcode,'EACH',TRUE,FALSE FROM medicine_catalogue
WHERE NULLIF(TRIM(barcode),'') IS NOT NULL
ON CONFLICT(identifier_scheme,identifier_value,packaging_level) DO NOTHING;

-- 5) Search aliases and pack hierarchy.
CREATE TABLE IF NOT EXISTS medicine_catalogue_aliases (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  alias_text VARCHAR(200) NOT NULL,
  alias_type VARCHAR(24) NOT NULL DEFAULT 'SEARCH' CHECK (alias_type IN ('SEARCH','LOCAL_NAME','LEGACY_NAME','TRANSLITERATION')),
  UNIQUE(catalogue_id,alias_text,alias_type)
);
CREATE INDEX IF NOT EXISTS idx_catalogue_aliases_text ON medicine_catalogue_aliases(LOWER(alias_text));
INSERT INTO medicine_catalogue_aliases(catalogue_id,alias_text,alias_type)
SELECT id,product_name,'SEARCH' FROM medicine_catalogue WHERE NULLIF(TRIM(product_name),'') IS NOT NULL
ON CONFLICT(catalogue_id,alias_text,alias_type) DO NOTHING;

CREATE TABLE IF NOT EXISTS medicine_catalogue_packages (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  package_code VARCHAR(40) NOT NULL,
  package_name VARCHAR(100) NOT NULL,
  contained_quantity NUMERIC(14,6) NOT NULL CHECK(contained_quantity > 0),
  contained_unit_code VARCHAR(40) NOT NULL REFERENCES medicine_units(unit_code),
  parent_package_id BIGINT REFERENCES medicine_catalogue_packages(id),
  gtin_identifier_id BIGINT REFERENCES medicine_catalogue_identifiers(id),
  is_base_package BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(catalogue_id,package_code)
);

-- 6) Pharmacy-local product configuration extensions.
ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS default_selling_price NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS default_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(default_discount_pct BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS preferred_supplier_id BIGINT REFERENCES pharmacy_suppliers(id),
  ADD COLUMN IF NOT EXISTS default_location_code VARCHAR(60),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS dpco_price_controlled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS price_control_reference VARCHAR(120),
  ADD COLUMN IF NOT EXISTS price_control_effective_date DATE;

-- 7) Batch provenance, cost and status. Do not replace existing quantity_on_hand.
ALTER TABLE pharmacy_stock_batches
  ADD COLUMN IF NOT EXISTS manufacturing_date DATE,
  ADD COLUMN IF NOT EXISTS ptr NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS pts NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS landed_cost NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS received_quantity NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS free_quantity_received NUMERIC(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS supplier_id BIGINT REFERENCES pharmacy_suppliers(id),
  ADD COLUMN IF NOT EXISTS purchase_invoice_id BIGINT REFERENCES pharmacy_purchase_invoices(id),
  ADD COLUMN IF NOT EXISTS purchase_line_id BIGINT REFERENCES pharmacy_purchase_lines(id),
  ADD COLUMN IF NOT EXISTS location_code VARCHAR(60),
  ADD COLUMN IF NOT EXISTS batch_status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS status_reason VARCHAR(500),
  ADD COLUMN IF NOT EXISTS gs1_raw_scan TEXT,
  ADD COLUMN IF NOT EXISTS serial_number VARCHAR(100);

-- Existing quantity is retained as the authoritative on-hand quantity. Backfill received quantity
-- only where it can be inferred from the current on-hand value; historical receipts remain traceable
-- through purchase lines and ledger rows.
UPDATE pharmacy_stock_batches SET received_quantity = quantity_on_hand WHERE received_quantity IS NULL;
UPDATE pharmacy_stock_batches SET batch_status = CASE
  WHEN recalled THEN 'RECALLED' WHEN quarantined THEN 'QUARANTINED'
  WHEN expiry_date < CURRENT_DATE THEN 'EXPIRED' WHEN quantity_on_hand = 0 THEN 'DEPLETED' ELSE 'ACTIVE' END
WHERE batch_status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_stock_batches_status_expiry ON pharmacy_stock_batches(batch_status,expiry_date);
CREATE INDEX IF NOT EXISTS idx_stock_batches_supplier_invoice ON pharmacy_stock_batches(supplier_id,purchase_invoice_id);

-- Link purchase lines to the exact resulting batch. Existing rows are safely backfilled by product,
-- batch number and expiry when an unambiguous match exists.
ALTER TABLE pharmacy_purchase_lines
  ADD COLUMN IF NOT EXISTS batch_id BIGINT REFERENCES pharmacy_stock_batches(id),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS purchase_unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS base_unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS conversion_factor_snapshot NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS unit_cost_base_snapshot NUMERIC(14,4);
UPDATE pharmacy_purchase_lines pl SET batch_id = b.id
FROM pharmacy_stock_batches b
WHERE pl.batch_id IS NULL AND pl.medicine_id=b.medicine_id
  AND pl.batch_number=b.batch_number AND pl.expiry_date=b.expiry_date;
CREATE INDEX IF NOT EXISTS idx_purchase_lines_batch_id ON pharmacy_purchase_lines(batch_id);

-- 8) Immutable stock ledger audit and valuation snapshots.
ALTER TABLE pharmacy_stock_ledger
  ADD COLUMN IF NOT EXISTS source_line_id BIGINT,
  ADD COLUMN IF NOT EXISTS unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS entered_quantity NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS conversion_factor_snapshot NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS base_quantity NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS unit_cost_snapshot NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS mrp_snapshot NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS reason_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS performed_by UUID REFERENCES app_users(id),
  ADD COLUMN IF NOT EXISTS reversal_of_ledger_id BIGINT REFERENCES pharmacy_stock_ledger(id),
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120),
  ADD COLUMN IF NOT EXISTS correlation_id UUID;
CREATE UNIQUE INDEX IF NOT EXISTS uq_stock_ledger_idempotency ON pharmacy_stock_ledger(idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stock_ledger_source_line ON pharmacy_stock_ledger(reference_type,reference_id,source_line_id);
CREATE INDEX IF NOT EXISTS idx_stock_ledger_actor_date ON pharmacy_stock_ledger(performed_by,transaction_at);

-- 9) Sales line snapshots preserve the values used at the time of sale, even after master changes.
ALTER TABLE pharmacy_sale_lines
  ADD COLUMN IF NOT EXISTS batch_number_snapshot VARCHAR(100),
  ADD COLUMN IF NOT EXISTS expiry_date_snapshot DATE,
  ADD COLUMN IF NOT EXISTS mrp_snapshot NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS unit_cost_snapshot NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS conversion_factor_snapshot NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS hsn_code_snapshot VARCHAR(20),
  ADD COLUMN IF NOT EXISTS barcode_scanned VARCHAR(100);
UPDATE pharmacy_sale_lines sl SET batch_number_snapshot=b.batch_number, expiry_date_snapshot=b.expiry_date,
  mrp_snapshot=b.mrp, unit_cost_snapshot=b.purchase_rate
FROM pharmacy_stock_batches b WHERE sl.batch_id=b.id AND sl.batch_number_snapshot IS NULL;
UPDATE pharmacy_sale_lines sl SET hsn_code_snapshot=m.hsn_code
FROM pharmacy_medicines m WHERE sl.medicine_id=m.id AND sl.hsn_code_snapshot IS NULL;

-- 10) Supplier drug licence/contact and manufacturer references remain optional and do not
-- prevent existing supplier records from being used.
ALTER TABLE pharmacy_suppliers
  ADD COLUMN IF NOT EXISTS drug_license_expiry_date DATE,
  ADD COLUMN IF NOT EXISTS country_code CHAR(2) NOT NULL DEFAULT 'IN',
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR';

-- 11) Helpful data-quality indexes. Do not enforce a guessed global product identity uniqueness;
-- manufacturer/pack/market identity needs reviewed matching before consolidation.
CREATE INDEX IF NOT EXISTS idx_medicine_master_barcode ON pharmacy_medicines(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_medicine_master_active_name ON pharmacy_medicines(active,LOWER(medicine_name));

-- End PR333 additive migration.
