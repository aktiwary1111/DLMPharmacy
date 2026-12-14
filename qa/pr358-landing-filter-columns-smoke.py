import asyncio, json, os
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]/'frontend'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  async def api(route):
   from urllib.parse import urlparse
   path=urlparse(route.request.url).path
   if path.endswith('/profile'): data={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif path.endswith('/suppliers'): data=[{'id':1,'supplier_code':'SUP-001','supplier_name':'Alpha Pharma','contact_person':'A','phone':'9999999999','email':'a@x.com','gstin':'GST1','drug_license_number':'DL1','active':True}]
   elif path.endswith('/inventory/summary'): data={'total_units':120,'batch_count':3,'expiring_batches':1,'expired_batches':0}
   elif path.endswith('/inventory/alerts'): data={'lowStock':[{'medicine_name':'Paracetamol','sku':'SKU1','quantity_on_hand':2,'reorder_level':10}], 'nearExpiry':[{'medicine_name':'Paracetamol','batch_number':'B1','expiry_date':'2027-01-01','quantity_on_hand':5}], 'expired':[{'medicine_name':'Paracetamol','batch_number':'B0','expiry_date':'2026-01-01','quantity_on_hand':2}]}
   elif path.endswith('/inventory'): data=[{'medicine_id':1,'sku':'SKU1','medicine_name':'Paracetamol','generic_name':'Paracetamol','batch_number':'B1','expiry_date':'2027-01-01','purchase_rate':10,'mrp':15,'quantity_on_hand':5,'reorder_level':10}]
   elif path.endswith('/medicines'): data=[{'id':1,'medicine_name':'Paracetamol','sku':'SKU1','generic_name':'Paracetamol','strength':'500 mg','pack_size':'10','gst_rate':5,'manufacturer':'Alpha Labs','brand_name':'Para'}]
   elif path.endswith('/purchases'): data=[{'id':1,'supplier_invoice_number':'INV-001','invoice_date':'2026-12-01','supplier_name':'Alpha Pharma','intake_status':'DRAFT','subtotal':100,'tax_total':5,'grand_total':105}]
   elif path.endswith('/purchases/1'): data={'id':1,'supplier_invoice_number':'INV-001','invoice_date':'2026-12-01','supplier_name':'Alpha Pharma','intake_status':'DRAFT','subtotal':100,'tax_total':5,'grand_total':105,'lines':[]}
   else: data=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  async def static(route):
   from urllib.parse import urlparse
   import mimetypes
   rel=urlparse(route.request.url).path.lstrip('/');f=ROOT.parent/'backend'/'src'/'main'/'resources'/'static'/rel
   if f.is_file(): await route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
   else: await route.fulfill(status=404,body='Missing '+rel)
  html=(ROOT.parent/'backend'/'src'/'main'/'resources'/'static'/'index.html').read_text()
  await page.route('http://app.local/**',static);await page.route('http://app.local/api/v1/pharmacy/**',api)
  await page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
  specs=[('Suppliers','suppliers','[data-supplier-filter]','#toggleSupplierColumns','#supplierColumnsMenu','[data-supplier-column]','SUP-001'),('Inventory','inventory','[data-inventory-filter]','#inventoryColumnsButton','#inventoryColumnsMenu','[data-inventory-column]','SKU1'),('Stock Alerts','stockAlerts','[data-alert-filter]','#alertColumnsButton','#alertColumnsMenu','[data-alert-column]','Para'),('Purchases','purchases','[data-purchase-filter]','#purchaseColumnsButton','#purchaseColumnsMenu','[data-purchase-column]','INV-001')]
  for name,fn,filter_sel,button,menu,checkbox,term in specs:
   await page.evaluate(f'window.go("{fn}")');await page.wait_for_timeout(100)
   triggers=page.locator(filter_sel);assert await triggers.count()>=3,(name,'missing per-column funnel icons')
   await triggers.first.click();pop=page.locator('.supplier-filter-pop,.inventory-filter-pop,.alert-filter-pop,.purchase-filter-pop').last
   await pop.locator('input').fill(term);await pop.locator('[data-apply]').click();await page.wait_for_timeout(50)
   assert await page.locator('#app .landing-pagination, #app .supplier-pagination').count()==1,(name,'pagination missing')
   await page.locator(button).click();await page.wait_for_timeout(30);assert await page.locator(menu).is_visible(),(name,'column menu not visible')
   cb=page.locator(menu+' '+checkbox).first;assert await cb.is_checked(),(name,'column default should be visible')
   header_count=await page.locator('#app thead th').count();await cb.uncheck();await page.wait_for_timeout(50);assert await page.locator('#app thead th').count()==header_count-1,(name,'column did not hide')
   await page.locator(button).click();await page.locator(button).click();await page.wait_for_timeout(30)
   # Re-enable the first column; opening the menu after a render preserves the page-local choice.
   await page.locator(menu+' '+checkbox).first.check();await page.wait_for_timeout(40)
   print(name,'filter icons:',await page.locator(filter_sel).count(),'column configuration: passed')
  assert not errors,errors
  await browser.close()
asyncio.run(main())
