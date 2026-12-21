-- PR471 loyalty foundation. Rates remain NULL and disabled until a business configures them.
BEGIN;
CREATE TABLE IF NOT EXISTS pharmacy_loyalty_settings (
  business_id BIGINT PRIMARY KEY REFERENCES businesses(id),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  earning_points_per_currency NUMERIC(12,4),
  redemption_value_per_point NUMERIC(12,4),
  maximum_redemption_percent NUMERIC(5,2),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by VARCHAR(120),
  CHECK (earning_points_per_currency IS NULL OR earning_points_per_currency>0),
  CHECK (redemption_value_per_point IS NULL OR redemption_value_per_point>0),
  CHECK (maximum_redemption_percent IS NULL OR maximum_redemption_percent BETWEEN 0 AND 100),
  CHECK (enabled=FALSE OR (earning_points_per_currency IS NOT NULL AND redemption_value_per_point IS NOT NULL AND maximum_redemption_percent IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS pharmacy_customer_loyalty_accounts (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  customer_id BIGINT NOT NULL,
  points_balance NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(points_balance>=0),
  lifetime_earned NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(lifetime_earned>=0),
  lifetime_redeemed NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(lifetime_redeemed>=0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id,customer_id),
  UNIQUE(business_id,id),
  FOREIGN KEY(business_id,customer_id) REFERENCES pharmacy_customers(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_customer_loyalty_ledger (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  branch_id BIGINT NOT NULL REFERENCES branches(id),
  account_id BIGINT NOT NULL,
  transaction_type VARCHAR(20) NOT NULL CHECK(transaction_type IN ('EARN','REDEEM','RETURN_REVERSAL','ADJUSTMENT')),
  reference_type VARCHAR(30) NOT NULL,
  reference_id BIGINT NOT NULL,
  points_delta NUMERIC(14,4) NOT NULL CHECK(points_delta<>0),
  balance_after NUMERIC(14,4) NOT NULL CHECK(balance_after>=0),
  notes VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(business_id,account_id) REFERENCES pharmacy_customer_loyalty_accounts(business_id,id),
  FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id),
  UNIQUE(business_id,transaction_type,reference_type,reference_id)
);
CREATE INDEX IF NOT EXISTS ix_pr471_loyalty_ledger_account ON pharmacy_customer_loyalty_ledger(business_id,account_id,created_at,id);
ALTER TABLE pharmacy_loyalty_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_loyalty_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_loyalty_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_loyalty_accounts FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_loyalty_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_loyalty_ledger FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pr471_loyalty_settings_select ON pharmacy_loyalty_settings;
CREATE POLICY pr471_loyalty_settings_select ON pharmacy_loyalty_settings FOR SELECT USING(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);
DROP POLICY IF EXISTS pr471_loyalty_settings_write ON pharmacy_loyalty_settings;
CREATE POLICY pr471_loyalty_settings_write ON pharmacy_loyalty_settings FOR ALL USING(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true') WITH CHECK(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
DROP POLICY IF EXISTS pr471_loyalty_account_select ON pharmacy_customer_loyalty_accounts;
CREATE POLICY pr471_loyalty_account_select ON pharmacy_customer_loyalty_accounts FOR SELECT USING(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);
DROP POLICY IF EXISTS pr471_loyalty_account_write ON pharmacy_customer_loyalty_accounts;
CREATE POLICY pr471_loyalty_account_write ON pharmacy_customer_loyalty_accounts FOR ALL USING(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true') WITH CHECK(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
DROP POLICY IF EXISTS pr471_loyalty_ledger_select ON pharmacy_customer_loyalty_ledger;
CREATE POLICY pr471_loyalty_ledger_select ON pharmacy_customer_loyalty_ledger FOR SELECT USING(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_view',TRUE)='true');
DROP POLICY IF EXISTS pr471_loyalty_ledger_insert ON pharmacy_customer_loyalty_ledger;
CREATE POLICY pr471_loyalty_ledger_insert ON pharmacy_customer_loyalty_ledger FOR INSERT WITH CHECK(business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
COMMIT;
