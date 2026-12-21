\set ON_ERROR_STOP on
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

  -- A second branch of the same business sees the same master identities.
  PERFORM set_config('dlm.active_branch_id',v_branch_b::TEXT,TRUE);
  SELECT COUNT(*) INTO v_visible FROM pharmacy_suppliers WHERE id=v_supplier_a;
  IF v_visible<>1 THEN RAISE EXCEPTION 'Same-business branch cannot see shared supplier'; END IF;
  SELECT COUNT(*) INTO v_visible FROM pharmacy_customers WHERE id=v_customer_a;
  IF v_visible<>1 THEN RAISE EXCEPTION 'Same-business branch cannot see shared customer'; END IF;
  SELECT default_selling_price INTO v_shared_price FROM pharmacy_medicines WHERE id=v_medicine_a;
  IF v_shared_price<>10.50 THEN RAISE EXCEPTION 'Same-business branch cannot see the shared business selling price'; END IF;
  UPDATE pharmacy_customers SET credit_balance=75.25 WHERE id=v_customer_a;

  -- Branch B can create its own purchase transaction against Branch A's shared supplier.
  INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date)
  VALUES(v_supplier_a,'PR471-BRANCH-B-INVOICE',CURRENT_DATE);

  -- Operational records remain isolated by branch.
  PERFORM set_config('dlm.active_branch_id',v_branch_a::TEXT,TRUE);
  SELECT credit_balance INTO v_shared_credit FROM pharmacy_customers WHERE id=v_customer_a;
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
