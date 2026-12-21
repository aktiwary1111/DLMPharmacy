-- PR471 Supplier Master migration contract assertions.
DO $pr471_supplier_assertions$
DECLARE required_table TEXT;
BEGIN
  FOREACH required_table IN ARRAY ARRAY[
    'pharmacy_supplier_branches','pharmacy_supplier_documents','pharmacy_supplier_catalogue',
    'pharmacy_supplier_rates','pharmacy_supplier_rate_history'
  ] LOOP
    IF to_regclass('public.'||required_table) IS NULL THEN
      RAISE EXCEPTION 'PR471 supplier migration missing table %',required_table;
    END IF;
  END LOOP;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='pharmacy_suppliers'
      AND column_name='business_id' AND is_nullable='NO'
  ) THEN RAISE EXCEPTION 'Supplier business ownership is not mandatory'; END IF;
  IF (SELECT COUNT(*) FROM information_schema.columns
      WHERE table_schema='public' AND table_name='pharmacy_suppliers'
        AND column_name IN ('legal_business_name','pan','licence_type','licence_valid_from','licence_valid_to',
          'supplier_category','payment_terms','credit_period_days','credit_limit','supplier_status')) <> 10 THEN
    RAISE EXCEPTION 'Supplier master fields are incomplete';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_pr471_supplier_rate_immutable' AND NOT tgisinternal) THEN
    RAISE EXCEPTION 'Supplier current rate immutability guard is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='trg_pr471_supplier_rate_history_immutable' AND NOT tgisinternal) THEN
    RAISE EXCEPTION 'Supplier rate history append-only guard is missing';
  END IF;
  IF EXISTS (
    SELECT 1 FROM unnest(ARRAY['pharmacy_suppliers','pharmacy_supplier_branches','pharmacy_supplier_documents',
      'pharmacy_supplier_catalogue','pharmacy_supplier_rates','pharmacy_supplier_rate_history']) AS tables(table_name)
    JOIN pg_class c ON c.relname=tables.table_name
    WHERE c.relrowsecurity=FALSE OR c.relforcerowsecurity=FALSE
  ) THEN RAISE EXCEPTION 'Supplier business/branch RLS is not enabled and forced on every protected table'; END IF;
END
$pr471_supplier_assertions$;
