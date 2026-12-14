-- PR368: Medicine Master V1.0 enrichment for a single-store, offline pharmacy.
-- Expand-only, idempotent. Existing medicine, purchase, batch, sale and ledger data is preserved.

CREATE TABLE IF NOT EXISTS pharmacy_manufacturers (
  id BIGSERIAL PRIMARY KEY,
  manufacturer_name VARCHAR(200) NOT NULL,
  normalized_name VARCHAR(200) NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO pharmacy_manufacturers(manufacturer_name,normalized_name)
SELECT DISTINCT TRIM(manufacturer), LOWER(REGEXP_REPLACE(TRIM(manufacturer),'\s+',' ','g'))
FROM pharmacy_medicines
WHERE NULLIF(TRIM(manufacturer),'') IS NOT NULL
ON CONFLICT(normalized_name) DO NOTHING;

ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS manufacturer_id BIGINT REFERENCES pharmacy_manufacturers(id),
  ADD COLUMN IF NOT EXISTS therapeutic_category VARCHAR(120),
  ADD COLUMN IF NOT EXISTS product_weightage NUMERIC(14,6) CHECK (product_weightage IS NULL OR product_weightage >= 0),
  ADD COLUMN IF NOT EXISTS product_weightage_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS packaging_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS pack_quantity NUMERIC(14,6) CHECK (pack_quantity IS NULL OR pack_quantity > 0),
  ADD COLUMN IF NOT EXISTS pack_quantity_unit VARCHAR(40);
UPDATE pharmacy_medicines m SET manufacturer_id=f.id
FROM pharmacy_manufacturers f
WHERE m.manufacturer_id IS NULL
  AND LOWER(REGEXP_REPLACE(TRIM(m.manufacturer),'\s+',' ','g'))=f.normalized_name;
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_manufacturer ON pharmacy_medicines(manufacturer_id);
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_therapeutic_category ON pharmacy_medicines(LOWER(therapeutic_category));

ALTER TABLE medicine_catalogue_ingredients ADD COLUMN IF NOT EXISTS source_system VARCHAR(40) NOT NULL DEFAULT 'LOCAL';
ALTER TABLE medicine_catalogue_identifiers ADD COLUMN IF NOT EXISTS source_system VARCHAR(40) NOT NULL DEFAULT 'LOCAL';
ALTER TABLE medicine_catalogue_packages ADD COLUMN IF NOT EXISTS source_system VARCHAR(40) NOT NULL DEFAULT 'LOCAL';

-- Keep at most one primary identifier per catalogue; retain all identifiers and demote only duplicate primary flags.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY catalogue_id ORDER BY is_primary DESC,id) AS rn
  FROM medicine_catalogue_identifiers WHERE is_primary=TRUE
)
UPDATE medicine_catalogue_identifiers i SET is_primary=FALSE
FROM ranked r WHERE i.id=r.id AND r.rn>1;
CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_catalogue_one_primary_identifier
  ON medicine_catalogue_identifiers(catalogue_id) WHERE is_primary=TRUE;

ALTER TABLE medicine_catalogue
  ADD COLUMN IF NOT EXISTS therapeutic_category VARCHAR(120),
  ADD COLUMN IF NOT EXISTS product_weightage NUMERIC(14,6) CHECK (product_weightage IS NULL OR product_weightage >= 0),
  ADD COLUMN IF NOT EXISTS product_weightage_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS packaging_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS pack_quantity NUMERIC(14,6) CHECK (pack_quantity IS NULL OR pack_quantity > 0),
  ADD COLUMN IF NOT EXISTS pack_quantity_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS manufacturer_id BIGINT REFERENCES pharmacy_manufacturers(id);

-- Local image bytes keep the offline installation independent of external image hosting.
CREATE TABLE IF NOT EXISTS medicine_product_images (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id) ON DELETE CASCADE,
  image_type VARCHAR(12) NOT NULL CHECK (image_type IN ('FRONT','BACK')),
  file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(80) NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  image_bytes BYTEA NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 2097152),
  sha256_hex CHAR(64) NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(medicine_id,image_type)
);

INSERT INTO medicine_units(unit_code,display_name,unit_kind,ucum_code,base_unit_code) VALUES
 ('pack','Pack','PHARMACY_PACK',NULL,'piece'),('pair','Pair','COUNT',NULL,'piece'),('set','Set','COUNT',NULL,'piece'),('unit','Unit','COUNT',NULL,'unit'),('kg','Kilogram','UCUM','kg','g')
ON CONFLICT(unit_code) DO NOTHING;

-- Stable SKU generation. Existing SKUs are not rewritten.
CREATE SEQUENCE IF NOT EXISTS pharmacy_medicine_sku_seq START WITH 1 INCREMENT BY 1;
DO $$
DECLARE next_value BIGINT;
BEGIN
  SELECT COALESCE(MAX(SUBSTRING(sku FROM 9)::BIGINT),0)+1
    INTO next_value FROM pharmacy_medicines WHERE sku ~ '^DLM-MED-[0-9]+$';
  PERFORM setval('pharmacy_medicine_sku_seq', GREATEST(next_value,1), FALSE);
END $$;
ALTER TABLE pharmacy_medicines ALTER COLUMN sku SET DEFAULT ('DLM-MED-' || LPAD(nextval('pharmacy_medicine_sku_seq')::TEXT,6,'0'));

-- Preserve a single authoritative stock quantity and the existing PR333 package/identifier/ingredient tables.
