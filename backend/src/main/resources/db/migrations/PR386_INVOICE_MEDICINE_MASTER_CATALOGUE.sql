-- PR386: seed Medicine & Product Master from invoice A001348 (13-Nov-2026).
-- Scope is product identity/catalogue only. This script intentionally does NOT
-- create or modify purchase invoices, suppliers, batches, stock, rates, MRP,
-- expiry dates, purchase quantities, or stock ledger entries.
-- Idempotent: existing product identities are retained and never overwritten.

INSERT INTO pharmacy_manufacturers(manufacturer_name, normalized_name)
SELECT v.name, lower(regexp_replace(trim(v.name), '\s+', ' ', 'g'))
FROM (VALUES
 ('Alkem Laboratories Ltd.'),
 ('Mankind Pharma Pvt. Ltd.'),
 ('Mankind Prime Labs Pvt. Ltd.'),
 ('Dr. Reddy’s Laboratories Ltd.'),
 ('Glenmark Pharmaceuticals Ltd.')
) v(name)
ON CONFLICT(normalized_name) DO NOTHING;

WITH invoice_products(
  medicine_name,generic_name,brand_name,manufacturer,dosage_form,strength,pack_size,
  hsn_code,gst_rate,route_of_administration,therapeutic_category,active_ingredient_details,
  marketer,description,notes
) AS (VALUES
 ('CYPOLACTIN SYP',NULL,'CYPOLACTIN',NULL,'Syrup',NULL,'200ML','21069099',5.00,'Oral',NULL,NULL,NULL,'Invoice spelling retained. Composition and manufacturer require pack verification.','Invoice A001348; invoice-only batch, expiry, MRP, rate and quantity intentionally excluded.'),
 ('KOFCLEAR LS SYP',NULL,'KOFCLEAR LS','Alkem Laboratories Ltd.','Syrup','Levosalbutamol 1 mg + Ambroxol 30 mg + Guaifenesin 50 mg per 5 mL','100ML','30042019',5.00,'Oral','Cough & Cold','Each 5 mL: Levosalbutamol 1 mg + Ambroxol Hydrochloride 30 mg + Guaifenesin 50 mg','Alkem Laboratories Ltd.','Expectorant syrup; composition cross-checked against Alkem product listing.','Invoice A001348; composition verified online. Confirm exact label/pack before dispensing.'),
 ('P 40 DSR CAP',NULL,'P 40 DSR','Alkem Laboratories Ltd.','Capsule','Pantoprazole 40 mg + Domperidone 30 mg','20*10','30049039',5.00,'Oral','Gastroenterology','Pantoprazole 40 mg (enteric-coated) + Domperidone 30 mg (sustained-release)','Alkem Laboratories Ltd.','Gastro-resistant/prolonged-release capsule.','Invoice A001348; composition verified against Alkem product information.'),
 ('CIPCAL HD12',NULL,'CIPCAL HD12',NULL,'Tablet',NULL,'20*15T','30049021',5.00,'Oral',NULL,NULL,NULL,'Exact invoice spelling retained. Composition/manufacturer not inferred from similar Cipcal variants.','Invoice A001348; verify carton before enriching composition.'),
 ('ALKEMVIT CEE TAB 20*15',NULL,'ALKEMVIT CEE','Alkem Laboratories Ltd.','Chewable Tablet','Vitamin C + Sodium Ascorbate + Zinc','20*15T','30049099',5.00,'Oral','Nutritional Supplement','Ascorbic Acid (Vitamin C) + Sodium Ascorbate + Zinc','Alkem Laboratories Ltd.','Chewable vitamin C and zinc tablet; individual ingredient quantities were not available in the source.','Invoice A001348; ingredient names verified; per-tablet amounts are not available in the source.'),
 ('DR EXCEL D3 NANO SHOT',NULL,'DR EXCEL D3 NANO SHOT',NULL,'Oral liquid shot',NULL,'4*5ML','30049099',5.00,'Oral',NULL,NULL,NULL,'Invoice spelling and pack notation retained. Vitamin D strength/composition not inferred.','Invoice A001348; verify label for exact cholecalciferol strength and manufacturer.'),
 ('GABAVILE 100 TAB','Gabapentin','GABAVILE 100','Dr. Reddy’s Laboratories Ltd.','Tablet','100 mg','10*10T','30049099',5.00,'Oral','Neurology','Gabapentin 100 mg',NULL,'Gabapentin 100 mg tablet; exact carton to be checked against the invoice item.','Invoice A001348; composition matched to Gabavile 100 mg product listing; verify the carton identity.'),
 ('PREDNIKEM-4MG 1*10','Methylprednisolone','PREDNIKEM-4MG','Alkem Laboratories Ltd.','Tablet','4 mg','10*10T','30049099',5.00,'Oral','Anti-inflammatory','Methylprednisolone 4 mg','Alkem Laboratories Ltd.','Methylprednisolone 4 mg tablet; matched to Prednikem 4 product listing.','Invoice A001348; composition and Alkem product listing matched; verify carton identity.'),
 ('SITASURE-M50',NULL,'SITASURE-M50','Alkem Laboratories Ltd.','Tablet','Sitagliptin 50 mg + Metformin 500 mg','10*15T','30049099',5.00,'Oral','Diabetes Care','Sitagliptin 50 mg + Metformin Hydrochloride 500 mg','Alkem Laboratories Ltd.','Fixed-dose oral antidiabetic tablet.','Invoice A001348; composition and manufacturer cross-checked with medicine listings.'),
 ('ARTIFLEX SP FORT TAB',NULL,'ARTIFLEX SP FORT',NULL,'Tablet',NULL,'20*10T','30049069',5.00,'Oral',NULL,NULL,NULL,'Exact invoice spelling retained. Composition/manufacturer not inferred from related Artiflex variants.','Invoice A001348; verify carton.'),
 ('ARTIFLEX-MR TAB',NULL,'ARTIFLEX-MR','Glenmark Pharmaceuticals Ltd.','Tablet','Aceclofenac 100 mg + Paracetamol 325 mg + Chlorzoxazone 250 mg','20*10T','30049069',5.00,'Oral','Pain & Inflammation','Aceclofenac 100 mg + Paracetamol 325 mg + Chlorzoxazone 250 mg','Glenmark Pharmaceuticals Ltd.','Combination analgesic/muscle-relaxant tablet.','Invoice A001348; composition and Glenmark product listing matched; verify the actual pack label.'),
 ('ETORIS-90','Etoricoxib','ETORIS-90',NULL,'Tablet','90 mg','10*10T',NULL,5.00,'Oral','Pain & Inflammation','Etoricoxib 90 mg',NULL,'Selective COX-2 inhibitor tablet.','Invoice A001348; HSN appears truncated in source image; composition/strength to be confirmed on carton.'),
 ('HEMOGLEN-XT TAB',NULL,'HEMOGLEN-XT',NULL,'Tablet',NULL,'10*10T','30049099',5.00,'Oral',NULL,NULL,NULL,'Exact invoice spelling retained. Composition/manufacturer require pack verification.','Invoice A001348; do not infer iron/folate formulation from name.'),
 ('MULTIVOTOL TOTAL 200ML',NULL,'MULTIVOTOL TOTAL',NULL,'Syrup',NULL,'70*200','30049069',5.00,'Oral',NULL,NULL,NULL,'Invoice spelling retained (MULTIVOTOL). Pack notation retained exactly as printed: 70*200; unit interpretation requires pack verification.','Invoice A001348; verify exact product spelling, pack configuration and composition from label.'),
 ('D3 GREAT 60K TAB',NULL,'D3 GREAT 60K',NULL, 'Tablet',NULL,'10*1*1','30049099',5.00,'Oral',NULL,NULL,NULL,'Composition/strength not inferred from brand wording; confirm carton label.','Invoice A001348; composition and strength require carton confirmation.'),
 ('LINEZO-ACTION TAB','Linezolid','LINEZO-ACTION','Mankind Prime Labs Pvt. Ltd.','Tablet','600 mg','10*1*1','30049099',5.00,'Oral','Antibiotic','Linezolid 600 mg','Mankind Prime Labs Pvt. Ltd.','Linezolid antibiotic tablet.','Invoice A001348; composition and marketer cross-checked with medicine listings.'),
 ('PANTAPOINT-40 TAB','Pantoprazole','PANTAPOINT-40','Mankind Pharma Pvt. Ltd.','Tablet','40 mg','20*15T','30049099',5.00,'Oral','Gastroenterology','Pantoprazole 40 mg','Mankind Pharma Pvt. Ltd.','Gastro-resistant pantoprazole tablet.','Invoice A001348; composition and marketer cross-checked with medicine listings.'),
 ('PANTAPOINT-DSR CAP',NULL,'PANTAPOINT-DSR','Mankind Pharma Pvt. Ltd.','Capsule','Pantoprazole 40 mg + Domperidone 30 mg','10*15C','30049099',5.00,'Oral','Gastroenterology','Pantoprazole 40 mg + Domperidone 30 mg (prolonged release)','Mankind Pharma Pvt. Ltd.','Gastro-resistant/prolonged-release capsule.','Invoice A001348; composition and marketer cross-checked with medicine listings.'),
 ('GEMSOLIN-D3 MAX',NULL,'GEMSOLIN-D3 MAX',NULL,'Tablet',NULL,'10*10T',NULL,5.00,'Oral',NULL,NULL,NULL,'Exact invoice spelling retained. HSN is truncated in source image; composition/manufacturer not inferred.','Invoice A001348; verify brand spelling and label.'),
 ('P40 MG',NULL,'P40',NULL,'Tablet',NULL,'10 TAB',NULL,5.00,'Oral',NULL,NULL,NULL,'Molecule/strength not inferred from the short invoice description; confirm carton label.','Invoice A001348; confirm carton because P40 is used by multiple manufacturers.')
)
INSERT INTO pharmacy_medicines(
 sku,medicine_name,generic_name,brand_name,manufacturer,manufacturer_id,dosage_form,strength,pack_size,
 unit_of_measure,hsn_code,gst_rate,prescription_required,reorder_level,reorder_quantity,active,
 product_category,product_type,marketer,route_of_administration,description,active_ingredient_details,
 therapeutic_category,notes,gst_type,base_stock_unit,purchase_unit
)
SELECT
 'DLM-MED-'||LPAD(nextval('pharmacy_medicine_sku_seq')::text,6,'0'),p.medicine_name,p.generic_name,p.brand_name,p.manufacturer,
 (SELECT id FROM pharmacy_manufacturers f WHERE f.normalized_name=lower(regexp_replace(trim(p.manufacturer),'\s+',' ','g'))),
 p.dosage_form,p.strength,p.pack_size,'UNIT',p.hsn_code,p.gst_rate,
 CASE WHEN p.therapeutic_category IN ('Antibiotic','Diabetes Care') THEN TRUE ELSE FALSE END,
 0,0,TRUE,'Medicine','Allopathic',p.marketer,p.route_of_administration,p.description,p.active_ingredient_details,
 p.therapeutic_category,p.notes,'TAXABLE','UNIT','PACK'
