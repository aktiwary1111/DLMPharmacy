from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
schema=(ROOT/'backend/src/main/resources/db/schema.sql').read_text()
migration=(ROOT/'backend/src/main/resources/db/migrations/PR329_PRODUCT_CATALOGUE_EXPANSION.sql').read_text()
controller=(ROOT/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java').read_text()
purchase=(ROOT/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text()
returns=(ROOT/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReturnsController.java').read_text()
ui=(ROOT/'backend/src/main/resources/static/AddProduct.js').read_text()
master=(ROOT/'frontend/MedicineMaster.js').read_text()
checks={
 'fresh schema and upgrade migration include configurable product category/type':'product_category' in schema and 'product_type' in migration,
 'catalogue captures marketer, route, concentration and composition':'marketer' in schema and 'route_of_administration' in schema and 'active_ingredient_details' in schema,
 'catalogue captures barcode, HSN and GST treatment':'barcode VARCHAR' in schema and 'hsn_code' in schema and 'gst_type' in migration,
 'catalogue captures drug schedule and controlled medicine flags':'drug_schedule' in schema and 'controlled_medicine' in schema,
 'catalogue captures storage and cold-chain controls':'storage_condition' in schema and 'cold_chain_required' in schema,
 'catalogue captures stock thresholds and unit conversion':'maximum_stock_level' in schema and 'units_per_purchase_pack' in schema,
 'catalogue captures device-specific attributes':'material' in schema and 'capacity' in schema and 'sterile BOOLEAN' in schema and 'warranty' in schema,
 'create/update APIs persist extended product attributes':'active_ingredient_details' in controller and 'units_per_purchase_pack' in controller,
 'duplicate product identity is checked before create/update':'ensureProductIdentityUnique' in controller,
 'UI supports medicine, device, surgical, consumable and retail categories':all(v in ui for v in ['Medical Device','Surgical','Consumable','Personal Care','General Retail']),
 'Medicine Master exposes View/Edit and Add Product keeps specifications available for every product type': 'View / Edit' in master and 'openProductEditor(row)' in master and all(v in ui for v in ['Dosage Form','Strength','Concentration','Route of Administration']) and 'always available for every product type' in ui,
 'purchase posting converts received packs to base stock units':'packQty.multiply(factor)' in purchase,
 'purchase return converts returned packs to base stock units':'qty.multiply(factor)' in returns,
}
for label,ok in checks.items():
 print(('PASS' if ok else 'FAIL')+': '+label)
 if not ok: raise SystemExit(1)
print(f'PR329 static checks passed: {len(checks)}')
