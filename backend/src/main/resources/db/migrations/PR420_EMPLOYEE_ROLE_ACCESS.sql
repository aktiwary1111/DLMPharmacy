-- PR420: employee identifiers are not chosen per-account at registration.
-- Every linked employee account accepts both generated Employee ID and
-- registered mobile at sign-in. Keep this additive and data-preserving.
BEGIN;
ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS login_identifiers TEXT[] NOT NULL
  DEFAULT ARRAY['EMPLOYEE_ID','MOBILE']::TEXT[];
UPDATE app_users
   SET login_identifiers = ARRAY['EMPLOYEE_ID','MOBILE']::TEXT[]
 WHERE id IN (SELECT login_user_id FROM pharmacy_staff WHERE login_user_id IS NOT NULL);

-- Employee authorization lives in user_roles. Legacy operational flags must
-- not reject an employee assigned only ADMIN, ACCOUNTANT, INVENTORY_MANAGER,
-- STORE_MANAGER, or OWNER permissions.
ALTER TABLE pharmacy_staff DROP CONSTRAINT IF EXISTS pharmacy_staff_role_check;
ALTER TABLE pharmacy_staff DROP CONSTRAINT IF EXISTS pharmacy_staff_check;
COMMIT;
