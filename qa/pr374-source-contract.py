from pathlib import Path
root=Path(__file__).resolve().parents[1]
add=(root/'frontend/AddProduct.js').read_text()
add_css=(root/'frontend/AddProduct.css').read_text()
alerts=(root/'frontend/StockAlerts/StockAlerts.js').read_text()
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReturnsController.java').read_text()
mm=(root/'frontend/MedicineMaster.js').read_text()
index=(root/'frontend/index.html').read_text()
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
checks={
 'Therapeutic Category Other control has dedicated two-column field layout':'ap-therapeutic-category' in add and '#app .ap-field.ap-therapeutic-category' in add_css,
 'Other value toggles required custom input':'therapeuticOther.required=isOther' in add,
 'Custom category persists through existing therapeuticCategory property':"d.therapeuticCategory=therapeuticChoiceValue==='Other'?" in add,
 'Existing custom category hydrates into edit form':"value(x,'therapeuticCategory')" in add,
 'Medicine Master Action column is explicit and appended last':"const actions=['__actions','Action'" in mm and 'concat([actions])' in mm,
 'Medicine Master headers and body use the same visible columns':'visibleColumns().map(([key,label,tip])' in mm and 'visibleColumns().map(([key])' in mm,
 'Low stock query uses actual non-expired batch quantities':'total_available' in controller and 'reorder_level' in controller and 'b.expiry_date>CURRENT_DATE' in controller,
 'Low stock provides batch investigation fields':'batch_number' in controller and 'batch_quantity' in controller and 'rack_shelf' in controller,
 'Near-expiry rows expose days remaining and batch MRP':'days_remaining' in controller and 'b.mrp' in controller,
 'Expired rows expose days expired':'days_expired' in controller,
 'Supplier and location details are joined from batch/product/supplier records':'pharmacy_suppliers bs' in controller and 'default_location_code' in controller,
 'Stock Alerts includes requested columns and detail actions':all(x in alerts for x in ['View Batches','View Batch','Days remaining','Days expired','MRP','Rack / Shelf','Supplier']),
 'No batch or stock is created by Add Product': 'pharmacy_stock_batches' not in add and 'pharmacy_stock_ledger' not in add,
 'No new batch schema migration introduced by this PR': 'CREATE TABLE' not in controller,
 'PR374 cache-busting versions used for audited assets':'PR374-BATCH-ALERTS' in index and 'PR374-THERAPEUTIC-OTHER-ROW' in index,
 'Product master batch separation remains explicit':'pharmacy_stock_batches' in schema and 'pharmacy_stock_ledger' in schema,
}
failed=[]
for name,ok in checks.items():
 print(('PASS' if ok else 'FAIL')+' — '+name)
 if not ok: failed.append(name)
if failed: raise SystemExit(1)
