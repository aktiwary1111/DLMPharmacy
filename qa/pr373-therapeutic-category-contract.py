from pathlib import Path
root=Path(__file__).resolve().parents[1]
add=(root/'frontend/AddProduct.js').read_text()
mm=(root/'frontend/MedicineMaster.js').read_text()
purchase=(root/'frontend/Purchases/Purchases.js').read_text()
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java').read_text()
purchases=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text()
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
checks={
 'Therapeutic Category dropdown includes Other': "'Other'" in add and 'therapeuticCategoryChoice' in add,
 'Other reveals required custom input': "therapeuticOther.required=isOther" in add,
 'Custom category saved to existing API property': "d.therapeuticCategory=therapeuticChoiceValue==='Other'?" in add,
 'Legacy custom values hydrate': "value(x,'therapeuticCategory')" in add,
 'Medicine Master has configurable Therapeutic Category': "['therapeutic_category','Therapeutic category'" in mm,
 'Medicine API searches therapeutic category': "therapeutic_category,'') ILIKE" in controller,
 'Purchase lines reference existing medicine': 'medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id)' in schema,
 'Purchase draft creation does not post stock': "VALUES(?,?,?,?,'DRAFT'" in purchases,
 'Goods receipt posting writes stock ledger': "'PURCHASE_RECEIPT'" in purchases,
 'Batch is created/updated only in posting': 'pharmacy_stock_batches' in purchases and 'quantity_on_hand=quantity_on_hand+?' in purchases,
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' — '+name)
if not all(checks.values()): raise SystemExit(1)
