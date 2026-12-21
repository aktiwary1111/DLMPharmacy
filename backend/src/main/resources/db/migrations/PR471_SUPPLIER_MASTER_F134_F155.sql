-- PR471 Supplier Master foundation for F-134 through F-155.
-- Additive only. Preserves supplier IDs, purchase references, ledger rows and existing balances.
-- Existing supplier rows are mapped only when there is exactly one business; ambiguous data stops safely.
BEGIN;

DO $pr471_preflight$
DECLARE business_count BIGINT;
DECLARE supplier_count BIGINT;
BEGIN
  IF to_regclass('public.businesses') IS NULL
     OR to_regclass('public.branches') IS NULL
     OR to_regclass('public.pharmacy_suppliers') IS NULL
     OR to_regclass('public.pharmacy_supplier_ledger') IS NULL THEN
    RAISE EXCEPTION 'PR471 preflight failed: expected business, branch, supplier and supplier-ledger tables are required';
  END IF;
  SELECT COUNT(*) INTO business_count FROM businesses;
  SELECT COUNT(*) INTO supplier_count FROM pharmacy_suppliers;
  IF supplier_count > 0 AND business_count <> 1
     AND EXISTS (SELECT 1 FROM pharmacy_suppliers WHERE business_id IS NULL) THEN
    RAISE EXCEPTION 'PR471 stopped safely: legacy suppliers cannot be assigned to a business automatically when multiple businesses exist';
  END IF;
END
$pr471_preflight$;

ALTER TABLE pharmacy_suppliers
  ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id),
  ADD COLUMN IF NOT EXISTS alternate_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS country VARCHAR(100) NOT NULL DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS state_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS bank_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS account_holder_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS account_number VARCHAR(80),
  ADD COLUMN IF NOT EXISTS ifsc_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS upi_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS legal_business_name VARCHAR(250),
  ADD COLUMN IF NOT EXISTS pan VARCHAR(10),
  ADD COLUMN IF NOT EXISTS licence_type VARCHAR(60),
  ADD COLUMN IF NOT EXISTS licence_valid_from DATE,
  ADD COLUMN IF NOT EXISTS licence_valid_to DATE,
  ADD COLUMN IF NOT EXISTS supplier_category VARCHAR(60),
  ADD COLUMN IF NOT EXISTS payment_terms VARCHAR(120),
  ADD COLUMN IF NOT EXISTS credit_period_days INTEGER,
  ADD COLUMN IF NOT EXISTS credit_limit NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS supplier_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';

DO $pr471_backfill$
DECLARE only_business_id BIGINT;
BEGIN
  IF (SELECT COUNT(*) FROM businesses)=1 THEN
    SELECT id INTO only_business_id FROM businesses ORDER BY id LIMIT 1;
    UPDATE pharmacy_suppliers SET business_id=only_business_id
    WHERE business_id IS NULL;
  END IF;
END
$pr471_backfill$;

ALTER TABLE pharmacy_suppliers ALTER COLUMN business_id SET NOT NULL;

