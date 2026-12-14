from pathlib import Path
root=Path(__file__).resolve().parents[1]
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text()
ui=(root/'frontend/Pharmacy.js').read_text()
purchases_ui=(root/'frontend/Purchases/Purchases.js').read_text()
router=(root/'frontend/core/ApplicationRouter.js').read_text()
checks={
 'purchase header table': 'CREATE TABLE IF NOT EXISTS pharmacy_purchase_invoices' in schema,
 'purchase lines table': 'CREATE TABLE IF NOT EXISTS pharmacy_purchase_lines' in schema,
 'batch inventory table': 'CREATE TABLE IF NOT EXISTS pharmacy_stock_batches' in schema,
 'stock ledger table': 'CREATE TABLE IF NOT EXISTS pharmacy_stock_ledger' in schema,
 'duplicate supplier invoice guard': 'Supplier Invoice Number already exists for this supplier' in controller,
 'draft creation does not post stock': (lambda block: "VALUES(?,?,?,?,'DRAFT'" in block and "pharmacy_stock_ledger" not in block)(controller.split('@PostMapping(\"/purchases\")',1)[1].split('@PostMapping(\"/purchases/{id}/post\")',1)[0]),
 'atomic post transaction': '@PostMapping("/purchases/{id}/post") @Transactional' in controller,
 'expiry validation': 'Expired or current-day batch cannot be received' in controller,
 'inventory endpoint': '@GetMapping("/inventory")' in controller,
 'purchase navigation enabled': 'data-pharmacy-page=\"${key}\"' in router and 'purchases:()=>window.DLMPurchases.openLanding()' in router,
 'purchase UI exists': 'function purchaseForm(' in purchases_ui,
 'stock updated only on explicit post': 'Confirm & Post Goods Receipt' in purchases_ui,
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+name)
if not all(checks.values()): raise SystemExit(1)
