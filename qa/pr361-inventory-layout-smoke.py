import asyncio,json,os
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]; STATIC=ROOT/'backend/src/main/resources/static'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  page=await b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  async def api(route):
   path=urlparse(route.request.url).path
   if path.endswith('/profile'): d={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif path.endswith('/inventory/summary'): d={'total_units':8,'batch_count':4,'expiring_batches':2,'expired_batches':0}
   elif path.endswith('/inventory'): d=[{'medicine_id':1,'sku':'23456','medicine_name':'Paracetamol','generic_name':'Para','batch_number':'B1','expiry_date':'2026-12-31','purchase_rate':100,'mrp':0,'quantity_on_hand':5,'reorder_level':0}]
   else:d=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
  async def static(route):
   f=STATIC/urlparse(route.request.url).path.lstrip('/')
   if f.is_file(): await route.fulfill(status=200,body=f.read_bytes())
   else: await route.fulfill(status=404,body='missing '+str(f))
  await page.route('http://app.local/**',static);await page.route('http://app.local/api/**',api)
  await page.set_content('<base href="http://app.local/">'+(STATIC/'index.html').read_text(),wait_until='domcontentloaded')
  await page.wait_for_timeout(300)
  print('go fn',await page.evaluate("typeof window.go"))
  await page.evaluate("window.go('inventory')")
  await page.locator('#inventoryPageSize').wait_for(timeout=10000)
  assert await page.locator('.inventory-kpi').count()==4
  assert await page.locator('.inventory-kpi strong').all_text_contents()==['8','4','2','0']
  pager=await page.locator('.pharmacy-inventory .landing-pagination').evaluate("e=>({h:e.getBoundingClientRect().height,css:getComputedStyle(e).height,wrap:getComputedStyle(e).flexWrap})")
  assert pager['h']<=29,pager
  for n in ['10','15','20']:
   await page.locator('#inventoryPageSize').select_option(n)
   assert await page.locator('.inventory-table tbody tr').count()==int(n)
   dims=await page.locator('.inventory-table-area').evaluate("w=>({h:w.clientHeight,head:w.querySelector('thead').offsetHeight,rh:parseFloat(getComputedStyle(w).getPropertyValue('--inventory-row-height')),row:w.querySelector('tbody tr').getBoundingClientRect().height})")
   assert abs(dims['rh']-(dims['h']-dims['head'])/int(n))<.2,(n,dims)
  await page.screenshot(path=str(ROOT/'qa/evidence/pr361-inventory-compact.png'))
  for w,h in [(1366,768),(800,900),(390,844)]:
   await page.set_viewport_size({'width':w,'height':h});await page.wait_for_timeout(100)
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  assert not errors,errors
  print('PASS Inventory compact KPI strip, 28px pagination, 10/15/20 row sizing, responsive widths; no browser errors')
  await b.close()
asyncio.run(main())
