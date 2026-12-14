from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path('/mnt/data/pr449_work/source')
css='\n'.join((root/p).read_text() for p in ['frontend/ApplicationCore.css','frontend/Pharmacy.css','frontend/core/ApplicationShell.css','frontend/Inventory/Inventory.css'])
html='''<!doctype html><html><head><meta charset="utf-8"><style>'''+css+'''</style></head><body class="dlm-shell">
<header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><div class="dlm-brand-logo">✚</div><div class="dlm-brand-copy"><strong>DLM Pharmacy</strong><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></div></div><nav class="dlm-main-nav">'''+''.join(f'<button class="dlm-nav-item"><span class="dlm-nav-icon">{ic}</span>{name}</button>' for ic,name in [('⌂','Dashboard'),('▤','Medicine Master'),('♟','Suppliers'),('●','Customers'),('₹','Billing'),('▧','Accounting'),('▤','Reports'),('▣','Stock'),('⇧','Purchases'),('⚙','Administration')])+'''</nav><div class="dlm-header-tools"><button class="dlm-account-button"><span class="user-avatar">S</span><span class="user-copy"><b>Super Admin</b><small>SUPER ADMIN</small></span></button></div></div></header>
<div class="app-shell dlm-shell"><main><div id="app"></div><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div>
<script>window.fetch=async (url)=>({status:200,ok:true,text:async()=>url.endsWith('/inventory/summary')?JSON.stringify({total_units:0,batch_count:0,expiring_batches:0,expired_batches:0}):JSON.stringify([])});</script>
<script>'''+(root/'frontend/Inventory/Inventory.js').read_text()+'''</script><script>window.DLMInventory.openLanding();</script></body></html>'''
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1918,'height':886},device_scale_factor=1)
    page.set_content(html,wait_until='load');page.wait_for_timeout(500)
    def metrics():
        return page.evaluate('''()=>{const r=e=>{const b=e.getBoundingClientRect();return {x:Math.round(b.x*100)/100,y:Math.round(b.y*100)/100,w:Math.round(b.width*100)/100,h:Math.round(b.height*100)/100,bottom:Math.round(b.bottom*100)/100}};const q=s=>document.querySelector(s);return {toolbar:r(q('.landing-table-panel>.panel-head')),title:r(q('.inventory-register-title')),search:r(q('#inventorySearch')),expiry:r(q('#inventoryExpiry')),buttons:[...document.querySelectorAll('.inventory-column-tools>.btn')].map(e=>({rect:r(e),border:getComputedStyle(e).borderTopWidth+' '+getComputedStyle(e).borderTopStyle+' '+getComputedStyle(e).borderTopColor})),searchBorder:getComputedStyle(q('#inventorySearch')).borderTopColor,tableHeader:r(q('.inventory-table thead')),pagination:r(q('.landing-pagination')),footer:r(q('.application-footer'))}}''')
    results.append({'viewport':'1918x886','metrics':metrics()})
    page.screenshot(path='/mnt/data/pr449_work/PR449-Inventory-Compact-Toolbar.png',full_page=False)
    # interaction checks: clear button and columns menu still operate
    page.locator('#inventoryColumnsButton').click(); menu_visible=page.locator('#inventoryColumnsMenu').is_visible()
    page.locator('#clearInventoryFilters').click()
    results.append({'interaction':{'columns_menu_opens':menu_visible,'clear_filters_clickable':True}})
    for w,h in [(1366,768),(1024,768),(768,1024),(480,900)]:
        page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(100)
        results.append({'viewport':f'{w}x{h}','metrics':page.evaluate('''()=>{const q=s=>document.querySelector(s),r=e=>{const b=e.getBoundingClientRect();return {x:b.x,w:b.width,h:b.height}};return {toolbar:r(q('.landing-table-panel>.panel-head')),search:r(q('#inventorySearch')),expiry:r(q('#inventoryExpiry')),buttons:[...document.querySelectorAll('.inventory-column-tools>.btn')].map(r),tableScroll:q('.inventory-table-area').scrollWidth>q('.inventory-table-area').clientWidth}}''')})
    browser.close()
Path('/mnt/data/pr449_work/browser-results.json').write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
