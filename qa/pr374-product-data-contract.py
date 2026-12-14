import re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
ui=(root/'frontend/AddProduct.js').read_text(); controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java').read_text();schema=(root/'backend/src/main/resources/db/schema.sql').read_text();purchase=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text();billing=(root/'frontend/Billing/PharmacyBillForm.js').read_text();
match=re.search(r'const db=\{([^}]+)\};',ui);assert match
pairs=re.findall(r"(\w+):'([a-z_]+)'",match.group(1));assert len(pairs)>=45,len(pairs)
for js,sql in pairs:
 assert re.search(r'\b'+re.escape(sql)+r'\b',schema),f'{js}->{sql} missing from schema'
 assert f'"{js}"' in controller or js=='active',f'{js} missing from backend create/update mapping'
# Verify both create and update statements retain the same catalogue fields.
create=controller[controller.index('@PostMapping("/medicines")'):controller.index('@PutMapping("/medicines/{id}")')]
update=controller[controller.index('@PutMapping("/medicines/{id}")'):controller.index('private String generateMedicineSku')]
for js,sql in pairs:
 assert sql in update and (sql in create or js=='active'),f'{sql} missing from create/update SQL'
for token in ['medicine_catalogue_ingredients','medicine_catalogue_identifiers','medicine_catalogue_packages','medicine_product_image_gallery']:
 assert token in schema and token in controller,token
assert 'DELETE FROM medicine_catalogue_identifiers WHERE catalogue_id=? AND source_system=\'LOCAL\'' in controller
assert 'DELETE FROM medicine_catalogue_ingredients WHERE catalogue_id=? AND source_system=\'LOCAL\'' in controller
assert 'medicine_product_image_gallery' in controller and 'image_bytes' in controller
assert 'pharmacy_stock_batches' not in ui and 'pharmacy_stock_ledger' not in ui
assert 'medicine_catalogue_identifiers' in controller and 'barcode_values' in controller
assert 'barcode_values' in billing and 'split(/\\s+/)' in billing
assert 'pharmacy_purchase_lines' in purchase and 'medicine_id' in purchase
assert "VALUES(?,?,?,?,'DRAFT'" in purchase and "'PURCHASE_RECEIPT'" in purchase
print(f'PASS {len(pairs)} Add Product UI fields map to database columns and backend create/update persistence')
print('PASS structured ingredients, barcode identifiers, package mappings and multi-image gallery have persistence/retrieval endpoints')
print('PASS Add Product does not create batch/stock rows; purchase draft and Goods Receipt retain separate stock lifecycle')
print('PASS Billing product lookup accepts structured barcode values from the catalogue')
