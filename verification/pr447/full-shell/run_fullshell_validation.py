from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path('/mnt/data/pr447_work/source/frontend')
html=Path('/mnt/data/pr447_work/preview/FullShell-Inventory-PR447-Validation.html').read_text()
for url,path in [
('file:///mnt/data/pr447_work/source/frontend/ApplicationCore.css',root/'ApplicationCore.css'),
('file:///mnt/data/pr447_work/source/frontend/Pharmacy.css',root/'Pharmacy.css'),
('file:///mnt/data/pr447_work/source/frontend/core/ApplicationShell.css',root/'core/ApplicationShell.css'),
('file:///mnt/data/pr447_work/source/frontend/Inventory/Inventory.css',root/'Inventory/Inventory.css')]:
    html=html.replace(f'<link rel="stylesheet" href="{url}">',f'<style>{path.read_text()}</style>')
js=(root/'Inventory/Inventory.js').read_text()
html=html.replace('<script src="file:///mnt/data/pr447_work/source/frontend/Inventory/Inventory.js"></script>',f'<script>{js}</script>')
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1774,'height':889}, device_scale_factor=1)
    page.set_content(html, wait_until='load')
    page.wait_for_selector('.landing-pagination')
    page.wait_for_timeout(250)
    for width,height in [(1774,889),(1366,768),(1024,768),(768,1024)]:
      page.set_viewport_size({'width':width,'height':height})
      page.wait_for_timeout(100)
      for size in (10,15,20):
        page.locator('#inventoryPageSize').select_option(str(size))
        page.wait_for_timeout(50)
        m=page.evaluate('''() => {const r=s=>{const e=document.querySelector(s),b=e.getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height,left:b.left,right:b.right}};const rows=[...document.querySelectorAll('.inventory-table tbody tr')];return {viewport:{w:innerWidth,h:innerHeight},app:r('#app'),frame:r('.pharmacy-inventory'),panel:r('.landing-table-panel'),tableArea:r('.inventory-table-area'),pagination:r('.landing-pagination'),footer:r('.application-footer'),rowCount:rows.length,rowHeights:rows.slice(0,3).map(x=>x.getBoundingClientRect().height),theadHeight:document.querySelector('.inventory-table thead').getBoundingClientRect().height,tableAreaHeight:document.querySelector('.inventory-table-area').getBoundingClientRect().height,selected:Number(document.querySelector('#inventoryPageSize').value)}}''')
        m['paginationFooterGap']=round(m['footer']['top']-m['pagination']['bottom'],2)
        m['paginationAtFooter']=abs(m['paginationFooterGap'])<=1.5
        m['rowFormulaExpected']=round((m['tableAreaHeight']-m['theadHeight'])/size,2)
        m['rowFormulaPassed']=all(abs(h-m['rowFormulaExpected'])<=1.5 for h in m['rowHeights'])
        results.append(m)
    page.set_viewport_size({'width':1774,'height':889})
    page.screenshot(path='/mnt/data/DLM-Inventory-PR447-FullShell-Validation.png',full_page=True)
    page.locator('#inventorySearch').fill('NO-MATCH')
    page.wait_for_timeout(100)
    empty=page.evaluate('''() => {const p=document.querySelector('.landing-pagination').getBoundingClientRect(),f=document.querySelector('.application-footer').getBoundingClientRect();return {paginationBottom:p.bottom,footerTop:f.top,gap:f.top-p.bottom,emptyRows:document.querySelectorAll('.inventory-table tbody tr').length}}''')
    browser.close()
print(json.dumps({'sizes':results,'emptyState':empty},indent=2))
