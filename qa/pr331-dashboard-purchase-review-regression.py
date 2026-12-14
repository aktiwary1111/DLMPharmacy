from pathlib import Path
root=Path(__file__).resolve().parents[1]
dashboard=(root/'frontend/Pharmacy.js').read_text(encoding='utf-8')
purchases=(root/'frontend/Purchases/Purchases.js').read_text(encoding='utf-8')
css=(root/'frontend/Purchases/Purchases.css').read_text(encoding='utf-8')
html=(root/'frontend/index.html').read_text(encoding='utf-8')
checks={
 'dashboard uses shared pharmacy page wrapper':'pharmacy-module-page pharmacy-dashboard' in dashboard,
 'dashboard retains four KPI cards':'Medicine SKUs' in dashboard and 'Active suppliers' in dashboard and 'Registered customers' in dashboard,
 'purchase review uses its independent page module':'pharmacy-module-page pharmacy-purchase-review' in purchases,
 'purchase review keeps invoice line fields':all(x in purchases for x in ["'Medicine','Batch','Expiry','Qty','Free','Rate','MRP','GST','Line total'"]),
 'purchase totals use aligned label/value layout':'purchase-summary' in purchases and '<span>Grand total</span>' in purchases,
 'responsive purchase form styling is present':'@media(max-width:520px)' in css and '.pharmacy-purchase-form .purchase-line' in css,
 'cache-busted independent purchase module':'/Purchases/Purchases.js?v=PR374-PURCHASES-STATIC-AUDIT' in html,
}
for label,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+label)
if not all(checks.values()): raise SystemExit(1)
