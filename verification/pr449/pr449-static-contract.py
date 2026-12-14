from pathlib import Path
root = Path(__file__).resolve().parents[2]
front = (root / 'frontend/Inventory/Inventory.css').read_text()
back = (root / 'backend/src/main/resources/static/Inventory/Inventory.css').read_text()
checks = {
    'toolbar has compact 38px minimum row': 'min-height:38px;margin:0;padding:3px 6px' in front,
    'register title uses compact readable typography': 'font-size:13px;line-height:1.1;font-weight:800' in front,
    'record count uses compact secondary typography': 'font-size:10px;line-height:1.1;white-space:nowrap' in front,
    'search input reduced to 30px': 'height:30px!important;min-height:30px!important;max-height:30px!important' in front,
    'expiry select reduced to 30px': 'width:164px;height:30px!important;min-height:30px!important;max-height:30px!important' in front,
    'toolbar buttons reduced to 30px': 'height:30px;min-height:30px;padding:0 10px' in front,
    'toolbar buttons have explicit visible borders': 'border:1px solid #aebfd0!important' in front,
    'search input has explicit visible border and focus state': 'border:1px solid #b7c8d8!important' in front and '.pharmacy-search input:focus' in front,
    'table workspace and minimum width retained': 'overflow-x:auto;overflow-y:hidden' in front and '.pharmacy-inventory .pharmacy-table-wrap{min-width:1120px}' in front,
    'pagination remains bottom pinned': 'margin:auto 0 0' in front,
    'frontend/backend CSS byte-identical': front == back,
}
for name, ok in checks.items(): print(('PASS' if ok else 'FAIL') + ' — ' + name)
print(f'RESULT: {sum(checks.values())}/{len(checks)} checks passed')
if not all(checks.values()): raise SystemExit(1)