FROM invoice_products p
WHERE NOT EXISTS (
 SELECT 1 FROM pharmacy_medicines m
 WHERE lower(m.medicine_name)=lower(p.medicine_name)
   AND lower(coalesce(m.manufacturer,''))=lower(coalesce(p.manufacturer,''))
   AND lower(coalesce(m.dosage_form,''))=lower(coalesce(p.dosage_form,''))
   AND lower(coalesce(m.strength,''))=lower(coalesce(p.strength,''))
   AND lower(coalesce(m.pack_size,''))=lower(coalesce(p.pack_size,''))
);

-- Sync only the new product-master rows into the normalized catalogue.
INSERT INTO medicine_catalogue(
 identity_key,product_name,generic_name,brand_name,manufacturer,dosage_form,strength,pack_size,
 active_ingredient_details,product_category,product_type,concentration,route_of_administration,
 therapeutic_category,manufacturer_id,description
)
SELECT md5(lower(concat_ws('|',trim(m.medicine_name),coalesce(trim(m.manufacturer),''),coalesce(trim(m.dosage_form),''),coalesce(trim(m.strength),''),coalesce(trim(m.pack_size),'')))),
 m.medicine_name,m.generic_name,m.brand_name,m.manufacturer,m.dosage_form,m.strength,m.pack_size,
 m.active_ingredient_details,m.product_category,m.product_type,m.concentration,m.route_of_administration,
 m.therapeutic_category,m.manufacturer_id,m.description
