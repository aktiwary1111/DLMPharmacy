from pathlib import Path
root=Path(__file__).resolve().parents[1]
js=(root/'frontend/Reports/Reports.js').read_text()
ctrl=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReportsController.java').read_text()
checks={
 'sales return report uses dedicated read-only endpoint':"/reports/sales-returns" in js and '@GetMapping("/sales-returns")' in ctrl,
 'global stock ledger report uses dedicated endpoint':"/reports/stock-ledger" in js and '@GetMapping("/stock-ledger")' in ctrl,
 'supplier payment report uses dedicated endpoint':"/reports/supplier-payments" in js and '@GetMapping("/supplier-payments")' in ctrl,
 'audit trail report uses dedicated endpoint':"/reports/audit-trail" in js and '@GetMapping("/audit-trail")' in ctrl,
 'posted sales tax line endpoint is available':"@GetMapping(\"/sales-tax-lines\")" in ctrl,
 'posted purchase tax line report is wired to its endpoint':"get('/reports/purchase-tax-lines')" in js and '@GetMapping(\"/purchase-tax-lines\")' in ctrl,
 'date filters are applied before export':'inRange(x.transaction_at,from,to)' in js and 'inRange(x.return_date,from,to)' in js,
 'CSV export remains enabled for populated datasets':'exportBtn.onclick=()=>csv(' in js,
 'GST portal JSON remains setup-required':"['gstr1json','GSTR-1 JSON Export'" in js and "'planned'" in js[js.index("['gstr1json'"):js.index("['gstr3b'")],
 'P&L remains setup-required':"['pnl','Profit & Loss'" in js and "'planned'" in js[js.index("['pnl'"):js.index("['margin'")],
 'frontend/backend Reports JS parity':(root/'frontend/Reports/Reports.js').read_bytes()==(root/'backend/src/main/resources/static/Reports/Reports.js').read_bytes(),
 'frontend/backend Reports CSS parity':(root/'frontend/Reports/Reports.css').read_bytes()==(root/'backend/src/main/resources/static/Reports/Reports.css').read_bytes(),
}
failed=[]
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+name); failed += [] if ok else [name]
print(f'RESULT: {len(checks)-len(failed)}/{len(checks)} checks passed')
raise SystemExit(bool(failed))
