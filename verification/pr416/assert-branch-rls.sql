SET ROLE dlmclinicflow_pr17_app;
-- Execute after a clean PR416 schema install. Every write is rolled back.
BEGIN;
DO $$
DECLARE
  v_business BIGINT;
  v_branch_a BIGINT;
  v_branch_b BIGINT;
  v_supplier_a BIGINT;
  v_supplier_b BIGINT;
  v_visible INTEGER;
  v_updated INTEGER;
  v_superuser BOOLEAN;
  v_bypass_rls BOOLEAN;
BEGIN
  SELECT rolsuper,rolbypassrls INTO v_superuser,v_bypass_rls FROM pg_roles WHERE rolname=current_user;
  IF COALESCE(v_superuser,FALSE) OR COALESCE(v_bypass_rls,FALSE) THEN
    RAISE EXCEPTION 'RLS test must run as a non-superuser role without BYPASSRLS';
  END IF;

  INSERT INTO businesses(name,legal_name,phone,email)
  VALUES('PR416 RLS Test Business','PR416 RLS Test Business','0000000000','pr416-rls@example.invalid')
  RETURNING id INTO v_business;

  INSERT INTO branches(business_id,code,name,phone,email)
  VALUES(v_business,'RLS-A','RLS Branch A','0000000000','a@example.invalid')
  RETURNING id INTO v_branch_a;
  INSERT INTO branches(business_id,code,name,phone,email)
  VALUES(v_business,'RLS-B','RLS Branch B','0000000000','b@example.invalid')
  RETURNING id INTO v_branch_b;

  PERFORM set_config('dlm.active_branch_id',v_branch_a::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_can_view','true',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);
  INSERT INTO pharmacy_suppliers(supplier_code,supplier_name)
  VALUES('PR416-RLS-A','Supplier A') RETURNING id INTO v_supplier_a;

  PERFORM set_config('dlm.active_branch_id',v_branch_b::TEXT,TRUE);
  PERFORM set_config('dlm.active_branch_can_view','true',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);
  INSERT INTO pharmacy_suppliers(supplier_code,supplier_name)
  VALUES('PR416-RLS-B','Supplier B') RETURNING id INTO v_supplier_b;

  PERFORM set_config('dlm.active_branch_id',v_branch_a::TEXT,TRUE);
  SELECT COUNT(*) INTO v_visible FROM pharmacy_suppliers
  WHERE id IN (v_supplier_a,v_supplier_b);
  IF v_visible <> 1 THEN
    RAISE EXCEPTION 'Branch A expected to see exactly its own supplier; saw %',v_visible;
  END IF;

  UPDATE pharmacy_suppliers SET supplier_name='ILLEGAL CROSS-BRANCH UPDATE' WHERE id=v_supplier_b;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 0 THEN
    RAISE EXCEPTION 'Branch A unexpectedly updated Branch B supplier';
  END IF;

  PERFORM set_config('dlm.active_branch_can_operate','false',TRUE);
  UPDATE pharmacy_suppliers SET supplier_name='READ-ONLY MUTATION' WHERE id=v_supplier_a;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated <> 0 THEN
    RAISE EXCEPTION 'A view-only branch grant unexpectedly updated its own supplier';
  END IF;
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);

  BEGIN
    INSERT INTO pharmacy_purchase_invoices(supplier_id,supplier_invoice_number,invoice_date)
    VALUES(v_supplier_b,'PR416-CROSS-BRANCH-INVOICE',CURRENT_DATE);
    RAISE EXCEPTION 'Cross-branch supplier foreign key was unexpectedly accepted';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  PERFORM set_config('dlm.active_branch_id','',TRUE);
  PERFORM set_config('dlm.active_branch_can_view','false',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','false',TRUE);
  SELECT COUNT(*) INTO v_visible FROM pharmacy_suppliers;
  IF v_visible <> 0 THEN
    RAISE EXCEPTION 'A request without Active Branch unexpectedly read supplier rows';
  END IF;
END $$;
ROLLBACK;
RESET ROLE;
SELECT 'PASS: active-branch RLS and cross-branch supplier FK checks completed' AS verification_result;
