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
-- Employee ID and mobile sign-in run before a business is known. Show only employees who have a login
-- account, and only inside the sign-in lookup, which is the one place that sets dlm.login_lookup.
DROP POLICY IF EXISTS pr472_login_lookup ON pharmacy_staff;
CREATE POLICY pr472_login_lookup ON pharmacy_staff FOR SELECT
 USING (login_user_id IS NOT NULL AND current_setting('dlm.login_lookup',true)='true');
INSERT INTO dlm_schema_migrations(version,status) VALUES ('PR472_GRN_LINK_LIVE_ISOLATION_FIX','APPLIED') ON CONFLICT(version) DO NOTHING;
COMMIT;
