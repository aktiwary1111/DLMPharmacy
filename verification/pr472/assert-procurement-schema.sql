DO $pr472$
DECLARE t TEXT;
BEGIN
 FOREACH t IN ARRAY ARRAY[
  'pharmacy_purchase_requisitions','pharmacy_purchase_requisition_lines',
  'pharmacy_purchase_orders','pharmacy_purchase_order_lines',
  'pharmacy_goods_receipts','pharmacy_goods_receipt_lines',
  'pharmacy_supplier_schemes','pharmacy_supplier_payment_vouchers',
  'pharmacy_supplier_payment_invoice_allocations','pharmacy_grn_number_counters','pharmacy_procurement_attachments','pharmacy_procurement_audit'
 ] LOOP
  IF to_regclass('public.'||t) IS NULL THEN RAISE EXCEPTION 'PR472 missing required table: %',t; END IF;
 END LOOP;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_invoices' AND column_name='goods_receipt_id')
 THEN RAISE EXCEPTION 'PR472 invoice-to-GRN linkage missing'; END IF;
 IF EXISTS(SELECT 1 FROM pharmacy_stock_batches WHERE quantity_on_hand<>0)
 THEN RAISE EXCEPTION 'PR472 migration must not create or change stock'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE relname='pharmacy_purchase_orders' AND relrowsecurity)
 THEN RAISE EXCEPTION 'PR472 purchase order row-level security is not enabled'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_stock_batches' AND column_name='branch_id' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'PR472 stock batch branch attribution is missing or nullable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_sales' AND column_name='business_id' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'PR472 sales business attribution is missing or nullable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_sales' AND column_name='branch_id' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'PR472 sales branch attribution is missing or nullable'; END IF;
 IF EXISTS(SELECT 1 FROM pharmacy_stock_batches) OR EXISTS(SELECT 1 FROM pharmacy_sales)
 THEN RAISE EXCEPTION 'PR472 clean-install verification expected no opening stock batches or historical sales'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE relname='pharmacy_sales' AND relrowsecurity)
 THEN RAISE EXCEPTION 'PR472 sales row-level security is not enabled'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE relname='pharmacy_stock_batches' AND relrowsecurity)
 THEN RAISE EXCEPTION 'PR472 stock batch row-level security is not enabled'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_requisition_lines' AND column_name='system_expected_demand')
 THEN RAISE EXCEPTION 'PR472 immutable system demand snapshot is missing'; END IF;
END $pr472$;
