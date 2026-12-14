from pathlib import Path
root=Path(__file__).resolve().parents[1]
checks=[]
def check(name,condition):
 checks.append((name,bool(condition)))
for module,cls in [('OpeningStock','pharmacy-opening-stock'),('BlockedStock','pharmacy-blocked-stock')]:
 front=root/f'frontend/{module}/{module}'
 back=root/f'backend/src/main/resources/static/{module}/{module}'
 js=front.with_suffix('.js').read_text();css=front.with_suffix('.css').read_text()
 check(f'{module}: Inventory-style landing structure', 'inventory-kpi-strip' in js and 'inventory-table-area' in js and 'landing-pagination' in js)
 check(f'{module}: global search, filters, sort and columns', 'inventory-filter-pop' in js and 'data-${kind}-sort' in js and 'data-${kind}-filter' in js and 'ColumnsButton' in js)
 check(f'{module}: form workflow retained', ('osForm' in js and 'osDetail' in js) if module=='OpeningStock' else ('blockForm' in js and 'closeStockForm' in js))
 check(f'{module}: page-scoped CSS', '.'+cls in css and '.inventory-kpi' in css and '.inventory-table' in css)
 check(f'{module}: frontend/backend JS parity', js==back.with_suffix('.js').read_text())
 check(f'{module}: frontend/backend CSS parity', css==back.with_suffix('.css').read_text())
 check(f'{module}: independent page implementation', 'window.DLM'+module in js and 'window.DLMInventory' not in js)
print(f'{sum(ok for _,ok in checks)}/{len(checks)} checks passed')
for name,ok in checks: print(('PASS' if ok else 'FAIL')+' '+name)
raise SystemExit(0 if all(ok for _,ok in checks) else 1)
