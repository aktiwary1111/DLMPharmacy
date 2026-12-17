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
