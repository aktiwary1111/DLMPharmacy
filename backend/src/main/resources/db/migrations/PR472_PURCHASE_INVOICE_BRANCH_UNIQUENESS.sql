-- PR472 follow-up: enforce supplier invoice number uniqueness within business/branch.
-- Legacy invoices without a branch remain untouched; new branch-scoped invoices are protected
-- against concurrent duplicate submissions at the database boundary.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr472_purchase_invoice_supplier_branch_number
 ON pharmacy_purchase_invoices(business_id,branch_id,supplier_id,LOWER(supplier_invoice_number))
 WHERE business_id IS NOT NULL AND branch_id IS NOT NULL;
COMMIT;
