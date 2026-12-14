-- PR375: opening balances and quantity-level stock blocking. Idempotent, additive migration.
CREATE TABLE IF NOT EXISTS pharmacy_opening_stock_entries (
 id BIGSERIAL PRIMARY KEY, entry_number VARCHAR(40) NOT NULL UNIQUE,
 status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','POSTED','CANCELLED')),
 opening_date DATE NOT NULL, notes VARCHAR(1000), created_by VARCHAR(120), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 posted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS pharmacy_opening_stock_lines (
 id BIGSERIAL PRIMARY KEY, entry_id BIGINT NOT NULL REFERENCES pharmacy_opening_stock_entries(id) ON DELETE CASCADE,
 medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id), batch_id BIGINT REFERENCES pharmacy_stock_batches(id),
 batch_number VARCHAR(100) NOT NULL, manufacturing_date DATE, expiry_date DATE NOT NULL,
 quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0), purchase_rate NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(purchase_rate>=0),
 mrp NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(mrp>=0), rack_shelf VARCHAR(100),
 UNIQUE(entry_id,medicine_id,batch_number,expiry_date)
);
CREATE TABLE IF NOT EXISTS pharmacy_stock_blocks (
 id BIGSERIAL PRIMARY KEY, block_number VARCHAR(40) NOT NULL UNIQUE,
 batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id),
 quantity_blocked NUMERIC(14,3) NOT NULL CHECK(quantity_blocked>0),
 quantity_released NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(quantity_released>=0),
 quantity_disposed NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(quantity_disposed>=0),
 reason VARCHAR(80) NOT NULL, remarks VARCHAR(1000), status VARCHAR(20) NOT NULL DEFAULT 'BLOCKED' CHECK(status IN ('BLOCKED','PARTIALLY_RELEASED','RELEASED','DISPOSED','PARTIALLY_DISPOSED')),
 blocked_by VARCHAR(120), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 closed_at TIMESTAMPTZ, CHECK(quantity_released+quantity_disposed<=quantity_blocked)
);
CREATE INDEX IF NOT EXISTS idx_stock_blocks_batch ON pharmacy_stock_blocks(batch_id,status);
CREATE INDEX IF NOT EXISTS idx_opening_stock_date ON pharmacy_opening_stock_entries(opening_date,status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_opening_stock_batch ON pharmacy_opening_stock_lines(medicine_id,batch_number,expiry_date);
ALTER TABLE pharmacy_stock_batches ADD COLUMN IF NOT EXISTS rack_shelf VARCHAR(100);
