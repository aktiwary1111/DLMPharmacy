from pathlib import Path
root=Path(__file__).resolve().parents[1]
schema=(root/"backend/src/main/resources/db/schema.sql").read_text()
purchase=(root/"backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java").read_text()
returns=(root/"backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReturnsController.java").read_text()
returns_ui=(root/"frontend/PurchaseReturns/PurchaseReturns.js").read_text()
alerts_ui=(root/"frontend/StockAlerts/StockAlerts.js").read_text()
purchases_ui=(root/"frontend/Purchases/Purchases.js").read_text()
router=(root/"frontend/core/ApplicationRouter.js").read_text()
checks={
 "purchase invoice and line tables": "pharmacy_purchase_invoices" in schema and "pharmacy_purchase_lines" in schema,
 "batch inventory and stock ledger": "pharmacy_stock_batches" in schema and "pharmacy_stock_ledger" in schema,
 "supplier ledger": "pharmacy_supplier_ledger" in schema and "/suppliers/{id}/ledger" in returns,
 "purchase return header and lines": "pharmacy_purchase_returns" in schema and "pharmacy_purchase_return_lines" in schema,
 "purchase returns reduce batch stock": "quantity_on_hand=quantity_on_hand-?" in returns,
 "purchase return ledger entry": "PURCHASE_RETURN" in returns and "pharmacy_stock_ledger" in returns,
 "return quantity capped by received less returned": "purchased.subtract(already)" in returns,
 "expired stock alerts": "expiry_date<CURRENT_DATE" in returns,
 "near expiry alerts": "CURRENT_DATE+INTERVAL '90 days'" in returns,
 "low stock alerts": "reorder_level" in returns and "lowStock" in returns,
 "purchase returns UI route": "window.DLMPurchaseReturns={openLanding}" in returns_ui and "purchaseReturns:()=>window.DLMPurchaseReturns.openLanding()" in router,
 "stock alert UI route": "async function stockAlerts()" in alerts_ui and "stockAlerts:()=>window.DLMStockAlerts.openLanding()" in router,
 "purchase posting writes supplier ledger": "pharmacy_supplier_ledger" in purchase,
 "purchase UI module owns invoice posting": "function purchaseForm(" in purchases_ui and "Confirm & Post Goods Receipt" in purchases_ui,
}
for k,v in checks.items(): print(("PASS " if v else "FAIL ")+k)
if not all(checks.values()): raise SystemExit(1)
