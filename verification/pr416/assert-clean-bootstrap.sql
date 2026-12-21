\set ON_ERROR_STOP on
DO $$
DECLARE
  table_count INTEGER;
  bad_count INTEGER;
  fk_count INTEGER;
  trigger_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_schema='public' AND table_type='BASE TABLE';
  IF table_count < 60 THEN
    RAISE EXCEPTION 'Expected at least 60 public tables; found %', table_count;
  END IF;

  SELECT COUNT(*) INTO bad_count
  FROM information_schema.tables
  WHERE table_schema='public' AND table_name IN
    ('patients','journeys','bookings','queue_entries','clinical_care','vital_readings','clinic_settings');
  IF bad_count <> 0 THEN
    RAISE EXCEPTION 'Clinic-only tables unexpectedly exist: %', bad_count;
  END IF;

  SELECT COUNT(*) INTO fk_count
  FROM information_schema.table_constraints
  WHERE constraint_schema='public' AND constraint_type='FOREIGN KEY';
  IF fk_count < 40 THEN
    RAISE EXCEPTION 'Expected at least 40 foreign keys; found %', fk_count;
  END IF;

  SELECT COUNT(*) INTO trigger_count
  FROM pg_trigger t
  JOIN pg_class c ON c.oid=t.tgrelid
  JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND NOT t.tgisinternal AND t.tgname IN
    ('trg_pharmacy_stock_ledger_immutable','trg_pharmacy_journal_line_immutable','trg_pharmacy_journal_entry_immutable');
  IF trigger_count <> 3 THEN
    RAISE EXCEPTION 'Expected all 3 immutable-ledger triggers; found %', trigger_count;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM platform_setup_state WHERE singleton_id=1 AND setup_status='NOT_CONFIGURED') THEN
    RAISE EXCEPTION 'First-run setup state is missing or not NOT_CONFIGURED';
  END IF;
  IF EXISTS (SELECT 1 FROM app_users) THEN
    RAISE EXCEPTION 'Clean bootstrap must not seed application users';
  END IF;
  IF EXISTS (SELECT 1 FROM businesses) THEN
    RAISE EXCEPTION 'Clean bootstrap must not seed demo business rows';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pharmacy_customer_categories WHERE category_code='RETAIL') THEN
    RAISE EXCEPTION 'Required RETAIL customer category seed is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM security_pages WHERE page_code='ACCOUNTING') THEN
    RAISE EXCEPTION 'Required Pharmacy Accounting security page seed is missing';
  END IF;
END $$;

SELECT 'PASS: clean bootstrap assertions completed' AS verification_result;
SELECT 'tables=' || COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';
SELECT 'foreign_keys=' || COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema='public' AND constraint_type='FOREIGN KEY';
SELECT 'triggers=' || COUNT(*) FROM information_schema.triggers WHERE trigger_schema='public';


DO $$
DECLARE
  missing INTEGER;
  bad_rls INTEGER;
  fk_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO missing
  FROM (VALUES
    ('pharmacy_customers'),('pharmacy_doctors'),('pharmacy_suppliers'),
    ('pharmacy_staff'),('pharmacy_medicines'),('pharmacy_manufacturers'),
    ('pharmacy_sales'),('pharmacy_purchase_invoices'),('pharmacy_purchase_lines'),
    ('pharmacy_stock_batches')
  ) required(table_name)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_schema='public' AND c.table_name=required.table_name
      AND c.column_name='business_id'
  );
  IF missing<>0 THEN RAISE EXCEPTION 'PR471 business ownership columns missing on % tables',missing; END IF;

  SELECT COUNT(*) INTO bad_rls
  FROM (VALUES
    ('pharmacy_customers'),('pharmacy_doctors'),('pharmacy_suppliers'),
    ('pharmacy_staff'),('pharmacy_medicines'),('pharmacy_manufacturers'),
    ('pharmacy_sales'),('pharmacy_purchase_invoices'),('pharmacy_stock_batches')
  ) required(table_name)
  JOIN pg_class c ON c.relname=required.table_name
  WHERE c.relnamespace='public'::regnamespace
    AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity);
  IF bad_rls<>0 THEN RAISE EXCEPTION 'PR471 RLS is not enabled and forced on % required tables',bad_rls; END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='pharmacy_customers' AND policyname='pr471_business_select') THEN
    RAISE EXCEPTION 'Business-wide customer read policy is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='pharmacy_sales' AND policyname='pr471_branch_select') THEN
    RAISE EXCEPTION 'Branch-owned sales read policy is missing';
  END IF;

  SELECT COUNT(*) INTO fk_count FROM pg_constraint
  WHERE connamespace='public'::regnamespace AND conname LIKE 'fk_pr471_%_business';
  IF fk_count<8 THEN RAISE EXCEPTION 'Expected PR471 business ownership foreign keys; found %',fk_count; END IF;
END $$;

SELECT 'PASS: PR471 business-wide masters and branch-owned operational schema assertions completed' AS verification_result;


DO $pr471_complete_foundation$
DECLARE missing INTEGER;
BEGIN
  SELECT COUNT(*) INTO missing FROM (VALUES
    ('pharmacy_categories','business_id'),('pharmacy_customer_categories','business_id'),
    ('pharmacy_accounts','business_id'),('pharmacy_profile','business_id'),
    ('pharmacy_customer_credit_accounts','business_id'),('pharmacy_customer_credit_ledger','branch_id'),
    ('pharmacy_online_orders','branch_id'),('pharmacy_online_order_lines','business_id')
  ) required(table_name,column_name)
  WHERE NOT EXISTS(SELECT 1 FROM information_schema.columns c WHERE c.table_schema='public' AND c.table_name=required.table_name AND c.column_name=required.column_name);
  IF missing<>0 THEN RAISE EXCEPTION 'PR471 supporting ownership columns missing: %',missing; END IF;
  SELECT COUNT(*) INTO missing FROM (VALUES
    ('pharmacy_customer_credit_accounts'),('pharmacy_customer_credit_ledger'),
    ('pharmacy_online_orders'),('pharmacy_online_order_lines'),
    ('pharmacy_categories'),('pharmacy_customer_categories'),
    ('pharmacy_accounts'),('pharmacy_profile')
  ) required(table_name)
  JOIN pg_class c ON c.relname=required.table_name AND c.relnamespace='public'::regnamespace
  WHERE NOT c.relrowsecurity OR NOT c.relforcerowsecurity;
  IF missing<>0 THEN RAISE EXCEPTION 'PR471 supporting RLS is missing or not forced on % tables',missing; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='fk_pr471_online_order_branch_business') THEN
    RAISE EXCEPTION 'Online order branch/business ownership constraint is missing';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conname='fk_pr471_credit_ledger_branch_business') THEN
    RAISE EXCEPTION 'Customer credit ledger branch/business ownership constraint is missing';
  END IF;
END $pr471_complete_foundation$;

SELECT 'PASS: PR471 supporting masters, customer credit ledger and online-order foundation' AS verification_result;
