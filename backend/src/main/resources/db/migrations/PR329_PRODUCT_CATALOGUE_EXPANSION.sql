-- PR329: extensible pharmacy product catalogue for medicines, devices, consumables and retail.
-- Safe to run repeatedly on existing installations.
ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS product_category VARCHAR(60) NOT NULL DEFAULT 'Medicine',
  ADD COLUMN IF NOT EXISTS product_type VARCHAR(60) NOT NULL DEFAULT 'Allopathic',
  ADD COLUMN IF NOT EXISTS marketer VARCHAR(200),
  ADD COLUMN IF NOT EXISTS route_of_administration VARCHAR(80),
  ADD COLUMN IF NOT EXISTS concentration VARCHAR(100),
  ADD COLUMN IF NOT EXISTS purchase_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS base_stock_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS units_per_purchase_pack NUMERIC(14,3) NOT NULL DEFAULT 1 CHECK (units_per_purchase_pack > 0),
  ADD COLUMN IF NOT EXISTS can_sell_loose BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS product_image_url VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS description VARCHAR(2000),
  ADD COLUMN IF NOT EXISTS gst_type VARCHAR(30) NOT NULL DEFAULT 'TAXABLE',
  ADD COLUMN IF NOT EXISTS drug_schedule VARCHAR(80),
  ADD COLUMN IF NOT EXISTS controlled_medicine BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS drug_license_details VARCHAR(300),
  ADD COLUMN IF NOT EXISTS storage_condition VARCHAR(120),
  ADD COLUMN IF NOT EXISTS cold_chain_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS maximum_stock_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (maximum_stock_level >= 0),
  ADD COLUMN IF NOT EXISTS dosage_form_details VARCHAR(120),
  ADD COLUMN IF NOT EXISTS material VARCHAR(120),
  ADD COLUMN IF NOT EXISTS product_size VARCHAR(80),
  ADD COLUMN IF NOT EXISTS capacity VARCHAR(80),
  ADD COLUMN IF NOT EXISTS volume VARCHAR(80),
  ADD COLUMN IF NOT EXISTS sterile BOOLEAN,
  ADD COLUMN IF NOT EXISTS warranty VARCHAR(100),
  ADD COLUMN IF NOT EXISTS active_ingredient_details VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS route_notes VARCHAR(300);
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_product_category ON pharmacy_medicines(product_category);
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_active_name ON pharmacy_medicines(active, LOWER(medicine_name));
INSERT INTO pharmacy_categories(name, description) VALUES
 ('Tablets','Oral solid medicines'),('Capsules','Capsule medicines'),('Syrups','Syrups and oral liquids'),
 ('Injections','Injectable medicines'),('Ointments','Ointments and creams'),('Drops','Eye, ear and nasal drops'),
 ('Medical Devices','Medical devices and instruments'),('Surgical Supplies','Surgical products'),
 ('Consumables','Disposable medical consumables'),('Dressing Materials','Dressings, gauze and bandages'),
 ('Personal Care','Personal care products'),('Baby Care','Baby care products'),
 ('Cosmetics','Cosmetics'),('Health Supplements','Nutrition and health supplements'),
 ('General Retail','Other general retail products'),('Other','Other products')
ON CONFLICT (name) DO NOTHING;
