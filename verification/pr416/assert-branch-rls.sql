\set ON_ERROR_STOP on

-- PR471 security audit: permissive PostgreSQL policies combine with OR. Reject any
-- surviving legacy permissive policy on a protected table, and require FORCE RLS.
DO $pr471_policy_audit$
DECLARE
  t TEXT;
  r RECORD;
  protected_tables TEXT[] := ARRAY[
    'pharmacy_customers','pharmacy_doctors','pharmacy_suppliers','pharmacy_staff',
    'pharmacy_medicines','pharmacy_manufacturers','pharmacy_categories',
    'pharmacy_customer_categories','pharmacy_accounts','pharmacy_profile',
    'pharmacy_opening_stock_entries','pharmacy_stock_count_sessions',
    'pharmacy_purchase_invoices','pharmacy_sales','pharmacy_supplier_ledger',
    'pharmacy_supplier_payments','pharmacy_purchase_returns','pharmacy_sale_payments',
    'pharmacy_sales_returns','pharmacy_stock_batches','pharmacy_supplier_payment_allocations',
    'pharmacy_accounting_audit','pharmacy_journal_entries','pharmacy_journal_lines',
    'pharmacy_opening_stock_lines','pharmacy_purchase_lines','pharmacy_purchase_return_lines',
    'pharmacy_sale_lines','pharmacy_stock_blocks','pharmacy_stock_count_lines',
    'pharmacy_stock_ledger','pharmacy_sales_return_lines','pharmacy_audit_log','audit_events',
    'pharmacy_customer_credit_accounts','pharmacy_customer_credit_ledger',
    'pharmacy_online_orders','pharmacy_online_order_lines',
    'pharmacy_loyalty_settings','pharmacy_customer_loyalty_accounts','pharmacy_customer_loyalty_ledger'
  ];
BEGIN
  FOREACH t IN ARRAY protected_tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname=t AND c.relrowsecurity AND c.relforcerowsecurity
    ) THEN
      RAISE EXCEPTION 'PR471 RLS is not enabled and forced for protected table %',t;
    END IF;
    FOR r IN
      SELECT policyname, permissive FROM pg_policies
      WHERE schemaname='public' AND tablename=t
    LOOP
      IF r.permissive='PERMISSIVE' AND r.policyname NOT LIKE 'pr471_%' THEN
        RAISE EXCEPTION 'Legacy permissive RLS policy remains on %: %',t,r.policyname;
      END IF;
    END LOOP;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=t AND policyname LIKE 'pr471_%') THEN
      RAISE EXCEPTION 'No PR471 policy exists for protected table %',t;
    END IF;
  END LOOP;
END
$pr471_policy_audit$;

SET ROLE dlmclinicflow_pr17_app;
BEGIN;
DO $$
DECLARE
  v_business_a BIGINT;
  v_business_b BIGINT;
  v_branch_a BIGINT;
  v_branch_b BIGINT;
  v_branch_c BIGINT;
  v_supplier_a BIGINT;
  v_supplier_b BIGINT;
  v_customer_a BIGINT;
  v_medicine_a BIGINT;
  v_shared_credit NUMERIC(14,2);
  v_shared_price NUMERIC(14,2);
  v_visible INTEGER;
  v_rows INTEGER;
  v_credit_account BIGINT;
  v_online_order BIGINT;
  v_loyalty_account BIGINT;
