-- PR466: real PostgreSQL row-level-security integration test for employee records.
-- Runs only against the disposable, freshly-created GitHub Actions database.
-- All fixture data, role grants and test writes are rolled back at the end.
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='pr466_employee_rls_test') THEN
    CREATE ROLE pr466_employee_rls_test NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;

GRANT pr466_employee_rls_test TO pr460_test;
GRANT USAGE ON SCHEMA public TO pr466_employee_rls_test;
GRANT SELECT, INSERT, UPDATE, DELETE ON pharmacy_staff TO pr466_employee_rls_test;
GRANT SELECT ON businesses, branches, app_users, user_branch_access TO pr466_employee_rls_test;
GRANT UPDATE (can_operate) ON user_branch_access TO pr466_employee_rls_test;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO pr466_employee_rls_test;

INSERT INTO businesses(id,name,phone,email)
VALUES (9466000001,'PR466 Synthetic Business','0000000000','pr466-business@example.invalid');
INSERT INTO branches(id,business_id,code,name,phone,email)
VALUES
 (9466000001,9466000001,'PR466-A','PR466 Branch A','0000000001','pr466-a@example.invalid'),
 (9466000002,9466000001,'PR466-B','PR466 Branch B','0000000002','pr466-b@example.invalid'),
 (9466000003,9466000001,'PR466-C','PR466 Unassigned Branch C','0000000003','pr466-c@example.invalid');
INSERT INTO app_users(id,business_id,username,password_hash,first_name)
VALUES ('94660000-0000-4000-8000-000000000001',9466000001,'pr466-rls-user','not-a-real-login-hash','PR466');
INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view)
VALUES
 ('94660000-0000-4000-8000-000000000001',9466000001,TRUE,TRUE,TRUE),
 ('94660000-0000-4000-8000-000000000001',9466000002,FALSE,TRUE,TRUE);
INSERT INTO pharmacy_staff(branch_id,full_name,mobile,is_salesperson)
VALUES
 (9466000001,'PR466 Employee A','0000000011',TRUE),
 (9466000002,'PR466 Employee B','0000000012',TRUE);

SET LOCAL ROLE pr466_employee_rls_test;

DO $$
DECLARE
  v_count BIGINT;
  v_changed BIGINT;
  v_can_view BOOLEAN;
  v_can_operate BOOLEAN;
  v_inserted BIGINT;
  v_role_oid OID;
