-- PR472 F-245 to F-260: supplier payment controls (docs/requirements/F245_F260_LOCKED.md).
BEGIN;
-- The live database owner is also subject to branch isolation; lift it only while old rows are brought over.
ALTER TABLE pharmacy_suppliers NO FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_ledger NO FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payments NO FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payment_allocations NO FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payment_vouchers NO FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payment_invoice_allocations NO FORCE ROW LEVEL SECURITY;

-- P3: one balance per supplier across all branches, kept by the database itself.
ALTER TABLE pharmacy_suppliers ADD COLUMN IF NOT EXISTS ledger_balance NUMERIC(14,2) NOT NULL DEFAULT 0;
-- Opening balances were stored on the wrong side of the ledger: a positive opening balance is money owed to the supplier.
UPDATE pharmacy_supplier_ledger SET debit=GREATEST(balance_after,0),credit=GREATEST(-balance_after,0)
WHERE transaction_type='OPENING' AND reference_type='PR471_OPENING_BALANCE' AND debit-credit<>balance_after;
-- Running balances only: no amount, date or reference is changed.
UPDATE pharmacy_supplier_ledger l SET balance_after=r.balance
FROM (SELECT id,SUM(debit-credit) OVER(PARTITION BY supplier_id ORDER BY id) AS balance FROM pharmacy_supplier_ledger) r
WHERE r.id=l.id AND l.balance_after<>r.balance;
UPDATE pharmacy_suppliers s SET ledger_balance=t.balance
FROM (SELECT supplier_id,SUM(debit-credit) AS balance FROM pharmacy_supplier_ledger GROUP BY supplier_id) t WHERE t.supplier_id=s.id;
CREATE OR REPLACE FUNCTION pr472_supplier_ledger_balance() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE pharmacy_suppliers SET ledger_balance=ledger_balance+NEW.debit-NEW.credit WHERE id=NEW.supplier_id RETURNING ledger_balance INTO NEW.balance_after;
 IF NOT FOUND THEN RAISE EXCEPTION 'The supplier of this ledger entry is not available to the current business'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_pr472_supplier_ledger_balance ON pharmacy_supplier_ledger;
CREATE TRIGGER trg_pr472_supplier_ledger_balance BEFORE INSERT ON pharmacy_supplier_ledger FOR EACH ROW EXECUTE FUNCTION pr472_supplier_ledger_balance();

-- P2: payments recorded through the older path become posted vouchers, so they count against invoices.
ALTER TABLE pharmacy_supplier_payment_vouchers ADD COLUMN IF NOT EXISTS legacy_payment_id BIGINT UNIQUE REFERENCES pharmacy_supplier_payments(id);
ALTER TABLE pharmacy_supplier_payment_vouchers ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE pharmacy_supplier_payment_vouchers DROP CONSTRAINT IF EXISTS ck_f256_voucher_creator;
ALTER TABLE pharmacy_supplier_payment_vouchers ADD CONSTRAINT ck_f256_voucher_creator CHECK(created_by IS NOT NULL OR legacy_payment_id IS NOT NULL);
INSERT INTO pharmacy_supplier_payment_vouchers(business_id,branch_id,supplier_id,voucher_number,payment_date,payment_mode,amount,reference_number,status,notes,approved_at,created_at,legacy_payment_id)
SELECT p.business_id,p.branch_id,p.supplier_id,p.voucher_number,p.payment_date,
 CASE WHEN UPPER(p.payment_mode) IN ('CASH','BANK','UPI','NEFT','RTGS','IMPS','CHEQUE') THEN UPPER(p.payment_mode) ELSE 'BANK' END,
 p.amount,p.reference_number,'POSTED',LEFT('Recorded earlier without approval; payment mode entered: '||p.payment_mode||COALESCE('. '||p.notes,''),500),p.created_at,p.created_at,p.id
FROM pharmacy_supplier_payments p WHERE NOT EXISTS(SELECT 1 FROM pharmacy_supplier_payment_vouchers v WHERE v.legacy_payment_id=p.id);

