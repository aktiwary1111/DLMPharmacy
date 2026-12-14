import asyncio,json,os
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
STATIC=ROOT/'backend/src/main/resources/static'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  async def api(route):
   path=urlparse(route.request.url).path
   if path.endswith('/profile'): data={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif path.endswith('/inventory/alerts'): data={'lowStock':[{'medicine_name':'Para','sku':'SKU1','quantity_on_hand':2,'reorder_level':10}],'nearExpiry':[{'medicine_name':'Para','batch_number':'B1','expiry_date':'2027-01-01','quantity_on_hand':5}],'expired':[]}
   elif path.endswith('/purchase-returns'): data=[{'id':1,'return_number':'RET-001','supplier_invoice_number':'INV-001','supplier_name':'Alpha Pharma','return_date':'2026-12-02','reason':'Damaged','total_amount':25,'status':'POSTED'}]
   elif path.endswith('/purchases'): data=[{'id':1,'supplier_invoice_number':'INV-001','supplier_name':'Alpha Pharma','intake_status':'POSTED'}]
   elif path.endswith('/purchases/1'): data={'id':1,'lines':[{'id':4,'medicine_name':'Para','batch_number':'B1','expiry_date':'2027-01-01','quantity':5,'free_quantity':0}]}
   else: data=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  async def static(route):
   rel=urlparse(route.request.url).path.lstrip('/');f=STATIC/rel
   if f.is_file(): await route.fulfill(status=200,body=f.read_bytes())
   else: await route.fulfill(status=404,body='missing '+rel)
  await page.route('http://app.local/**',static);await page.route('http://app.local/api/**',api)
  await page.set_content('<base href="http://app.local/">'+(STATIC/'index.html').read_text(),wait_until='networkidle');await page.wait_for_timeout(250)
  await page.evaluate("window.go('stockAlerts')");await page.locator('#alertHeading').wait_for()
  assert await page.locator('.alert-toolbar-row').count()==1
  assert await page.locator('.alert-toolbar-row .alert-tabs button').count()==3
  assert await page.locator('.alert-toolbar-row #clearAlertFilters').count()==1
  assert await page.locator('.alert-toolbar-row #alertColumnsButton').count()==1
  assert await page.locator('.alert-selected-title').text_content()=='Low stock'
  await page.locator('[data-alert-tab=near]').click();assert await page.locator('.alert-selected-title').text_content()=='Near expiry'
  await page.locator('[data-alert-tab=expired]').click();assert await page.locator('.alert-selected-title').text_content()=='Expired'; await page.screenshot(path=str(ROOT/'qa/evidence/pr360-stock-alerts.png'))
  for n in ['10','15','20']:
   await page.locator('#alertPageSize').select_option(n);assert await page.locator('.alert-table-wrap tbody tr').count()==int(n)
  # The desktop toolbar must remain a single row.
  boxes=await page.locator('.alert-tabs').bounding_box();tools=await page.locator('.alert-column-tools').bounding_box();assert abs((boxes['y']+boxes['height']/2)-(tools['y']+tools['height']/2))<2,(boxes,tools)
  await page.evaluate("window.go('purchaseReturns')");await page.locator('#returnPageSize').wait_for()
  assert await page.locator('#app h1').text_content()=='Purchase Returns'
  assert await page.locator('.pharmacy-purchaseReturns .eyebrow').count()==0
  assert await page.locator('.pharmacy-purchaseReturns .page-head .muted').count()==0; await page.screenshot(path=str(ROOT/'qa/evidence/pr360-purchase-returns.png'))
  for n in ['10','15','20']:
   await page.locator('#returnPageSize').select_option(n);assert await page.locator('.return-filter-table tbody tr').count()==int(n)
  await page.locator('#returnSearch').fill('notfound');assert await page.locator('#returnCount').text_content()=='0 returns'
  await page.locator('#clearReturnFilters').click();assert await page.locator('#returnCount').text_content()=='1 return'
  await page.locator('#returnColumnsButton').click();assert await page.locator('#returnColumnsMenu input').count()==7
  await page.locator('[data-return-filter=supplier_name]').click();await page.locator('.return-filter-pop input').fill('Alpha');await page.locator('.return-filter-pop [data-apply]').click();assert await page.locator('#returnCount').text_content()=='1 return'
  await page.locator('#newPurchaseReturn').click();await page.locator('#returnPurchase').wait_for();assert await page.locator('[data-return-line]').count()==1
  assert not errors,errors
  print('PASS Stock Alerts one-line toolbar, active label, page sizes and Purchase Returns layout, search, filters, columns, and new-return workflow. No browser errors.')
  await browser.close()
asyncio.run(main())
