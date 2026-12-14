-- PR371 additive migration: multiple local product images with view labels.
CREATE TABLE IF NOT EXISTS medicine_product_image_gallery (
  id BIGSERIAL PRIMARY KEY, medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL, content_type VARCHAR(80) NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  image_bytes BYTEA NOT NULL, byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 2097152),
  sha256_hex CHAR(64) NOT NULL, view_label VARCHAR(40) NOT NULL DEFAULT 'Other', is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0, uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_medicine_product_image_gallery_medicine ON medicine_product_image_gallery(medicine_id,sort_order,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_product_image_gallery_primary ON medicine_product_image_gallery(medicine_id) WHERE is_primary=TRUE;
INSERT INTO pharmacy_categories(name) VALUES
 ('OTC Medicine'),('Prescription Medicine'),('Consumable'),('Personal Care'),('Baby Care'),('Cosmetic'),('Health Supplement'),('General Retail')
ON CONFLICT(name) DO NOTHING;
INSERT INTO medicine_product_image_gallery(medicine_id,file_name,content_type,image_bytes,byte_size,sha256_hex,view_label,is_primary,sort_order)
SELECT old.medicine_id,old.file_name,old.content_type,old.image_bytes,old.byte_size,old.sha256_hex,
       CASE old.image_type WHEN 'FRONT' THEN 'Front' ELSE 'Back' END,
       CASE WHEN old.image_type='FRONT' AND NOT EXISTS (SELECT 1 FROM medicine_product_image_gallery p WHERE p.medicine_id=old.medicine_id AND p.is_primary=TRUE) THEN TRUE ELSE FALSE END,
       CASE old.image_type WHEN 'FRONT' THEN 0 ELSE 1 END
FROM medicine_product_images old
WHERE NOT EXISTS (SELECT 1 FROM medicine_product_image_gallery g WHERE g.medicine_id=old.medicine_id AND g.file_name=old.file_name AND g.view_label=CASE old.image_type WHEN 'FRONT' THEN 'Front' ELSE 'Back' END);
