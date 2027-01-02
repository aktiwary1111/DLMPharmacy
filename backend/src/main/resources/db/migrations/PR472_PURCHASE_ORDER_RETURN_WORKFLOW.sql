-- Allow purchase-order approvers to return a pending PO for correction.
-- Existing PO rows and their statuses are preserved.
ALTER TABLE pharmacy_purchase_orders
 DROP CONSTRAINT IF EXISTS pharmacy_purchase_orders_status_check;
ALTER TABLE pharmacy_purchase_orders
 ADD CONSTRAINT pharmacy_purchase_orders_status_check
 CHECK (status IN ('DRAFT','PENDING_APPROVAL','APPROVED','PARTIALLY_RECEIVED','RECEIVED','CANCELLED','REJECTED','RETURNED'));
