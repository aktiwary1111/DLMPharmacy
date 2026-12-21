-- PR471: consolidate customer credit into the business-wide credit account.
-- Fail closed if both representations contain conflicting non-zero balances.
BEGIN;

DO $credit_reconcile$
DECLARE
  v_conflicts BIGINT;
BEGIN
  INSERT INTO pharmacy_customer_credit_accounts(business_id,customer_id,balance)
  SELECT c.business_id,c.id,c.credit_balance
  FROM pharmacy_customers c
  WHERE c.credit_balance<>0
  ON CONFLICT(business_id,customer_id) DO NOTHING;

  SELECT COUNT(*) INTO v_conflicts
  FROM pharmacy_customers c
  JOIN pharmacy_customer_credit_accounts a
    ON a.business_id=c.business_id AND a.customer_id=c.id
  WHERE c.credit_balance<>0
    AND a.balance<>0
    AND a.balance<>c.credit_balance;

  IF v_conflicts>0 THEN
    RAISE EXCEPTION 'PR471 credit reconciliation stopped: % customers have conflicting legacy and account balances; reconcile manually before retrying',v_conflicts;
  END IF;

  UPDATE pharmacy_customer_credit_accounts a
  SET balance=c.credit_balance,updated_at=CURRENT_TIMESTAMP
  FROM pharmacy_customers c
  WHERE a.business_id=c.business_id
    AND a.customer_id=c.id
    AND c.credit_balance<>0
    AND a.balance=0;
END
$credit_reconcile$;

ALTER TABLE pharmacy_customers DROP COLUMN credit_balance;
COMMIT;
