from pathlib import Path
import asyncio,json,subprocess,hashlib,zipfile,os,re
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr454_impl/source')
core=(root/'frontend/ApplicationCore.css').read_text()
pharm=(root/'frontend/Pharmacy.css').read_text()
shell=(root/'frontend/core/ApplicationShell.css').read_text()
header='''<header class="approved-header dlm-header"><div style="height:100%;display:flex;align-items:center;padding:0 18px;color:#fff;font-weight:800;font-size:22px">🌿 DLM Pharmacy <nav style="margin-left:auto;font-size:12px">Dashboard　Medicine Master　Suppliers　Customers　Billing　Accounting　Reports　Stock　Purchases　Administration</nav></div></header>'''
footer='<footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer>'
async def main():
 results=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for module,jsfile,cssfile,api_script in [
   ('OpeningStock','OpeningStock/OpeningStock.js','OpeningStock/OpeningStock.css',"""if(url.endsWith('/opening-stock'))data=[];if(url.endsWith('/medicines'))data=[{id:1,medicine_name:'Paracetamol 500 mg',sku:'MED-001'}];"""),
   ('BlockedStock','BlockedStock/BlockedStock.js','BlockedStock/BlockedStock.css',"""if(url.endsWith('/blocked-stock'))data=[];if(url.endsWith('/inventory/available-batches'))data=[{batch_id:1,medicine_name:'Paracetamol 500 mg',batch_number:'B-001',saleable_quantity:100}];""")]:
   js=(root/'frontend'/jsfile).read_text(); css=(root/'frontend'/cssfile).read_text()
   html=f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{core}\n{pharm}\n{shell}\n{css}</style></head><body>{header}<div class="app-shell dlm-shell"><main><div id="app"></div>{footer}</main></div><script>
   window.toast=(m,bad)=>{{window.__toast={{message:m,bad}}}};
   window.fetch=async(input,opts={{}})=>{{const url=String(input);let data=null;{api_script}return {{ok:true,status:200,text:async()=>JSON.stringify(data)}}}};
   </script><script>{js}</script><script>window.DLM{module}.openLanding();</script></body></html>'''
   for w,h in [(1800,900),(1366,768),(768,1024),(480,900)]:
    page=await browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    await page.set_content(html,wait_until='domcontentloaded');await page.wait_for_timeout(500)
    print(module,w,'errors',errors,'body', (await page.locator('#app').inner_text())[:500])
    await page.locator('#newOS' if module=='OpeningStock' else '#newBlock').click();await page.wait_for_timeout(100)
    if module=='OpeningStock':
     assert await page.locator('.os-form-page').count()==1
     assert await page.locator('#osLines .os-batch-row').count()==1
     await page.locator('#add').click(); assert await page.locator('#osLines .os-batch-row').count()==2
     await page.locator('#osLines [data-k="medicineId"]').first.select_option('1')
     await page.locator('#osLines [data-k="batchNumber"]').first.fill('B-001')
     await page.locator('#osLines [data-k="expiryDate"]').first.fill('2027-12-31')
     await page.locator('#osLines [data-k="quantity"]').first.fill('10')
     await page.locator('#osLines [data-del="1"]').click(); assert await page.locator('#osLines .os-batch-row').count()==1
     required=await page.locator('#osDate').count()==1 and await page.locator('#save').inner_text()=='Save Draft'
    else:
     assert await page.locator('.bs-form-page').count()==1
     required=all([await page.locator('#batch').count()==1,await page.locator('#qty').count()==1,await page.locator('#reason').count()==1,await page.locator('#remarks').count()==1,await page.locator('#saveBlock').inner_text()=='Confirm Block'])
    metrics=await page.evaluate('''() => {const root=document.querySelector('#app > div'),h=root.querySelector('header'),main=root.querySelector('main'),section=root.querySelector('section'),actions=root.querySelector('footer');const r=e=>{let x=e.getBoundingClientRect();return {x:x.x,y:x.y,w:x.width,h:x.height,right:x.right,bottom:x.bottom}};return {root:r(root),header:r(h),main:r(main),section:r(section),actions:r(actions),documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,heading:root.querySelector('h1')?.textContent,bodyClasses:[...root.classList]}}''')
    ok=not errors and required and metrics['documentWidth']<=w and metrics['section']['right']<=w+1 and metrics['actions']['bottom']<=metrics['root']['bottom']+1
    results.append({'module':module,'viewport':f'{w}x{h}','pass':ok,'runtime_errors':errors,'checks':required,'metrics':metrics})
    if w==1800:
     out=Path(f'/mnt/data/pr454_impl/{module}-Desktop.png');await page.screenshot(path=str(out),full_page=True)
    if w==480:
     out=Path(f'/mnt/data/pr454_impl/{module}-Mobile.png');await page.screenshot(path=str(out),full_page=True)
    await page.close()
  await browser.close()
 return results
res=asyncio.run(main())
Path('/mnt/data/pr454_impl/browser-results.json').write_text(json.dumps(res,indent=2))
print(json.dumps(res,indent=2))
