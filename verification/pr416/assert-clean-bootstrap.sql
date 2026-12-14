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
  FROM information_schema.triggers
  WHERE trigger_schema='public' AND trigger_name IN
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
  IF NOT EXISTS (SELECT 1 FROM security_pages WHERE page_code='PHARMACY_ACCOUNTING') THEN
    RAISE EXCEPTION 'Required Pharmacy Accounting security page seed is missing';
  END IF;
END $$;

SELECT 'PASS: clean bootstrap assertions completed' AS verification_result;
SELECT 'tables=' || COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';
SELECT 'foreign_keys=' || COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema='public' AND constraint_type='FOREIGN KEY';
SELECT 'triggers=' || COUNT(*) FROM information_schema.triggers WHERE trigger_schema='public';
