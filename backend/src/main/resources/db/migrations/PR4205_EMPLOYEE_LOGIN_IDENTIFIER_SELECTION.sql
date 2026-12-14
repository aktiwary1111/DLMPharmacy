-- PR420.5: explicit employee login identifiers; additive and non-destructive.
-- Existing linked employee accounts retain both previously accepted login forms.
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS login_identifiers TEXT[] NOT NULL DEFAULT ARRAY['EMPLOYEE_ID']::TEXT[];

UPDATE app_users u
SET login_identifiers = ARRAY['EMPLOYEE_ID','MOBILE']::TEXT[],
    updated_at = CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM pharmacy_staff e WHERE e.login_user_id = u.id)
  AND (u.login_identifiers IS NULL OR cardinality(u.login_identifiers) = 0 OR u.login_identifiers = ARRAY['EMPLOYEE_ID']::TEXT[]);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'app_users_login_identifiers_valid') THEN
    ALTER TABLE app_users ADD CONSTRAINT app_users_login_identifiers_valid
      CHECK (login_identifiers <@ ARRAY['EMPLOYEE_ID','MOBILE']::TEXT[] AND cardinality(login_identifiers) > 0);
  END IF;
END $$;
