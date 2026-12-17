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

DO $$
DECLARE dolo_family_count INTEGER; crocin_family BIGINT; dolo_family BIGINT;
BEGIN
  SELECT count(DISTINCT medicine_family_id) INTO dolo_family_count
  FROM pharmacy_medicines WHERE sku IN ('PR468-DOLO-650','PR468-DOLO-500');
  IF dolo_family_count <> 1 THEN
    RAISE EXCEPTION 'Expected Dolo 500 and Dolo 650 to share one family; got %',dolo_family_count;
  END IF;
  SELECT medicine_family_id INTO dolo_family FROM pharmacy_medicines WHERE sku='PR468-DOLO-650';
  SELECT medicine_family_id INTO crocin_family FROM pharmacy_medicines WHERE sku='PR468-CROCIN-650';
  IF crocin_family IS NULL OR crocin_family=dolo_family THEN
    RAISE EXCEPTION 'Crocin must remain a separate brand family from Dolo';
  END IF;
  IF EXISTS (SELECT 1 FROM pharmacy_medicines WHERE sku LIKE 'PR468-%' AND (dosage_form_id IS NULL OR strength_id IS NULL)) THEN
    RAISE EXCEPTION 'Expected normalized dosage-form and strength references for all synthetic variants';
  END IF;
END $$;

INSERT INTO medicine_substitute_links(medicine_id,substitute_medicine_id,substitute_type,approval_status,reason)
SELECT a.id,b.id,'SAME_COMPOSITION','PENDING','Synthetic migration regression'
FROM pharmacy_medicines a,pharmacy_medicines b
WHERE a.sku='PR468-DOLO-650' AND b.sku='PR468-CROCIN-650'
ON CONFLICT(medicine_id,substitute_medicine_id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM medicine_substitute_links l
    JOIN pharmacy_medicines a ON a.id=l.medicine_id
    JOIN pharmacy_medicines b ON b.id=l.substitute_medicine_id
    WHERE a.sku='PR468-DOLO-650' AND b.sku='PR468-CROCIN-650'
      AND l.substitute_type='SAME_COMPOSITION' AND l.approval_status='PENDING'
  ) THEN
    RAISE EXCEPTION 'Expected pending same-composition substitute mapping';
  END IF;
END $$;