-- P5: an allocation pays an invoice or the supplier's opening balance.
ALTER TABLE pharmacy_supplier_payment_invoice_allocations ALTER COLUMN purchase_invoice_id DROP NOT NULL;
ALTER TABLE pharmacy_supplier_payment_invoice_allocations ADD COLUMN IF NOT EXISTS against_opening BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE pharmacy_supplier_payment_invoice_allocations DROP CONSTRAINT IF EXISTS ck_f250_allocation_target;
ALTER TABLE pharmacy_supplier_payment_invoice_allocations ADD CONSTRAINT ck_f250_allocation_target CHECK((purchase_invoice_id IS NULL)=against_opening);
CREATE UNIQUE INDEX IF NOT EXISTS uq_f250_allocation_opening ON pharmacy_supplier_payment_invoice_allocations(voucher_id) WHERE against_opening;
CREATE INDEX IF NOT EXISTS ix_f250_allocation_invoice ON pharmacy_supplier_payment_invoice_allocations(purchase_invoice_id);
INSERT INTO pharmacy_supplier_payment_invoice_allocations(voucher_id,purchase_invoice_id,amount)
SELECT v.id,a.purchase_id,a.amount FROM pharmacy_supplier_payment_allocations a JOIN pharmacy_supplier_payment_vouchers v ON v.legacy_payment_id=a.payment_id
ON CONFLICT(voucher_id,purchase_invoice_id) DO NOTHING;

-- P7: a bank reference or cheque number can be used once per business while its payment is live.
DO $$
DECLARE clash TEXT;
BEGIN
 SELECT string_agg(ids,'; ') INTO clash FROM (
  SELECT string_agg(voucher_number,', ' ORDER BY id) AS ids FROM pharmacy_supplier_payment_vouchers
  WHERE status IN ('PENDING_APPROVAL','APPROVED','POSTED') AND legacy_payment_id IS NULL AND payment_mode NOT IN ('CASH','CHEQUE') AND COALESCE(reference_number,'')<>''
  GROUP BY business_id,UPPER(REGEXP_REPLACE(reference_number,'\s+','','g')) HAVING COUNT(*)>1
  UNION ALL
  SELECT string_agg(voucher_number,', ' ORDER BY id) FROM pharmacy_supplier_payment_vouchers
  WHERE status IN ('PENDING_APPROVAL','APPROVED','POSTED') AND legacy_payment_id IS NULL AND payment_mode='CHEQUE' AND COALESCE(cheque_number,'')<>''
  GROUP BY business_id,UPPER(REGEXP_REPLACE(cheque_number,'\s+','','g')) HAVING COUNT(*)>1
  UNION ALL
  SELECT n.voucher_number||', '||o.voucher_number FROM pharmacy_supplier_payment_vouchers n JOIN pharmacy_supplier_payment_vouchers o
   ON o.business_id=n.business_id AND o.legacy_payment_id IS NOT NULL AND o.status='POSTED' AND o.payment_mode<>'CASH' AND (o.payment_mode='CHEQUE')=(n.payment_mode='CHEQUE')
   AND UPPER(REGEXP_REPLACE(o.reference_number,'\s+','','g'))=UPPER(REGEXP_REPLACE(CASE WHEN n.payment_mode='CHEQUE' THEN n.cheque_number ELSE n.reference_number END,'\s+','','g'))
  WHERE n.legacy_payment_id IS NULL AND n.status IN ('PENDING_APPROVAL','APPROVED','POSTED') AND n.payment_mode<>'CASH' AND REGEXP_REPLACE(o.reference_number,'\s+','','g')<>'') d;
 IF clash IS NOT NULL THEN RAISE EXCEPTION 'These payment vouchers share a UTR or cheque number. Reject or reverse the repeated ones before this update: %',clash; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS uq_f253_payment_reference ON pharmacy_supplier_payment_vouchers(business_id,(UPPER(REGEXP_REPLACE(reference_number,'\s+','','g'))))
 WHERE status IN ('PENDING_APPROVAL','APPROVED','POSTED') AND legacy_payment_id IS NULL AND payment_mode NOT IN ('CASH','CHEQUE') AND reference_number<>'';
