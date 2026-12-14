from pathlib import Path
from playwright.sync_api import sync_playwright
import json
html_path=Path('/mnt/data/pr448_work/pr448-validation.html')
html=html_path.read_text()
for href in ['frontend/ApplicationCore.css','frontend/Pharmacy.css','frontend/core/ApplicationShell.css','frontend/Inventory/Inventory.css']:
    css=Path('/mnt/data/pr448_work/source')/href
    html=html.replace(f'<link rel="stylesheet" href="file:///mnt/data/pr448_work/source/{href}">', '<style>'+css.read_text()+'</style>')
js=Path('/mnt/data/pr448_work/source/frontend/Inventory/Inventory.js').read_text()
html=html.replace('<script src="file:///mnt/data/pr448_work/source/frontend/Inventory/Inventory.js"></script>', '<script>'+js+'</script>')
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1774,'height':889}, device_scale_factor=1)
    page.set_content(html, wait_until='load')
    page.wait_for_timeout(700)
    # validate 1774: cards/table full-width, toolbar controls remain 36px, table no horizontal overflow
    base=page.evaluate('''() => {
      const q=s=>document.querySelector(s), r=e=>{const x=e.getBoundingClientRect();return {left:x.left,right:x.right,width:x.width,top:x.top,bottom:x.bottom,height:x.height}};
      return {cards:r(q('.inventory-kpi-strip')), firstCard:r(q('.inventory-kpi')), panel:r(q('.landing-table-panel')), tableArea:r(q('.inventory-table-area')), table:r(q('.inventory-table')), search:r(q('.inventory-filter-row input')), expiry:r(q('.inventory-expiry-control select')), buttons:[...qAll('.inventory-column-tools>.btn')].map(r), pagination:r(q('.landing-pagination')), footer:r(q('.application-footer')), cardCount:qAll('.inventory-kpi').length, labels:[...qAll('.inventory-kpi-label')].map(x=>x.textContent.trim()), scrollWidth:q('.inventory-table-area').scrollWidth, clientWidth:q('.inventory-table-area').clientWidth}; function qAll(s){return [...document.querySelectorAll(s)]}
    }''')
    results.append({'viewport':'1774x889','metrics':base})
    # widths test at 1366,1024,768 and 480: verify full-width card bounds and horizontal scroll only below table min-width
    for w,h in [(1366,768),(1024,768),(768,1024),(480,900)]:
        page.set_viewport_size({'width':w,'height':h}); page.wait_for_timeout(150)
        m=page.evaluate('''() => {const r=e=>{const x=e.getBoundingClientRect();return {left:x.left,right:x.right,width:x.width}};const a=document.querySelector('.inventory-table-area');const c=document.querySelector('.inventory-kpi-strip');return {cards:r(c),panel:r(document.querySelector('.landing-table-panel')),area:r(a),scrollWidth:a.scrollWidth,clientWidth:a.clientWidth,scrollable:a.scrollWidth>a.clientWidth,columns:document.querySelectorAll('.inventory-table col').length}}''')
        results.append({'viewport':f'{w}x{h}','metrics':m})
    # check pagination pinned and control heights at desktop
    page.set_viewport_size({'width':1774,'height':889}); page.wait_for_timeout(150)
    final=page.evaluate('''() => {const r=e=>{const x=e.getBoundingClientRect();return {top:x.top,bottom:x.bottom,height:x.height,left:x.left,right:x.right}};const q=s=>document.querySelector(s);return {pagination:r(q('.landing-pagination')),footer:r(q('.application-footer')),controls:[q('.inventory-filter-row input'),q('.inventory-expiry-control select'),...qAll('.inventory-column-tools>.btn')].map(r),rows:[...qAll('.inventory-table tbody tr')].length};function qAll(s){return [...document.querySelectorAll(s)]} }''')
    results.append({'final':final})
    Path('/mnt/data/pr448_work/validation-results.json').write_text(json.dumps(results,indent=2))
    page.screenshot(path='/mnt/data/pr448_work/PR448-Inventory-Validation.png', full_page=False)
    browser.close()
print(json.dumps(results,indent=2))