DO $pr471_constraints$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_pr471_supplier_status') THEN
    ALTER TABLE pharmacy_suppliers ADD CONSTRAINT ck_pr471_supplier_status
      CHECK (supplier_status IN ('ACTIVE','INACTIVE','ON_HOLD','BLOCKED'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_pr471_supplier_credit_period') THEN
    ALTER TABLE pharmacy_suppliers ADD CONSTRAINT ck_pr471_supplier_credit_period
      CHECK (credit_period_days IS NULL OR credit_period_days BETWEEN 0 AND 3650);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_pr471_supplier_credit_limit') THEN
    ALTER TABLE pharmacy_suppliers ADD CONSTRAINT ck_pr471_supplier_credit_limit
      CHECK (credit_limit IS NULL OR credit_limit >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ck_pr471_supplier_pan') THEN
    ALTER TABLE pharmacy_suppliers ADD CONSTRAINT ck_pr471_supplier_pan
      CHECK (pan IS NULL OR pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$');
  END IF;
END
$pr471_constraints$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_supplier_business_id
  ON pharmacy_suppliers(business_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_supplier_business_code
  ON pharmacy_suppliers(business_id,supplier_code) WHERE business_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_pr471_supplier_business_name
  ON pharmacy_suppliers(business_id,lower(supplier_name));

-- Business-wide catalogue membership. Branch activation and pricing are separate.
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_branch_business_id ON branches(business_id,id);

CREATE TABLE IF NOT EXISTS pharmacy_supplier_branches (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  supplier_id BIGINT NOT NULL,
  branch_id BIGINT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id,supplier_id,branch_id),
  FOREIGN KEY(business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id),
  FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id),
  CHECK ((active=TRUE AND deactivated_at IS NULL) OR active=FALSE)
);
CREATE INDEX IF NOT EXISTS ix_pr471_supplier_branch_active
  ON pharmacy_supplier_branches(business_id,branch_id,active,supplier_id);

-- Preserve legacy business-wide supplier availability by activating each existing supplier
-- at every branch belonging to the same business. New suppliers activate only at the current branch.
INSERT INTO pharmacy_supplier_branches(business_id,supplier_id,branch_id,active)
SELECT s.business_id,s.id,b.id,TRUE
FROM pharmacy_suppliers s
JOIN branches b ON b.business_id=s.business_id
WHERE s.business_id IS NOT NULL
ON CONFLICT(business_id,supplier_id,branch_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS pharmacy_supplier_documents (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  supplier_id BIGINT NOT NULL,
  document_type VARCHAR(60) NOT NULL,
  original_file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(120) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK(file_size_bytes BETWEEN 1 AND 10485760),
  file_content BYTEA NOT NULL,
  checksum_sha256 CHAR(64) NOT NULL,
  uploaded_by UUID REFERENCES app_users(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_on DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY(business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id)
);
CREATE INDEX IF NOT EXISTS ix_pr471_supplier_documents
  ON pharmacy_supplier_documents(business_id,supplier_id,active,uploaded_at DESC);

CREATE TABLE IF NOT EXISTS pharmacy_supplier_catalogue (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  supplier_id BIGINT NOT NULL,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  supplier_item_code VARCHAR(100),
  preferred BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id),
  UNIQUE(business_id,supplier_id,medicine_id)
);
CREATE INDEX IF NOT EXISTS ix_pr471_supplier_catalogue_medicine
  ON pharmacy_supplier_catalogue(business_id,medicine_id,active);

CREATE TABLE IF NOT EXISTS pharmacy_supplier_rates (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  supplier_id BIGINT NOT NULL,
  branch_id BIGINT NOT NULL,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  purchase_rate NUMERIC(14,4) NOT NULL CHECK(purchase_rate>=0),
  tax_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(tax_percent BETWEEN 0 AND 100),
  effective_from DATE NOT NULL,
  effective_to DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES app_users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id),
  FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id),
  CHECK(effective_to IS NULL OR effective_to>=effective_from)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_supplier_current_rate
  ON pharmacy_supplier_rates(business_id,supplier_id,branch_id,medicine_id)
  WHERE active=TRUE AND effective_to IS NULL;
CREATE INDEX IF NOT EXISTS ix_pr471_supplier_rate_history
  ON pharmacy_supplier_rates(business_id,supplier_id,branch_id,medicine_id,effective_from DESC);

CREATE OR REPLACE FUNCTION pharmacy_pr471_reject_supplier_rate_mutation()
RETURNS trigger LANGUAGE plpgsql AS $pr471_rate_guard$
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'Supplier rate history cannot be deleted';
  END IF;
  IF (NEW.business_id,NEW.supplier_id,NEW.branch_id,NEW.medicine_id,NEW.purchase_rate,NEW.tax_percent,NEW.effective_from,NEW.created_by,NEW.created_at)
     IS DISTINCT FROM
     (OLD.business_id,OLD.supplier_id,OLD.branch_id,OLD.medicine_id,OLD.purchase_rate,OLD.tax_percent,OLD.effective_from,OLD.created_by,OLD.created_at) THEN
    RAISE EXCEPTION 'Supplier rate values are immutable; only close the effective period';
  END IF;
  IF NEW.effective_to IS NULL OR NEW.effective_to<OLD.effective_from OR NEW.active=TRUE THEN
    RAISE EXCEPTION 'A supplier rate can only be closed with a valid effective-to date';
  END IF;
  RETURN NEW;
END;
$pr471_rate_guard$;
DROP TRIGGER IF EXISTS trg_pr471_supplier_rate_immutable ON pharmacy_supplier_rates;
CREATE TRIGGER trg_pr471_supplier_rate_immutable
BEFORE UPDATE OR DELETE ON pharmacy_supplier_rates
FOR EACH ROW EXECUTE FUNCTION pharmacy_pr471_reject_supplier_rate_mutation();

-- Current rate changes are represented by new immutable rows. This history table records the event.
CREATE TABLE IF NOT EXISTS pharmacy_supplier_rate_history (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  supplier_id BIGINT NOT NULL,
  branch_id BIGINT NOT NULL REFERENCES branches(id),
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  supplier_rate_id BIGINT NOT NULL REFERENCES pharmacy_supplier_rates(id),
  event_type VARCHAR(20) NOT NULL CHECK(event_type IN ('CREATED','SUPERSEDED')),
  purchase_rate NUMERIC(14,4) NOT NULL,
  tax_percent NUMERIC(5,2) NOT NULL,
  effective_from DATE NOT NULL,
  recorded_by UUID REFERENCES app_users(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id),
  FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id)
);
CREATE INDEX IF NOT EXISTS ix_pr471_supplier_rate_events
  ON pharmacy_supplier_rate_history(business_id,supplier_id,branch_id,medicine_id,recorded_at DESC);

CREATE OR REPLACE FUNCTION pharmacy_pr471_reject_supplier_rate_history_mutation()
RETURNS trigger LANGUAGE plpgsql AS $pr471_rate_history_guard$
BEGIN
  RAISE EXCEPTION 'Supplier rate history is append-only';
END;
$pr471_rate_history_guard$;
DROP TRIGGER IF EXISTS trg_pr471_supplier_rate_history_immutable ON pharmacy_supplier_rate_history;
CREATE TRIGGER trg_pr471_supplier_rate_history_immutable
BEFORE UPDATE OR DELETE ON pharmacy_supplier_rate_history
FOR EACH ROW EXECUTE FUNCTION pharmacy_pr471_reject_supplier_rate_history_mutation();

-- Existing opening_balance values are transferred once to the existing supplier ledger.
-- Positive opening balances are supplier credits; negative balances are supplier debits.
INSERT INTO pharmacy_supplier_ledger(supplier_id,transaction_type,reference_type,reference_id,debit,credit,balance_after,notes)
SELECT s.id,'OPENING','PR471_OPENING_BALANCE',s.id,
       CASE WHEN s.opening_balance<0 THEN abs(s.opening_balance) ELSE 0 END,
       CASE WHEN s.opening_balance>0 THEN s.opening_balance ELSE 0 END,
       s.opening_balance,'PR471 opening balance migration'
FROM pharmacy_suppliers s
WHERE s.business_id IS NOT NULL
  AND s.opening_balance<>0
  AND NOT EXISTS (
    SELECT 1 FROM pharmacy_supplier_ledger l
    WHERE l.supplier_id=s.id AND l.transaction_type='OPENING'
      AND l.reference_type='PR471_OPENING_BALANCE' AND l.reference_id=s.id
  );

-- Supplier identity is tenant/business scoped; branch activation and rates have their own policies.
ALTER TABLE pharmacy_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_suppliers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr471_supplier_master_select ON pharmacy_suppliers;
CREATE POLICY pr471_supplier_master_select ON pharmacy_suppliers FOR SELECT
USING (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND EXISTS (
    SELECT 1 FROM pharmacy_supplier_branches sb
    WHERE sb.business_id=pharmacy_suppliers.business_id
      AND sb.supplier_id=pharmacy_suppliers.id
      AND sb.branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
      AND sb.active=TRUE
  )
);
DROP POLICY IF EXISTS pr471_supplier_master_write ON pharmacy_suppliers;
CREATE POLICY pr471_supplier_master_write ON pharmacy_suppliers FOR ALL
USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
       AND current_setting('dlm.active_branch_can_operate',TRUE)='true')
WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
       AND current_setting('dlm.active_branch_can_operate',TRUE)='true');