CREATE UNIQUE INDEX IF NOT EXISTS uq_f255_cheque_number ON pharmacy_supplier_payment_vouchers(business_id,(UPPER(REGEXP_REPLACE(cheque_number,'\s+','','g'))))
 WHERE status IN ('PENDING_APPROVAL','APPROVED','POSTED') AND legacy_payment_id IS NULL AND payment_mode='CHEQUE' AND cheque_number<>'';

-- P7: older payments may already share a number with each other, so they cannot be in the unique indexes.
-- Their numbers are kept here, for all branches of the business, and a new payment cannot use them until the older payment is reversed.
CREATE TABLE IF NOT EXISTS pharmacy_legacy_payment_references(
 voucher_id BIGINT PRIMARY KEY REFERENCES pharmacy_supplier_payment_vouchers(id),business_id BIGINT NOT NULL,is_cheque BOOLEAN NOT NULL,reference_key TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_f253_legacy_reference ON pharmacy_legacy_payment_references(business_id,is_cheque,reference_key);
ALTER TABLE pharmacy_legacy_payment_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_legacy_payment_references NO FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr472_legacy_reference_business ON pharmacy_legacy_payment_references;
CREATE POLICY pr472_legacy_reference_business ON pharmacy_legacy_payment_references
 USING(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT) WITH CHECK(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);
INSERT INTO pharmacy_legacy_payment_references(voucher_id,business_id,is_cheque,reference_key)
SELECT id,business_id,payment_mode='CHEQUE',UPPER(REGEXP_REPLACE(reference_number,'\s+','','g')) FROM pharmacy_supplier_payment_vouchers
WHERE legacy_payment_id IS NOT NULL AND status='POSTED' AND payment_mode<>'CASH' AND REGEXP_REPLACE(reference_number,'\s+','','g')<>''
ON CONFLICT(voucher_id) DO NOTHING;
ALTER TABLE pharmacy_legacy_payment_references FORCE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION pr472_legacy_payment_reference() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE rule TEXT:=CASE WHEN NEW.payment_mode='CHEQUE' THEN 'uq_f255_cheque_number' ELSE 'uq_f253_payment_reference' END;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.legacy_payment_id IS NOT NULL AND NEW.status IN ('REVERSED','CANCELLED') THEN DELETE FROM pharmacy_legacy_payment_references WHERE voucher_id=NEW.id; END IF;
  RETURN NEW;
 END IF;
 IF NEW.legacy_payment_id IS NULL AND NEW.payment_mode<>'CASH' AND EXISTS(SELECT 1 FROM pharmacy_legacy_payment_references
   WHERE business_id=NEW.business_id AND is_cheque=(NEW.payment_mode='CHEQUE')
   AND reference_key=UPPER(REGEXP_REPLACE(CASE WHEN NEW.payment_mode='CHEQUE' THEN NEW.cheque_number ELSE NEW.reference_number END,'\s+','','g'))) THEN
  RAISE EXCEPTION 'The number is already used by an older payment (%)',rule USING ERRCODE='unique_violation',CONSTRAINT=rule;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_pr472_legacy_payment_reference ON pharmacy_supplier_payment_vouchers;
CREATE TRIGGER trg_pr472_legacy_payment_reference BEFORE INSERT OR UPDATE OF status ON pharmacy_supplier_payment_vouchers FOR EACH ROW EXECUTE FUNCTION pr472_legacy_payment_reference();

-- P12: voucher numbers per branch and year.
CREATE TABLE IF NOT EXISTS pharmacy_payment_voucher_counters(
 branch_id BIGINT NOT NULL REFERENCES branches(id),voucher_year INTEGER NOT NULL,last_number BIGINT NOT NULL DEFAULT 0,PRIMARY KEY(branch_id,voucher_year));

ALTER TABLE pharmacy_suppliers FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_ledger FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payments FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payment_allocations FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payment_vouchers FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_supplier_payment_invoice_allocations FORCE ROW LEVEL SECURITY;
INSERT INTO dlm_schema_migrations(version,status) VALUES ('PR472_F245_F260_SUPPLIER_PAYMENTS','APPLIED') ON CONFLICT(version) DO NOTHING;
COMMIT;
