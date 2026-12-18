-- PR469 F-066 Category/Subcategory and F-083 independent Sale Unit.
-- Additive only: preserve all existing catalogue and inventory data.
BEGIN;
ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS category_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS subcategory_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS sale_unit VARCHAR(40);
UPDATE pharmacy_medicines
SET sale_unit = COALESCE(NULLIF(trim(base_stock_unit),''), NULLIF(trim(unit_of_measure),''), 'UNIT')
WHERE sale_unit IS NULL OR trim(sale_unit)='';
ALTER TABLE pharmacy_medicines ALTER COLUMN sale_unit SET DEFAULT 'UNIT';
ALTER TABLE pharmacy_medicines ALTER COLUMN sale_unit SET NOT NULL;
DO $ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_medicine_subcategory_requires_category' AND conrelid='pharmacy_medicines'::regclass) THEN
    ALTER TABLE pharmacy_medicines ADD CONSTRAINT ck_medicine_subcategory_requires_category
      CHECK (subcategory_name IS NULL OR (category_name IS NOT NULL AND trim(category_name) <> '')) NOT VALID;
  END IF;
END $;
ALTER TABLE pharmacy_medicines VALIDATE CONSTRAINT ck_medicine_subcategory_requires_category;
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_category_hierarchy
  ON pharmacy_medicines(lower(category_name),lower(subcategory_name));
COMMIT;
