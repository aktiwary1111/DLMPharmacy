import asyncio,json,os
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]; STATIC=ROOT/'backend/src/main/resources/static'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1918,'height':897});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  async def api(route):
   path=urlparse(route.request.url).path
   if path.endswith('/profile'): data={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif path.endswith('/inventory/summary'): data={'total_units':8,'batch_count':4,'expiring_batches':2,'expired_batches':0}
   elif path.endswith('/inventory'): data=[{'medicine_id':1,'sku':'23456','medicine_name':'Paracetamol','generic_name':'para','batch_number':'12345','expiry_date':'2026-12-31','purchase_rate':100,'mrp':0,'quantity_on_hand':1,'reorder_level':0}]
   elif path.endswith('/purchases'): data=[]
   elif path.endswith('/purchase-returns'): data=[]
   else: data=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  async def static(route):
   rel=urlparse(route.request.url).path.lstrip('/');f=STATIC/rel
   if f.is_file(): await route.fulfill(status=200,body=f.read_bytes())
   else: await route.fulfill(status=404,body='missing '+rel)
  await page.route('http://app.local/**',static);await page.route('http://app.local/api/**',api)
  await page.set_content('<base href="http://app.local/">'+(STATIC/'index.html').read_text(),wait_until='domcontentloaded');await page.wait_for_timeout(250)
  await page.evaluate("window.go('inventory')");await page.locator('#inventoryPageSize').wait_for();await page.screenshot(path=str(ROOT/'qa/evidence/pr362-inventory-register-toolbar.png'))
  head=await page.locator('.pharmacy-inventory .panel-head').evaluate("e=>({h:e.getBoundingClientRect().height,children:[...e.children].map(x=>({text:x.textContent.trim(),y:x.getBoundingClientRect().y,h:x.getBoundingClientRect().height}))})")
  assert abs((head['children'][0]['y']+head['children'][0]['h']/2)-(head['children'][1]['y']+head['children'][1]['h']/2))<2,head
  assert abs((head['children'][0]['y']+head['children'][0]['h']/2)-(head['children'][2]['y']+head['children'][2]['h']/2))<2,head
  filterbar=await page.locator('.pharmacy-inventory .pharmacy-filterbar').evaluate("e=>({search:e.querySelector('.pharmacy-search input').getBoundingClientRect().y,expiry:e.querySelector('label:not(.pharmacy-search) select').getBoundingClientRect().y})")
  assert abs(filterbar['search']-filterbar['expiry'])<2,filterbar
  # Open Purchases by click, select a submenu item, and ensure the menu stays closed after route render.
  await page.locator('.dlm-pharmacy-purchases > summary').click()
  assert await page.locator('.dlm-pharmacy-purchases').evaluate("e=>e.open");await page.screenshot(path=str(ROOT/'qa/evidence/pr362-purchases-menu-open.png'))
  await page.locator('[data-pharmacy-page="purchaseReturns"]').click();await page.locator('#returnPageSize').wait_for()
  assert not await page.locator('.dlm-pharmacy-purchases').evaluate("e=>e.open")
  assert 'active' in (await page.locator('.dlm-pharmacy-purchases').get_attribute('class'))
  # Outside click dismisses menu; click-to-open remains available.
  await page.locator('.dlm-pharmacy-purchases > summary').click();assert await page.locator('.dlm-pharmacy-purchases').evaluate('e=>e.open')
  await page.locator('#app').click(position={'x':10,'y':10});assert not await page.locator('.dlm-pharmacy-purchases').evaluate('e=>e.open')
  # Administration and Purchases are mutually exclusive and both close on selection.
  await page.locator('.dlm-pharmacy-admin > summary').click();assert await page.locator('.dlm-pharmacy-admin').evaluate('e=>e.open')
  await page.locator('.dlm-pharmacy-purchases > summary').click();assert await page.locator('.dlm-pharmacy-purchases').evaluate('e=>e.open');assert not await page.locator('.dlm-pharmacy-admin').evaluate('e=>e.open')
  await page.locator('.dlm-pharmacy-admin > summary').click();assert await page.locator('.dlm-pharmacy-admin').evaluate('e=>e.open')
  await page.locator('[data-pharmacy-page="staff"]').click();await page.locator('.employee-module-page').wait_for(timeout=10000)
  assert not await page.locator('.dlm-pharmacy-admin').evaluate('e=>e.open')
  assert not errors,errors
  print('PASS Inventory register heading/actions stay in one row; search and expiry stay on one row; Purchases dropdown toggles by click, closes after submenu selection/outside click, and is exclusive with Administration.')
  await browser.close()
asyncio.run(main())
