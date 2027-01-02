DO $pr472_req$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_invoices' AND column_name='supplier_declared_grand_total' AND data_type='numeric')
 THEN RAISE EXCEPTION 'PR472 supplier-declared invoice total column is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_invoices' AND column_name='round_off_amount' AND data_type='numeric')
 THEN RAISE EXCEPTION 'PR472 explicit supplier invoice round-off column is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_order_lines' AND column_name='discount_amount' AND data_type='numeric' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'B11 purchase-order line manual discount amount column is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_lines' AND column_name='discount_amount' AND data_type='numeric' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'B11 supplier invoice line manual discount amount column is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='pharmacy_purchase_orders'::regclass AND conname='pharmacy_purchase_orders_status_check' AND pg_get_constraintdef(oid) LIKE '%RETURNED%')
 THEN RAISE EXCEPTION 'F-167-F186 PO RETURNED lifecycle status is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_grn_cold_chain_releases' AND column_name='observed_excursion_minutes' AND data_type='numeric')
 THEN RAISE EXCEPTION 'F-201 structured cold-chain excursion evidence is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_goods_receipts' AND column_name='source_type')
 OR NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_goods_receipts' AND column_name='supplier_invoice_id')
 OR NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_goods_receipt_lines' AND column_name='supplier_invoice_line_id')
 THEN RAISE EXCEPTION 'PR472 explicit GRN source and invoice-line lineage columns are missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname='trg_pr472_validate_grn_line_source' AND NOT tgisinternal)
 THEN RAISE EXCEPTION 'PR472 GRN source-line consistency trigger is missing'; END IF;
 IF to_regclass('public.pharmacy_purchase_requisitions') IS NULL OR to_regclass('public.pharmacy_purchase_requisition_lines') IS NULL
 THEN RAISE EXCEPTION 'F-156-F166 requisition tables are missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_requisition_lines' AND column_name='system_expected_demand')
 THEN RAISE EXCEPTION 'F-156-F166 system demand snapshot is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_requisition_lines' AND column_name='demand_calculated_at')
 THEN RAISE EXCEPTION 'F-156-F166 demand calculation timestamp is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_requisitions' AND column_name='revision_number')
 THEN RAISE EXCEPTION 'F-156-F166 requisition revision tracking is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE relname='pharmacy_stock_batches' AND relrowsecurity AND relforcerowsecurity)
 THEN RAISE EXCEPTION 'F-156-F166 branch stock RLS/FORCE RLS is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE relname='pharmacy_sales' AND relrowsecurity AND relforcerowsecurity)
 THEN RAISE EXCEPTION 'F-156-F166 branch sales RLS/FORCE RLS is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_stock_batches' AND column_name='branch_id' AND is_nullable='NO')
 OR NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_stock_batches' AND column_name='business_id' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'F-156-F166 stock batch business/branch attribution is missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_sales' AND column_name='branch_id' AND is_nullable='NO')
 OR NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_sales' AND column_name='business_id' AND is_nullable='NO')
 THEN RAISE EXCEPTION 'F-156-F166 sales business/branch attribution is missing'; END IF;
 IF EXISTS(SELECT 1 FROM pharmacy_stock_batches) OR EXISTS(SELECT 1 FROM pharmacy_sales)
 THEN RAISE EXCEPTION 'F-156-F166 clean-install check expected no legacy stock batches or sales'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_indexes WHERE indexname='uq_f225_purchase_invoice_supplier_number_year')
 OR EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='pharmacy_purchase_invoices'::regclass AND contype='u' AND pg_get_constraintdef(oid) ILIKE '%supplier_invoice_number%')
 THEN RAISE EXCEPTION 'F-225 supplier invoice number must be unique per supplier and financial year, excluding cancelled invoices'; END IF;
 IF NOT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pharmacy_purchase_invoices' AND column_name='payable_amount' AND is_generated='ALWAYS')
 THEN RAISE EXCEPTION 'F-223 payable amount after supplier claim is missing'; END IF;
END $pr472_req$;
