DO $pr468_preflight$
BEGIN
  IF to_regclass('public.pharmacy_medicines') IS NULL
     OR to_regclass('public.pharmacy_staff') IS NULL
     OR to_regclass('public.medicine_catalogue_ingredients') IS NULL THEN
    RAISE EXCEPTION 'PR468 migration preflight failed: expected PR416/medicine-master tables are missing; no changes applied';
  END IF;
END
$pr468_preflight$;

-- PR468 WP1 + F-134: additive medicine family/variant masters and substitute relationships.
-- Safe for populated databases: no DROP, TRUNCATE, DELETE, destructive rewrite or stock mutation.
-- Run only through the approved migration process after backup and on a verified schema version.

CREATE TABLE IF NOT EXISTS medicine_dosage_forms (
  id BIGSERIAL PRIMARY KEY,
  form_code VARCHAR(60) NOT NULL UNIQUE,
  form_name VARCHAR(100) NOT NULL,
  normalized_name VARCHAR(100) NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS medicine_strengths (
  id BIGSERIAL PRIMARY KEY,
  strength_code VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  normalized_name VARCHAR(100) NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS medicine_families (
  id BIGSERIAL PRIMARY KEY,
  family_key VARCHAR(64) NOT NULL UNIQUE,
  brand_name VARCHAR(150),
  manufacturer VARCHAR(200),
  generic_name VARCHAR(200),
  active_ingredient_signature VARCHAR(1000),
  family_name VARCHAR(200) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS medicine_family_id BIGINT REFERENCES medicine_families(id),
  ADD COLUMN IF NOT EXISTS dosage_form_id BIGINT REFERENCES medicine_dosage_forms(id),
  ADD COLUMN IF NOT EXISTS strength_id BIGINT REFERENCES medicine_strengths(id);

CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_family
  ON pharmacy_medicines(medicine_family_id);
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_dosage_form
  ON pharmacy_medicines(dosage_form_id);
CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_strength
  ON pharmacy_medicines(strength_id);

-- Seed normalized reference masters from existing catalogue values without changing source text.
INSERT INTO medicine_dosage_forms(form_code,form_name,normalized_name)
SELECT 'FORM-' || md5(lower(regexp_replace(trim(dosage_form),'\s+',' ','g'))),
       min(trim(dosage_form)),
       lower(regexp_replace(trim(dosage_form),'\s+',' ','g'))
FROM pharmacy_medicines
WHERE NULLIF(trim(dosage_form),'') IS NOT NULL
GROUP BY lower(regexp_replace(trim(dosage_form),'\s+',' ','g'))
ON CONFLICT(normalized_name) DO NOTHING;

INSERT INTO medicine_strengths(strength_code,display_name,normalized_name)
SELECT 'STR-' || md5(lower(regexp_replace(trim(strength),'\s+',' ','g'))),
       min(trim(strength)),
       lower(regexp_replace(trim(strength),'\s+',' ','g'))
FROM pharmacy_medicines
WHERE NULLIF(trim(strength),'') IS NOT NULL
GROUP BY lower(regexp_replace(trim(strength),'\s+',' ','g'))
ON CONFLICT(normalized_name) DO NOTHING;

-- Brand + manufacturer + active composition identify a family. Strength, dosage form and pack
-- remain variant attributes. When brand is absent, product name is used to avoid unsafe grouping.
INSERT INTO medicine_families(family_key,brand_name,manufacturer,generic_name,active_ingredient_signature,family_name)
SELECT md5(lower(concat_ws('|',
         coalesce(nullif(trim(brand_name),''),trim(medicine_name)),
         coalesce(trim(manufacturer),''),
         coalesce(trim(generic_name),''),
         coalesce(trim(active_ingredient_details),'')))),
       max(nullif(trim(brand_name),'')),
       max(nullif(trim(manufacturer),'')),
       max(nullif(trim(generic_name),'')),
       max(nullif(trim(active_ingredient_details),'')),
       coalesce(max(nullif(trim(brand_name),'')),max(trim(medicine_name)))
FROM pharmacy_medicines
GROUP BY md5(lower(concat_ws('|',
         coalesce(nullif(trim(brand_name),''),trim(medicine_name)),
         coalesce(trim(manufacturer),''),
         coalesce(trim(generic_name),''),
         coalesce(trim(active_ingredient_details),''))))
ON CONFLICT(family_key) DO NOTHING;

UPDATE pharmacy_medicines m
SET medicine_family_id=f.id
FROM medicine_families f
WHERE m.medicine_family_id IS NULL
  AND f.family_key=md5(lower(concat_ws('|',
       coalesce(nullif(trim(m.brand_name),''),trim(m.medicine_name)),
       coalesce(trim(m.manufacturer),''),
       coalesce(trim(m.generic_name),''),
       coalesce(trim(m.active_ingredient_details),''))));

UPDATE pharmacy_medicines m
SET dosage_form_id=f.id
FROM medicine_dosage_forms f
WHERE m.dosage_form_id IS NULL
  AND f.normalized_name=lower(regexp_replace(trim(m.dosage_form),'\s+',' ','g'));

UPDATE pharmacy_medicines m
SET strength_id=s.id
FROM medicine_strengths s
WHERE m.strength_id IS NULL
  AND s.normalized_name=lower(regexp_replace(trim(m.strength),'\s+',' ','g'));

CREATE TABLE IF NOT EXISTS medicine_substitute_links (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  substitute_medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  substitute_type VARCHAR(32) NOT NULL CHECK (substitute_type IN ('SAME_COMPOSITION','THERAPEUTIC_ALTERNATIVE')),
  approval_status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
    CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')),
  reason VARCHAR(500),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_staff_id BIGINT REFERENCES pharmacy_staff(id),
  approved_by_staff_id BIGINT REFERENCES pharmacy_staff(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (medicine_id <> substitute_medicine_id),
  CHECK (substitute_type IN ('SAME_COMPOSITION','THERAPEUTIC_ALTERNATIVE')),
  CHECK (
    (approval_status='APPROVED' AND approved_by_staff_id IS NOT NULL AND approved_at IS NOT NULL)
    OR approval_status<>'APPROVED'
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_substitute_pair
  ON medicine_substitute_links(medicine_id,substitute_medicine_id);
CREATE INDEX IF NOT EXISTS idx_medicine_substitute_lookup
  ON medicine_substitute_links(medicine_id,active,approval_status);
CREATE INDEX IF NOT EXISTS idx_medicine_substitute_reverse
  ON medicine_substitute_links(substitute_medicine_id,active,approval_status);

-- No substitute relationship is inferred or auto-created from composition text.
-- Pharmacist confirmation is required even for same-composition suggestions.
