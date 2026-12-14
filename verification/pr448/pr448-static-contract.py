from pathlib import Path
root = Path(__file__).resolve().parents[2]
front = (root / 'frontend/Inventory/Inventory.css').read_text()
back = (root / 'backend/src/main/resources/static/Inventory/Inventory.css').read_text()
checks = {
    'summary strip has no horizontal inset': 'gap:0;margin:0;padding:0;min-width:0;width:100%;' in front,
    'register panel has no horizontal inset': 'margin:0!important;padding:0!important;' in front,
    'four equal summary cards retained': 'grid-template-columns:repeat(4,minmax(0,1fr))' in front,
    'responsive two-column cards retained': '@media(max-width:820px)' in front and 'grid-template-columns:repeat(2,minmax(0,1fr))' in front,
    'register workspace permits horizontal scroll': 'overflow-x:auto;overflow-y:hidden' in front,
    'table wrapper minimum width prevents column squeeze': '.pharmacy-inventory .pharmacy-table-wrap{min-width:1120px}' in front,
    '36px controls retained': 'height:36px!important;min-height:36px!important;max-height:36px!important' in front and 'height:36px;min-height:36px' in front,
    'pagination remains bottom pinned': 'margin:auto 0 0' in front,
    'frontend/backend CSS byte-identical': front == back,
}
for name, ok in checks.items(): print(('PASS' if ok else 'FAIL') + ' — ' + name)
print(f'RESULT: {sum(checks.values())}/{len(checks)} checks passed')
if not all(checks.values()): raise SystemExit(1)