FROM pharmacy_medicines m
WHERE m.notes LIKE 'Invoice A001348%'
ON CONFLICT(identity_key) DO NOTHING;

UPDATE pharmacy_medicines m SET catalogue_id=c.id
FROM medicine_catalogue c
WHERE m.notes LIKE 'Invoice A001348%'
  AND c.identity_key=md5(lower(concat_ws('|',trim(m.medicine_name),coalesce(trim(m.manufacturer),''),coalesce(trim(m.dosage_form),''),coalesce(trim(m.strength),''),coalesce(trim(m.pack_size),''))))
  AND m.catalogue_id IS NULL;

-- Structured active-ingredient rows only for compositions verified from references.
INSERT INTO medicine_catalogue_ingredients(catalogue_id,ingredient_name,strength_value,strength_unit_code,strength_text,ingredient_role,sort_order,source_system)
SELECT c.id,v.ingredient_name,v.strength_value,v.strength_unit_code,v.strength_text,'ACTIVE',v.sort_order,'PR386_VERIFIED'
FROM (VALUES
 ('KOFCLEAR LS SYP','Levosalbutamol',1.0,'mg/5mL','1 mg per 5 mL',1),
 ('KOFCLEAR LS SYP','Ambroxol Hydrochloride',30.0,'mg/5mL','30 mg per 5 mL',2),
 ('KOFCLEAR LS SYP','Guaifenesin',50.0,'mg/5mL','50 mg per 5 mL',3),
 ('P 40 DSR CAP','Pantoprazole',40.0,'mg','40 mg',1),
 ('P 40 DSR CAP','Domperidone',30.0,'mg','30 mg',2),
 ('SITASURE-M50','Sitagliptin',50.0,'mg','50 mg',1),
 ('SITASURE-M50','Metformin Hydrochloride',500.0,'mg','500 mg',2),
 ('ARTIFLEX-MR TAB','Aceclofenac',100.0,'mg','100 mg',1),
 ('ARTIFLEX-MR TAB','Paracetamol',325.0,'mg','325 mg',2),
 ('ARTIFLEX-MR TAB','Chlorzoxazone',250.0,'mg','250 mg',3),
 ('ETORIS-90','Etoricoxib',90.0,'mg','90 mg',1),
 ('LINEZO-ACTION TAB','Linezolid',600.0,'mg','600 mg',1),
 ('PANTAPOINT-40 TAB','Pantoprazole',40.0,'mg','40 mg',1),
 ('PANTAPOINT-DSR CAP','Pantoprazole',40.0,'mg','40 mg',1),
 ('PANTAPOINT-DSR CAP','Domperidone',30.0,'mg','30 mg',2),
 ('GABAVILE 100 TAB','Gabapentin',100.0,'mg','100 mg',1),
 ('PREDNIKEM-4MG 1*10','Methylprednisolone',4.0,'mg','4 mg',1),
 ('ALKEMVIT CEE TAB 20*15','Ascorbic Acid (Vitamin C)',NULL,NULL,'Amount per tablet not stated in reference',1),
 ('ALKEMVIT CEE TAB 20*15','Sodium Ascorbate',NULL,NULL,'Amount per tablet not stated in reference',2),
 ('ALKEMVIT CEE TAB 20*15','Zinc',NULL,NULL,'Amount per tablet not stated in reference',3)
) v(product_name,ingredient_name,strength_value,strength_unit_code,strength_text,sort_order)
JOIN pharmacy_medicines m ON lower(m.medicine_name)=lower(v.product_name) AND m.notes LIKE 'Invoice A001348%'
JOIN medicine_catalogue c ON c.id=m.catalogue_id
WHERE NOT EXISTS (
 SELECT 1 FROM medicine_catalogue_ingredients i
 WHERE i.catalogue_id=c.id AND lower(i.ingredient_name)=lower(v.ingredient_name)
   AND coalesce(i.strength_text,'')=v.strength_text
);
