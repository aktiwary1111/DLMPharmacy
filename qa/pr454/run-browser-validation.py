from pathlib import Path
import asyncio, json, base64
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr454_impl/source/frontend')
core=(root/'ApplicationCore.css').read_text(); pharm=(root/'Pharmacy.css').read_text(); shell=(root/'core/ApplicationShell.css').read_text()
logo=base64.b64encode((root/'dlm-leaf-logo.png').read_bytes()).decode()
header=f'''<header class="approved-header dlm-header"><div class="dlm-header-row"><button class="dlm-brand" type="button"><img class="dlm-brand-logo" src="data:image/png;base64,{logo}" alt="DLM Pharmacy"><span class="dlm-brand-copy"><strong>DLM Pharmacy</strong><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></span></button><nav class="dlm-main-nav"><button class="dlm-nav-item"><span class="dlm-nav-icon">⌂</span>Dashboard</button><button class="dlm-nav-item"><span class="dlm-nav-icon">▤</span>Medicine Master</button><button class="dlm-nav-item"><span class="dlm-nav-icon">♟</span>Suppliers</button><button class="dlm-nav-item"><span class="dlm-nav-icon">●</span>Customers</button><button class="dlm-nav-item"><span class="dlm-nav-icon">₹</span>Billing</button><button class="dlm-nav-item"><span class="dlm-nav-icon">▧</span>Accounting</button><button class="dlm-nav-item"><span class="dlm-nav-icon">▤</span>Reports</button><button class="dlm-nav-item active"><span class="dlm-nav-icon">▣</span>Stock</button><button class="dlm-nav-item"><span class="dlm-nav-icon">⇧</span>Purchases</button><button class="dlm-nav-item"><span class="dlm-nav-icon">⚙</span>Administration</button></nav><div class="dlm-header-tools"><div class="dlm-account-block"><button class="dlm-account-button"><span class="user-avatar">S</span><span class="user-copy"><b>Super Admin</b><small>SUPER ADMIN</small></span></button></div></div></div></header>'''
footer='<footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer>'
async def run():
 results=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  modules=[
   ('OpeningStock','OpeningStock/OpeningStock.js','OpeningStock/OpeningStock.css',"if(url.endsWith('/opening-stock'))data=[];if(url.endsWith('/medicines'))data=[{id:1,medicine_name:'Paracetamol 500 mg',sku:'MED-001'}];"),
   ('BlockedStock','BlockedStock/BlockedStock.js','BlockedStock/BlockedStock.css',"if(url.endsWith('/blocked-stock')&&method==='GET')data=[];if(url.endsWith('/inventory/available-batches'))data=[{batch_id:1,medicine_name:'Paracetamol 500 mg',batch_number:'B-001',saleable_quantity:100}];")]
  for module,jsrel,cssrel,fixture in modules:
   js=(root/jsrel).read_text(); css=(root/cssrel).read_text()
   html=f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{core}\n{pharm}\n{shell}\n{css}</style></head><body>{header}<div class="app-shell dlm-shell"><main><div id="app"></div>{footer}</main></div><script>
   window.toast=(m,bad)=>{{window.__toast={{message:m,bad}}}};window.__requests=[];
   window.fetch=async(input,opts={{}})=>{{const url=String(input),method=opts.method||'GET';window.__requests.push({{url,method,body:opts.body||null}});let data=null;
   if(url.endsWith('/opening-stock')&&method==='POST')data={{id:99}};if(url.includes('/opening-stock/')&&method==='GET')data={{lines:[]}};if(url.endsWith('/blocked-stock')&&method==='POST')data={{id:2}};{fixture}
   return {{ok:true,status:200,text:async()=>JSON.stringify(data)}}}};
   </script><script>{js}</script><script>window.DLM{module}.openLanding();</script></body></html>'''
   for w,h in [(1800,900),(1366,768),(768,1024),(480,900)]:
    page=await browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    await page.set_content(html,wait_until='domcontentloaded');await page.wait_for_selector('#newOS' if module=='OpeningStock' else '#newBlock',timeout=5000)
    await page.locator('#newOS' if module=='OpeningStock' else '#newBlock').click();await page.wait_for_selector('.os-form-page' if module=='OpeningStock' else '.bs-form-page')
    metrics=await page.evaluate('''() => {const r=document.querySelector('#app > div'),h=r.querySelector('header'),main=r.querySelector('main'),section=r.querySelector('section'),actions=r.querySelector('footer');const b=e=>{const x=e.getBoundingClientRect();return {left:x.left,right:x.right,top:x.top,bottom:x.bottom,width:x.width,height:x.height}};return {root:b(r),header:b(h),main:b(main),section:b(section),actions:b(actions),documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth}}''')
    if w==1800: await page.screenshot(path=f'/mnt/data/pr454_impl/{module}-Desktop.png',full_page=True)
    if w==480: await page.screenshot(path=f'/mnt/data/pr454_impl/{module}-Mobile.png',full_page=True)
    if module=='OpeningStock':
     row=page.locator('#osLines .os-batch-row')
     initial=await row.count()==1
     await page.locator('#add').click();added=await row.count()==2
     await page.locator('#osLines [data-k="medicineId"]').first.select_option('1')
     await page.locator('#osLines [data-k="batchNumber"]').first.fill('B-001')
     await page.locator('#osLines [data-k="expiryDate"]').first.fill('2027-12-31')
     await page.locator('#osLines [data-k="quantity"]').first.fill('10')
     await page.locator('#osLines [data-del="1"]').click();removed=await row.count()==1
     await page.locator('#save').click();await page.wait_for_selector('text=Opening Stock Review',timeout=5000)
     post=await page.evaluate("window.__requests.find(x=>x.method==='POST'&&x.url.endsWith('/opening-stock'))")
     workflow=initial and added and removed and bool(post) and len(json.loads(post['body'])['lines'])==1
    else:
     fields=all([await page.locator('#batch').count()==1,await page.locator('#qty').count()==1,await page.locator('#reason').count()==1,await page.locator('#remarks').count()==1])
     await page.locator('#batch').select_option('1');await page.locator('#qty').fill('5');await page.locator('#reason').select_option(label='Quality Hold');await page.locator('#saveBlock').click();await page.wait_for_timeout(150)
     post=await page.evaluate("window.__requests.find(x=>x.method==='POST'&&x.url.endsWith('/blocked-stock'))")
     workflow=fields and bool(post) and json.loads(post['body'])['batchId']==1 and json.loads(post['body'])['quantity']==5
    passed=not errors and workflow and metrics['documentWidth']<=w and metrics['section']['right']<=w+1 and metrics['actions']['bottom']<=metrics['root']['bottom']+1
    results.append({'module':module,'viewport':f'{w}x{h}','passed':passed,'workflow_checks':workflow,'runtime_errors':errors,'metrics':metrics})
    await page.close()
  await browser.close()
 Path('/mnt/data/pr454_impl/browser-results.json').write_text(json.dumps(results,indent=2))
 print(json.dumps(results,indent=2))
asyncio.run(run())
