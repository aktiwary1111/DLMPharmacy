-- P1 (F-223, F-229): the two invoice-to-GRN tables checked app.business_id / app.branch_id,
-- which the application never sets, so a live install could not link a GRN or post an invoice.
-- Use the same settings as every other branch-owned table.
BEGIN;
DO $$
DECLARE t TEXT;
 scope CONSTANT TEXT:='business_id=NULLIF(current_setting(''dlm.active_business_id'',true),'''')::bigint AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',true),'''')::bigint';
BEGIN
 FOREACH t IN ARRAY ARRAY['pharmacy_purchase_invoice_grns','pharmacy_purchase_invoice_grn_allocations'] LOOP
  EXECUTE format('DROP POLICY IF EXISTS pr472_business_branch_isolation ON %I',t);
  EXECUTE format('CREATE POLICY pr472_business_branch_isolation ON %I USING (%s) WITH CHECK (%s)',t,scope,scope);
 END LOOP;
 IF EXISTS(SELECT 1 FROM pg_policies WHERE schemaname=current_schema() AND (COALESCE(qual,'')||COALESCE(with_check,'')) LIKE '%app.business_id%') THEN
  RAISE EXCEPTION 'A branch isolation rule still uses a setting that the application does not send';
 END IF;
END $$;
-- Employee ID and mobile sign-in run before a business is known, when pharmacy_staff is hidden.
-- This index holds only what sign-in needs. The mobile number is stored as a hash, never as a number.
CREATE TABLE IF NOT EXISTS pharmacy_staff_login_index(
 login_user_id UUID PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
 employee_id VARCHAR(80),
 mobile_hash VARCHAR(64));
CREATE INDEX IF NOT EXISTS ix_staff_login_index_employee ON pharmacy_staff_login_index(LOWER(employee_id));
CREATE INDEX IF NOT EXISTS ix_staff_login_index_mobile ON pharmacy_staff_login_index(mobile_hash);
CREATE OR REPLACE FUNCTION pr472_mobile_hash(mobile TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE WHEN LENGTH(REGEXP_REPLACE(COALESCE(mobile,''),'[^0-9]','','g'))>=8 THEN ENCODE(SHA256(CONVERT_TO(REGEXP_REPLACE(mobile,'[^0-9]','','g'),'UTF8')),'hex') END $$;
CREATE OR REPLACE FUNCTION pr472_staff_login_index() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP<>'INSERT' AND OLD.login_user_id IS NOT NULL AND (TG_OP='DELETE' OR NEW.login_user_id IS DISTINCT FROM OLD.login_user_id) THEN
  DELETE FROM pharmacy_staff_login_index WHERE login_user_id=OLD.login_user_id;
 END IF;
 IF TG_OP<>'DELETE' AND NEW.login_user_id IS NOT NULL THEN
  INSERT INTO pharmacy_staff_login_index(login_user_id,employee_id,mobile_hash) VALUES(NEW.login_user_id,NEW.employee_id,pr472_mobile_hash(NEW.mobile))
  ON CONFLICT(login_user_id) DO UPDATE SET employee_id=EXCLUDED.employee_id,mobile_hash=EXCLUDED.mobile_hash;
 END IF;
 RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trg_pr472_staff_login_index ON pharmacy_staff;
CREATE TRIGGER trg_pr472_staff_login_index AFTER INSERT OR DELETE OR UPDATE OF login_user_id,employee_id,mobile ON pharmacy_staff FOR EACH ROW EXECUTE FUNCTION pr472_staff_login_index();
ALTER TABLE pharmacy_staff NO FORCE ROW LEVEL SECURITY;
INSERT INTO pharmacy_staff_login_index(login_user_id,employee_id,mobile_hash) SELECT login_user_id,employee_id,pr472_mobile_hash(mobile) FROM pharmacy_staff WHERE login_user_id IS NOT NULL
ON CONFLICT(login_user_id) DO UPDATE SET employee_id=EXCLUDED.employee_id,mobile_hash=EXCLUDED.mobile_hash;
ALTER TABLE pharmacy_staff FORCE ROW LEVEL SECURITY;
INSERT INTO dlm_schema_migrations(version,status) VALUES ('PR472_GRN_LINK_LIVE_ISOLATION_FIX','APPLIED') ON CONFLICT(version) DO NOTHING;
COMMIT;
