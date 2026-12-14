from pathlib import Path
root=Path(__file__).resolve().parents[1]
ui=(root/'frontend/Purchases/Purchases.js').read_text()
css=(root/'frontend/Purchases/Purchases.css').read_text()
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text()
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
migration=(root/'backend/src/main/resources/db/migrations/PR320_ALLOW_INCOMPLETE_PURCHASE_DRAFT_LINES.sql').read_text()
checks={
 'purchase register uses per-column filter controls':'pharmacy-column-filter-table' in ui and 'data-purchase-filter' in ui,
 'purchase register removes global filter bar':'purchaseFrom' not in ui and 'purchaseStatus' not in ui,
 'purchase screens omit procurement eyebrow':"head('','New Purchase Invoice',''" in ui and "head('PURCHASES','Purchase Review'" in ui,
 'new purchase explanatory subtitle removed':'Record supplier invoice details and batch-wise medicine purchases.' not in ui,
 'draft form batch and expiry are optional':'<label>Batch *</label>' not in ui and '<label>Expiry *</label>' not in ui,
 'backend accepts blank batch and expiry on draft':'String expiryText=text(l,"expiryDate");Date expiry=expiryText.isBlank()?null' in controller,
 'posting requires batch and expiry':'Batch number is required before posting' in controller and 'Expiry date is required before posting' in controller,
 'fresh schema permits draft null batch and expiry':'batch_number VARCHAR(100),\n expiry_date DATE,' in schema,
 'existing database migration provided':'ALTER COLUMN batch_number DROP NOT NULL' in migration and 'ALTER COLUMN expiry_date DROP NOT NULL' in migration,
 'backend-served JS matches frontend':(root/'backend/src/main/resources/static/Purchases/Purchases.js').read_text()==ui,
 'backend-served CSS matches frontend':(root/'backend/src/main/resources/static/Purchases/Purchases.css').read_text()==css,
}
for k,v in checks.items(): print(('PASS ' if v else 'FAIL ')+k)
if not all(checks.values()): raise SystemExit(1)
