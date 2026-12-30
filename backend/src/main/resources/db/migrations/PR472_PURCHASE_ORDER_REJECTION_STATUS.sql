-- Preserve rejection as a distinct purchase-order lifecycle outcome.
-- Existing cancelled rows remain cancelled; only future rejected decisions use REJECTED.
ALTER TABLE pharmacy_purchase_orders
 DROP CONSTRAINT IF EXISTS pharmacy_purchase_orders_status_check;
ALTER TABLE pharmacy_purchase_orders
 ADD CONSTRAINT pharmacy_purchase_orders_status_check
 CHECK (status IN ('DRAFT','PENDING_APPROVAL','APPROVED','PARTIALLY_RECEIVED','RECEIVED','CANCELLED','REJECTED'));