BEGIN
  IF (SELECT rolsuper OR rolbypassrls FROM pg_roles WHERE rolname=current_user) THEN
    RAISE EXCEPTION 'RLS test must run as a non-superuser role without BYPASSRLS';
  END IF;

  INSERT INTO businesses(name,legal_name,phone,email)
  VALUES('PR471 Business A','PR471 Business A','0000000000','pr471-a@example.invalid')
  RETURNING id INTO v_business_a;
  INSERT INTO businesses(name,legal_name,phone,email)
  VALUES('PR471 Business B','PR471 Business B','0000000000','pr471-b@example.invalid')
  RETURNING id INTO v_business_b;

  INSERT INTO branches(business_id,code,name,phone,email)
  VALUES(v_business_a,'PR471-A','PR471 Branch A','0000000000','a@example.invalid')
  RETURNING id INTO v_branch_a;
  INSERT INTO branches(business_id,code,name,phone,email)
  VALUES(v_business_a,'PR471-B','PR471 Branch B','0000000000','b@example.invalid')
  RETURNING id INTO v_branch_b;
  INSERT INTO branches(business_id,code,name,phone,email)
  VALUES(v_business_b,'PR471-C','PR471 Other Business Branch','0000000000','c@example.invalid')
  RETURNING id INTO v_branch_c;

  PERFORM set_config('dlm.active_business_id',v_business_a::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_id',v_branch_a::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_can_view','true',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);

  INSERT INTO pharmacy_suppliers(supplier_code,supplier_name)
  VALUES('PR471-SUP-A','Shared Supplier') RETURNING id INTO v_supplier_a;
  INSERT INTO pharmacy_customers(customer_code,customer_name)
  VALUES('PR471-CUS-A','Shared Customer') RETURNING id INTO v_customer_a;
  INSERT INTO pharmacy_medicines(sku,medicine_name,default_selling_price)
  VALUES('PR471-MED-A','Shared Product',10.50) RETURNING id INTO v_medicine_a;
  INSERT INTO pharmacy_customer_credit_accounts(business_id,customer_id,balance)
  VALUES(v_business_a,v_customer_a,25.00) RETURNING id INTO v_credit_account;
  INSERT INTO pharmacy_customer_credit_ledger(business_id,branch_id,account_id,transaction_type,reference_type,debit,balance_after,notes)
  VALUES(v_business_a,v_branch_a,v_credit_account,'SALE','SALE',25.00,25.00,'PR471 credit isolation test');
  INSERT INTO pharmacy_loyalty_settings(business_id,enabled,earning_points_per_currency,redemption_value_per_point,maximum_redemption_percent)
  VALUES(v_business_a,FALSE,NULL,NULL,NULL);
  INSERT INTO pharmacy_customer_loyalty_accounts(business_id,customer_id,points_balance)
  VALUES(v_business_a,v_customer_a,40) RETURNING id INTO v_loyalty_account;
  INSERT INTO pharmacy_customer_loyalty_ledger(business_id,branch_id,account_id,transaction_type,reference_type,reference_id,points_delta,balance_after)
  VALUES(v_business_a,v_branch_a,v_loyalty_account,'EARN','SALE',47101,40,40);
  INSERT INTO pharmacy_online_orders(business_id,branch_id,order_number,customer_id,order_source,status)
  VALUES(v_business_a,v_branch_a,'PR471-ONLINE-A',v_customer_a,'EMPLOYEE','PLACED') RETURNING id INTO v_online_order;
  INSERT INTO pharmacy_online_order_lines(business_id,branch_id,order_id,medicine_id,quantity,unit_price)
  VALUES(v_business_a,v_branch_a,v_online_order,v_medicine_a,2,10.50);

  -- A second branch of the same business sees the same master identities.
  PERFORM set_config('dlm.active_branch_id',v_branch_b::TEXT,TRUE);
  SELECT COUNT(*) INTO v_visible FROM pharmacy_suppliers WHERE id=v_supplier_a;
  IF v_visible<>1 THEN RAISE EXCEPTION 'Same-business branch cannot see shared supplier'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customers WHERE id=v_customer_a;
  IF v_visible<>1 THEN RAISE EXCEPTION 'Same-business branch cannot see shared customer'; END IF;
  SELECT default_selling_price INTO v_shared_price FROM pharmacy_medicines WHERE id=v_medicine_a;
  IF v_shared_price<>10.50 THEN RAISE EXCEPTION 'Same-business branch cannot see the shared business selling price'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customer_credit_accounts WHERE id=v_credit_account AND balance=25.00;
  IF v_visible<>1 THEN RAISE EXCEPTION 'Same-business branch cannot see the shared customer credit account'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customer_credit_ledger WHERE account_id=v_credit_account;
  IF v_visible<>0 THEN RAISE EXCEPTION 'Branch B can see Branch A customer credit ledger entries'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_online_orders WHERE id=v_online_order;
  IF v_visible<>0 THEN RAISE EXCEPTION 'Branch B can see Branch A online orders'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customer_loyalty_accounts WHERE id=v_loyalty_account AND points_balance=40;
  IF v_visible<>1 THEN RAISE EXCEPTION 'Same-business branch cannot see shared loyalty account'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customer_loyalty_ledger WHERE account_id=v_loyalty_account;
  IF v_visible<>0 THEN RAISE EXCEPTION 'Branch B can see Branch A loyalty ledger entries'; END IF;
  UPDATE pharmacy_customer_credit_accounts SET balance=75.25 WHERE id=v_credit_account;

  -- Branch B can create its own purchase transaction against Branch A's shared supplier.
  INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date)
  VALUES(v_supplier_a,'PR471-BRANCH-B-INVOICE',CURRENT_DATE);

  -- Operational records remain isolated by branch.
  PERFORM set_config('dlm.active_branch_id',v_branch_a::TEXT,TRUE);
  SELECT balance INTO v_shared_credit FROM pharmacy_customer_credit_accounts WHERE id=v_credit_account;
  IF v_shared_credit<>75.25 THEN RAISE EXCEPTION 'Customer credit identity is not shared across branches'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_purchase_invoices
  WHERE supplier_invoice_number='PR471-BRANCH-B-INVOICE';
  IF v_visible<>0 THEN RAISE EXCEPTION 'Branch A can see Branch B purchase transaction'; END IF;

  -- View-only branch access cannot mutate shared masters.
  PERFORM set_config('dlm.active_branch_can_operate','false',TRUE);
  UPDATE pharmacy_suppliers SET supplier_name='ILLEGAL UPDATE' WHERE id=v_supplier_a;
  GET DIAGNOSTICS v_rows=ROW_COUNT;
  IF v_rows<>0 THEN RAISE EXCEPTION 'View-only branch unexpectedly updated a shared supplier'; END IF;

  -- Create another business' supplier under its own context.
  PERFORM set_config('dlm.active_business_id',v_business_b::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_id',v_branch_c::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);
  INSERT INTO pharmacy_suppliers(supplier_code,supplier_name)
  VALUES('PR471-SUP-B','Other Business Supplier') RETURNING id INTO v_supplier_b;

  -- A different business cannot see or reference this business' loyalty account.
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customer_loyalty_accounts WHERE id=v_loyalty_account;
  IF v_visible<>0 THEN RAISE EXCEPTION 'Cross-business loyalty account visibility was not isolated'; END IF;

  -- Same-business purchase cannot reference a supplier owned by another business.
  PERFORM set_config('dlm.active_business_id',v_business_a::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_id',v_branch_b::TEXT,TRUE);
  BEGIN
    INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date)
    VALUES(v_supplier_b,'PR471-CROSS-BUSINESS-INVOICE',CURRENT_DATE);
    RAISE EXCEPTION 'Cross-business supplier reference was unexpectedly accepted';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  -- Business-scoped master reads cannot cross tenant boundaries.
  SELECT COUNT(*) INTO v_visible FROM pharmacy_suppliers WHERE id=v_supplier_b;
  IF v_visible<>0 THEN RAISE EXCEPTION 'Business A can see Business B supplier'; END IF;
END $$;
ROLLBACK;
RESET ROLE;
SELECT 'PASS: shared same-business masters, branch transaction isolation, view-only write denial and cross-business supplier isolation' AS verification_result;