-- Business-wide and branch-scoped RLS policies use the existing two-context model.
DO $pr471_rls$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'pharmacy_supplier_branches','pharmacy_supplier_documents',
    'pharmacy_supplier_catalogue','pharmacy_supplier_rates','pharmacy_supplier_rate_history'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_supplier_business_select ON %I',t);
    EXECUTE format(
      'CREATE POLICY pr471_supplier_business_select ON %I FOR SELECT USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT)',
      t);
  END LOOP;
END
$pr471_rls$;

DROP POLICY IF EXISTS pr471_supplier_branch_write ON pharmacy_supplier_branches;
CREATE POLICY pr471_supplier_branch_write ON pharmacy_supplier_branches
FOR ALL
USING (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_operate',TRUE)='true'
)
WITH CHECK (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_operate',TRUE)='true'
);

DROP POLICY IF EXISTS pr471_supplier_document_write ON pharmacy_supplier_documents;
CREATE POLICY pr471_supplier_document_write ON pharmacy_supplier_documents
FOR ALL
USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT)
WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);

DROP POLICY IF EXISTS pr471_supplier_catalogue_write ON pharmacy_supplier_catalogue;
CREATE POLICY pr471_supplier_catalogue_write ON pharmacy_supplier_catalogue
FOR ALL
USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT)
WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);

DROP POLICY IF EXISTS pr471_supplier_business_select ON pharmacy_supplier_rates;
CREATE POLICY pr471_supplier_rate_select ON pharmacy_supplier_rates FOR SELECT
USING (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_view',TRUE)='true'
);
DROP POLICY IF EXISTS pr471_supplier_business_select ON pharmacy_supplier_rate_history;
CREATE POLICY pr471_supplier_rate_history_select ON pharmacy_supplier_rate_history FOR SELECT
USING (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_view',TRUE)='true'
);

DROP POLICY IF EXISTS pr471_supplier_rate_write ON pharmacy_supplier_rates;
CREATE POLICY pr471_supplier_rate_write ON pharmacy_supplier_rates
FOR ALL
USING (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_operate',TRUE)='true'
)
WITH CHECK (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_operate',TRUE)='true'
);

DROP POLICY IF EXISTS pr471_supplier_rate_history_write ON pharmacy_supplier_rate_history;
CREATE POLICY pr471_supplier_rate_history_write ON pharmacy_supplier_rate_history
FOR INSERT
WITH CHECK (
  business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT
  AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT
  AND current_setting('dlm.active_branch_can_operate',TRUE)='true'
);

INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR471_SUPPLIER_MASTER_F134_F155','APPLIED')
ON CONFLICT(version) DO NOTHING;

COMMIT;
