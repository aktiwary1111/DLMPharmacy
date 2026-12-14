from pathlib import Path
root=Path(__file__).resolve().parents[1]
checks=[]
def check(name,condition): checks.append((name,bool(condition)))
for side in ['frontend','backend/src/main/resources/static']:
 js=(root/side/'OpeningStock/OpeningStock.js').read_text()
 css=(root/side/'StockAlerts/StockAlerts.css').read_text()
 check(f'{side}: Opening Stock has only register-scoped sizeRows resize binding',js.count("window.addEventListener('resize',sizeRows,{passive:true})")==1)
 check(f'{side}: Opening Stock preserves original three KPI cards',__import__('re').findall(r'class=\"inventory-kpi(?:\s|\")',js).__len__()==3)
 check(f'{side}: Blocked Stock preserves original three KPI cards',len(__import__('re').findall(r'class=\"inventory-kpi(?:\s|\")',(root/side/'BlockedStock/BlockedStock.js').read_text()))==3)
 check(f'{side}: Opening Stock uses three equal KPI columns','grid-template-columns:repeat(3,minmax(0,1fr))' in (root/side/'OpeningStock/OpeningStock.css').read_text())
 check(f'{side}: Blocked Stock uses three equal KPI columns','grid-template-columns:repeat(3,minmax(0,1fr))' in (root/side/'BlockedStock/BlockedStock.css').read_text())
 check(f'{side}: Stock Alerts pagination uses horizontal flex row', '.pharmacy-stockAlerts .landing-pagination{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;' in css)
check('Blocked Stock frontend/backend JS parity',(root/'frontend/BlockedStock/BlockedStock.js').read_bytes()==(root/'backend/src/main/resources/static/BlockedStock/BlockedStock.js').read_bytes())
check('Opening Stock frontend/backend CSS parity',(root/'frontend/OpeningStock/OpeningStock.css').read_bytes()==(root/'backend/src/main/resources/static/OpeningStock/OpeningStock.css').read_bytes())
check('Blocked Stock frontend/backend CSS parity',(root/'frontend/BlockedStock/BlockedStock.css').read_bytes()==(root/'backend/src/main/resources/static/BlockedStock/BlockedStock.css').read_bytes())
check('Opening Stock frontend/backend JS parity',(root/'frontend/OpeningStock/OpeningStock.js').read_bytes()==(root/'backend/src/main/resources/static/OpeningStock/OpeningStock.js').read_bytes())
check('Stock Alerts frontend/backend CSS parity',(root/'frontend/StockAlerts/StockAlerts.css').read_bytes()==(root/'backend/src/main/resources/static/StockAlerts/StockAlerts.css').read_bytes())
for rel in ['frontend/index.html','backend/src/main/resources/static/index.html']:
 s=(root/rel).read_text()
 check(f'{rel}: PR451 cache versions', 'PR451-OPENINGSTOCK-RUNTIME-FIX' in s and 'PR451-THREE-KPI-CARDS' in s and 'PR451-STOCKALERTS-PAGINATION-FLEX' in s)
print(f'{sum(ok for _,ok in checks)}/{len(checks)} checks passed')
for name,ok in checks: print(('PASS' if ok else 'FAIL')+' '+name)
raise SystemExit(0 if all(ok for _,ok in checks) else 1)
