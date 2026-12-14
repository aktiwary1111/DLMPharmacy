from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
front_css = ROOT / 'frontend/Inventory/Inventory.css'
front_js = ROOT / 'frontend/Inventory/Inventory.js'
back_css = ROOT / 'backend/src/main/resources/static/Inventory/Inventory.css'
back_js = ROOT / 'backend/src/main/resources/static/Inventory/Inventory.js'
css = front_css.read_text(encoding='utf-8')
js = front_js.read_text(encoding='utf-8')
checks = []
def check(name, condition):
    checks.append((name, bool(condition)))

check('four equal summary-card grid columns', 'grid-template-columns:repeat(4,minmax(0,1fr))' in css)
check('summary-card gutters removed', 'gap:0;margin:0;padding:0 10px;min-width:0;width:100%;' in css)
check('summary cards retain 48px height', 'height:48px;min-height:48px;' in css)
check('four distinct professional card backgrounds', all(x in css for x in ['#eef5ff', '#edf8f2', '#fff7e9', '#fff0f0']))
check('summary strip and register use matching horizontal inset', 'padding:0 10px' in css and 'padding:0 10px 0!important' in css)
check('register controls retain 36px input/select/button dimensions', 'height:36px!important;min-height:36px!important;max-height:36px!important' in css and '.inventory-column-tools>.btn{\n height:36px;min-height:36px;' in css)
check('table remains full-width fixed layout', '.inventory-table{width:100%;height:auto;min-width:0;table-layout:fixed;' in css)
check('all column labels retain full-label tooltip behavior', 'data-full-label' in js and '.inventory-th-label:hover::after' in css)
check('table uses defined proportional column widths', 'const widths={sku:8,medicine_name:13,generic_name:13,batch_number:9,expiry_date:9,purchase_rate:11,mrp:8,saleable_quantity:12,reorder_level:10,__details:7}' in js and '<colgroup>' in js)
check('table column widths normalize when columns are hidden', 'const totalWidth=defs.reduce' in js and 'toFixed(3)' in js)
check('outside-filter dismissal uses one pointerdown capture listener', js.count("document.addEventListener('pointerdown',dismissOutside,true);") == 1 and js.count("document.removeEventListener('pointerdown',dismissOutside,true);") == 1)
check('Escape dismissal remains implemented', "if(e.key==='Escape'){e.preventDefault();close()}" in js)
check('no duplicate click dismissal listener remains', "document.addEventListener('click',dismissOutside,true);" not in js)
check('table working area flexes to available workspace', 'flex:1 1 auto;min-width:0;min-height:0;overflow:hidden' in css)
check('pagination is explicitly bottom-pinned within the register', 'margin:auto 0 0;padding:1px 8px' in css)
check('record row height is calculated from working area and selected page size', 'rh=available/Math.max(1,pageSize)' in js)
check('frontend/backend CSS copies are byte-identical', front_css.read_bytes() == back_css.read_bytes())
check('frontend/backend JS copies are byte-identical', front_js.read_bytes() == back_js.read_bytes())

for name, ok in checks:
    print(('PASS' if ok else 'FAIL') + ' — ' + name)
print(f'RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed')
if not all(ok for _, ok in checks):
    raise SystemExit(1)
