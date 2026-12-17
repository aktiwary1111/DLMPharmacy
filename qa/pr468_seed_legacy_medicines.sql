-- Run only against a disposable PostgreSQL database after the pre-PR468 schema.
-- The workflow applies the PR468 migration twice, then runs this script.
INSERT INTO medicine_catalogue(identity_key,product_name)
VALUES ('pr468-dolo-650','Dolo 650'),('pr468-dolo-500','Dolo 500'),('pr468-crocin-650','Crocin 650')
ON CONFLICT(identity_key) DO NOTHING;

INSERT INTO pharmacy_medicines(sku,medicine_name,brand_name,manufacturer,generic_name,dosage_form,strength,pack_size,active_ingredient_details,route_of_administration,catalogue_id)
SELECT v.sku,v.name,v.brand,'Micro Labs','Paracetamol','Tablet',v.strength,'Strip of 10','Paracetamol', 'Oral',c.id
FROM (VALUES
 ('PR468-DOLO-650','Dolo 650','Dolo','650 mg','pr468-dolo-650'),
 ('PR468-DOLO-500','Dolo 500','Dolo','500 mg','pr468-dolo-500'),
 ('PR468-CROCIN-650','Crocin 650','Crocin','650 mg','pr468-crocin-650')
) v(sku,name,brand,strength,identity_key)
JOIN medicine_catalogue c ON c.identity_key=v.identity_key
ON CONFLICT(sku) DO NOTHING;

INSERT INTO medicine_catalogue_ingredients(catalogue_id,ingredient_name,strength_value,strength_unit_code,ingredient_role,sort_order)
SELECT c.id,'Paracetamol',
       CASE c.identity_key WHEN 'pr468-dolo-650' THEN 650 WHEN 'pr468-dolo-500' THEN 500 ELSE 650 END,
       'mg','ACTIVE',0
FROM medicine_catalogue c
WHERE c.identity_key IN ('pr468-dolo-650','pr468-dolo-500','pr468-crocin-650')
AND NOT EXISTS (SELECT 1 FROM medicine_catalogue_ingredients i WHERE i.catalogue_id=c.id AND i.ingredient_role='ACTIVE');