BEGIN
  SELECT oid INTO v_role_oid FROM pg_roles WHERE rolname='pr466_employee_rls_test';
  IF (SELECT rolbypassrls FROM pg_roles WHERE oid=v_role_oid) THEN
    RAISE EXCEPTION 'PR466 test role unexpectedly has BYPASSRLS';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_class WHERE oid='public.pharmacy_staff'::regclass AND relowner=v_role_oid) THEN
    RAISE EXCEPTION 'PR466 test role owns pharmacy_staff; RLS test would be invalid';
  END IF;
  IF NOT (SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='public.pharmacy_staff'::regclass) THEN
    RAISE EXCEPTION 'pharmacy_staff must have ENABLE and FORCE ROW LEVEL SECURITY';
  END IF;

  -- No Active Branch means no employee rows are visible.
  PERFORM set_config('dlm.active_branch_id','',TRUE);
  PERFORM set_config('dlm.active_branch_can_view','false',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','false',TRUE);
  SELECT count(*) INTO v_count FROM pharmacy_staff;
  IF v_count<>0 THEN RAISE EXCEPTION 'Employees leaked without an Active Branch: %',v_count; END IF;

  -- Mirror the filter's authenticated user + active branch grant lookup for Branch A.
  SELECT uba.can_view,uba.can_operate INTO v_can_view,v_can_operate
  FROM user_branch_access uba
  JOIN branches b ON b.id=uba.branch_id AND b.active=TRUE
  JOIN app_users u ON u.id=uba.user_id AND u.business_id=b.business_id
  WHERE uba.user_id='94660000-0000-4000-8000-000000000001'
    AND uba.branch_id=9466000001 AND u.active=TRUE AND u.account_status='ACTIVE';
  IF NOT FOUND OR NOT v_can_view OR NOT v_can_operate THEN
    RAISE EXCEPTION 'Expected active view/operate grant for Branch A was not found';
  END IF;
  PERFORM set_config('dlm.active_branch_id','9466000001',TRUE);
  PERFORM set_config('dlm.active_branch_can_view','true',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);

  SELECT count(*) INTO v_count FROM pharmacy_staff;
  IF v_count<>1 THEN RAISE EXCEPTION 'Branch A should see exactly one employee, got %',v_count; END IF;

  -- Cross-branch SELECT, UPDATE and DELETE must not expose or mutate Branch B.
  SELECT count(*) INTO v_count FROM pharmacy_staff WHERE branch_id=9466000002;
  IF v_count<>0 THEN RAISE EXCEPTION 'Branch A read Branch B employee data'; END IF;
  UPDATE pharmacy_staff SET full_name='ILLEGAL CROSS-BRANCH UPDATE' WHERE branch_id=9466000002;
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed<>0 THEN RAISE EXCEPTION 'Branch A updated Branch B employee data'; END IF;
  DELETE FROM pharmacy_staff WHERE branch_id=9466000002;
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed<>0 THEN RAISE EXCEPTION 'Branch A deleted Branch B employee data'; END IF;

  -- A caller cannot spoof branch_id on INSERT, even with OPERATE in Branch A.
  BEGIN
    INSERT INTO pharmacy_staff(branch_id,full_name,mobile,is_salesperson)
    VALUES (9466000002,'ILLEGAL CROSS-BRANCH INSERT','0000000099',TRUE);
    RAISE EXCEPTION 'RLS accepted an employee INSERT into another branch';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  UPDATE pharmacy_staff SET full_name='PR466 Branch A Updated'
  WHERE branch_id=9466000001;
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed<>1 THEN RAISE EXCEPTION 'Authorized Branch A employee update failed'; END IF;
  INSERT INTO pharmacy_staff(branch_id,full_name,mobile,is_salesperson)
  VALUES (9466000001,'PR466 Branch A New Employee','0000000013',TRUE);

  -- Verify the grant lookup rejects a branch not assigned to this user.
  SELECT uba.can_view,uba.can_operate INTO v_can_view,v_can_operate
  FROM user_branch_access uba
  JOIN branches b ON b.id=uba.branch_id AND b.active=TRUE
  JOIN app_users u ON u.id=uba.user_id AND u.business_id=b.business_id
  WHERE uba.user_id='94660000-0000-4000-8000-000000000001'
    AND uba.branch_id=9466000003 AND u.active=TRUE AND u.account_status='ACTIVE';
  IF FOUND THEN RAISE EXCEPTION 'Unassigned Branch C unexpectedly has a user grant'; END IF;

  -- Switch to Branch B using its real grant; it sees only its own employee.
  SELECT uba.can_view,uba.can_operate INTO v_can_view,v_can_operate
  FROM user_branch_access uba
  JOIN branches b ON b.id=uba.branch_id AND b.active=TRUE
  JOIN app_users u ON u.id=uba.user_id AND u.business_id=b.business_id
  WHERE uba.user_id='94660000-0000-4000-8000-000000000001'
    AND uba.branch_id=9466000002 AND u.active=TRUE AND u.account_status='ACTIVE';
  IF NOT FOUND OR NOT v_can_view OR NOT v_can_operate THEN
    RAISE EXCEPTION 'Expected active view/operate grant for Branch B was not found';
  END IF;
  PERFORM set_config('dlm.active_branch_id','9466000002',TRUE);
  PERFORM set_config('dlm.active_branch_can_view','true',TRUE);
  PERFORM set_config('dlm.active_branch_can_operate','true',TRUE);
  SELECT count(*) INTO v_count FROM pharmacy_staff;
  IF v_count<>1 THEN RAISE EXCEPTION 'Branch B should see exactly one employee, got %',v_count; END IF;
  UPDATE pharmacy_staff SET full_name='PR466 Branch B Updated' WHERE branch_id=9466000002;
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed<>1 THEN RAISE EXCEPTION 'Authorized Branch B employee update failed'; END IF;

  -- View-only branch access must not permit employee writes.
  UPDATE user_branch_access SET can_operate=FALSE
  WHERE user_id='94660000-0000-4000-8000-000000000001' AND branch_id=9466000002;
  PERFORM set_config('dlm.active_branch_can_operate','false',TRUE);
  UPDATE pharmacy_staff SET full_name='ILLEGAL VIEW-ONLY UPDATE' WHERE branch_id=9466000002;
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed<>0 THEN RAISE EXCEPTION 'View-only branch grant permitted employee update'; END IF;
  BEGIN
    INSERT INTO pharmacy_staff(branch_id,full_name,mobile,is_salesperson)
    VALUES (9466000002,'ILLEGAL VIEW-ONLY INSERT','0000000098',TRUE);
    RAISE EXCEPTION 'View-only branch grant permitted employee insert';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$$;

RESET ROLE;
ROLLBACK;
