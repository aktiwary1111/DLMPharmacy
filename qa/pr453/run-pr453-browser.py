from pathlib import Path
import json, asyncio
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr453_work/source/frontend')
css=[]
for f in ['ApplicationCore.css','Pharmacy.css','core/ApplicationShell.css','Inventory/Inventory.css','StockAlerts/StockAlerts.css']:
    css.append((root/f).read_text())
js=(root/'StockAlerts/StockAlerts.js').read_text()
header='''<header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><div class="dlm-brand-logo" style="display:grid;place-items:center;color:#078b83;font-size:28px">✿</div><div class="dlm-brand-copy"><strong>DLM Pharmacy</strong><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></div></div><nav class="dlm-main-nav"><div class="dlm-nav-item">⌂<span>Dashboard</span></div><div class="dlm-nav-item">▤<span>Medicine Master</span></div><div class="dlm-nav-item">♟<span>Suppliers</span></div><div class="dlm-nav-item">●<span>Customers</span></div><div class="dlm-nav-item">₹<span>Billing</span></div><div class="dlm-nav-item">▧<span>Accounting</span></div><div class="dlm-nav-item">▤<span>Reports</span></div><div class="dlm-nav-item active">▣<span>Stock</span></div><div class="dlm-nav-item">⇧<span>Purchases</span></div><div class="dlm-nav-item">⚙<span>Administration</span></div></nav><div class="dlm-header-tools"><div class="dlm-account-block"><button class="dlm-account-button"><span class="user-avatar">S</span><span class="user-copy"><b>Super Admin</b><small>SUPER ADMIN</small></span><span class="user-chevron">⌄</span></button></div></div></div></header>'''
html='''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'''+ '\n'.join(css)+'''html,body{height:100%;margin:0;overflow:hidden}body{font-family:Arial,sans-serif}.dlm-header-row{grid-template-columns:minmax(0,22%) minmax(0,1fr) 110px}.dlm-brand-logo{border-radius:16px}.dlm-nav-item{display:flex;flex-direction:column;align-items:center;justify-content:center}.dlm-nav-item span{font-size:inherit}.reference-check{position:absolute;left:-10000px;top:0;width:1000px} </style></head><body>'''+header+'''<div class="app-shell dlm-shell"><main><div id="app"></div><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><script>window.fetch=async()=>({ok:true,status:200,json:async()=>({lowStock:[],nearExpiry:[],expired:[]})});</script><script>'''+js+'''</script><script>window.addEventListener('DOMContentLoaded',async()=>{try{await window.DLMStockAlerts.openLanding();const r=document.createElement('div');r.className='reference-check pharmacy-module-page pharmacy-inventory';r.innerHTML='<div class=\"landing-pagination\"><span>Showing 0 records</span><div><button class=\"btn secondary\">‹</button><span>1 / 1</span><button class=\"btn secondary\">›</button><label>Rows <select><option>10</option></select></label></div></div>';document.querySelector('#app').append(r)}catch(e){window.__err=String(e)}});</script></body></html>'''
Path('/mnt/data/pr453_work/pr453-browser-test.html').write_text(html)
async def main():
    results=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        for w,h in [(1796,829),(1366,768),(1024,768),(768,1024),(480,900)]:
            page=await browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
            errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
            await page.set_content(html,wait_until='domcontentloaded'); await page.wait_for_timeout(250)
            m=await page.evaluate('''()=>{
              const q=s=>document.querySelector(s), rect=e=>{let r=e.getBoundingClientRect();return {x:+r.x.toFixed(2),y:+r.y.toFixed(2),width:+r.width.toFixed(2),height:+r.height.toFixed(2),right:+r.right.toFixed(2),bottom:+r.bottom.toFixed(2)}};
              const a=q('#app .landing-pagination'), b=q('.reference-check .landing-pagination'), ac=a.querySelector('div'),bc=b.querySelector('div'), as=a.querySelector('select'),bs=b.querySelector('select'), af=q('.application-footer');
              const cs=e=>{let s=getComputedStyle(e);return {height:s.height,minHeight:s.minHeight,maxHeight:s.maxHeight,padding:s.padding,fontSize:s.fontSize,gap:s.gap,borderTop:s.borderTop,bg:s.backgroundColor}};
              return {stockPagination:rect(a),referencePagination:rect(b),stockControls:rect(ac),referenceControls:rect(bc),stockSelect:rect(as),referenceSelect:rect(bs),footer:rect(af),stockStyle:cs(a),referenceStyle:cs(b),stockButton:cs(ac.querySelector('button')),referenceButton:cs(bc.querySelector('button')),stockLabel:cs(ac.querySelector('label')),referenceLabel:cs(bc.querySelector('label')),stockSelectStyle:cs(as),referenceSelectStyle:cs(bs),docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,rows:as.value};
            }''')
            # Verify visual parity on shared properties and viewport containment/footer ordering.
            parity=(m['stockStyle']==m['referenceStyle'] and m['stockButton']==m['referenceButton'] and m['stockLabel']==m['referenceLabel'] and m['stockSelectStyle']==m['referenceSelectStyle'])
            bounds=m['stockControls']['right']<=w+0.5 and m['stockControls']['bottom']<=m['footer']['y']+0.5 and m['docWidth']<=w
            results.append({'viewport':f'{w}x{h}','parity':parity,'bounds':bounds,'runtimeErrors':errs,**m})
            if w==1796: await page.screenshot(path='/mnt/data/pr453_work/PR453-StockAlerts-FullPage-Desktop.png',full_page=True)
            if w==480: await page.screenshot(path='/mnt/data/pr453_work/PR453-StockAlerts-FullPage-Mobile.png',full_page=True)
            await page.close()
        await browser.close()
    Path('/mnt/data/pr453_work/browser-results.json').write_text(json.dumps(results,indent=2))
    print(json.dumps([{k:r[k] for k in ['viewport','parity','bounds','runtimeErrors','stockPagination','referencePagination','stockControls','referenceControls','stockSelect','referenceSelect','footer','docWidth','viewportWidth']} for r in results],indent=2))
    assert all(r['parity'] and r['bounds'] and not r['runtimeErrors'] for r in results)
asyncio.run(main())
