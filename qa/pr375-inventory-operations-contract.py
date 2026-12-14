from pathlib import Path
root=Path(__file__).resolve().parents[1]
checks={
 'opening endpoints':'/opening-stock' in (root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInventoryControlController.java').read_text(),
 'blocked endpoints':'/blocked-stock' in (root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInventoryControlController.java').read_text(),
 'opening ledger movement':"'OPENING_BALANCE','OPENING_STOCK'" in (root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInventoryControlController.java').read_text(),
 'blocked stock excluded from billing':'blocked_quantity' in (root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyOperationsController.java').read_text(),
 'schema opening table':'CREATE TABLE IF NOT EXISTS pharmacy_opening_stock_entries' in (root/'backend/src/main/resources/db/schema.sql').read_text(),
 'schema block table':'CREATE TABLE IF NOT EXISTS pharmacy_stock_blocks' in (root/'backend/src/main/resources/db/schema.sql').read_text(),
 'opening route':'openingStock:()=>window.DLMInventoryOps.openOpening()' in (root/'frontend/core/ApplicationRouter.js').read_text(),
 'blocked route':'blockedStock:()=>window.DLMInventoryOps.openBlocked()' in (root/'frontend/core/ApplicationRouter.js').read_text(),
 'module loaded':'/InventoryOperations/InventoryOperations.js' in (root/'frontend/index.html').read_text(),
 'static parity JS':(root/'frontend/InventoryOperations/InventoryOperations.js').read_bytes()==(root/'backend/src/main/resources/static/InventoryOperations/InventoryOperations.js').read_bytes(),
 'static parity CSS':(root/'frontend/InventoryOperations/InventoryOperations.css').read_bytes()==(root/'backend/src/main/resources/static/InventoryOperations/InventoryOperations.css').read_bytes(),
}
for k,v in checks.items(): print(('PASS' if v else 'FAIL')+' '+k)
if not all(checks.values()): raise SystemExit(1)
