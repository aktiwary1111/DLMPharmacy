import asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]/'frontend';OUT=Path(__file__).resolve().parent/'evidence'/'pr358';OUT.mkdir(parents=True,exist_ok=True)
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=await b.new_page(viewport={'width':1366,'height':768})
  async def api(route):
   from urllib.parse import urlparse
   q=urlparse(route.request.url).path
   if q.endswith('/profile'):d={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif q.endswith('/suppliers'):d=[{'id':1,'supplier_code':'SUP-001','supplier_name':'Alpha Pharma','contact_person':'A','phone':'9999999999','email':'a@x.com','gstin':'GST1','drug_license_number':'DL1','active':True}]
   elif q.endswith('/inventory/summary'):d={'total_units':120,'batch_count':3,'expiring_batches':1,'expired_batches':0}
   elif q.endswith('/inventory/alerts'):d={'lowStock':[{'medicine_name':'Paracetamol','sku':'SKU1','quantity_on_hand':2,'reorder_level':10}],'nearExpiry':[{'medicine_name':'Paracetamol','batch_number':'B1','expiry_date':'2027-01-01','quantity_on_hand':5}],'expired':[{'medicine_name':'Paracetamol','batch_number':'B0','expiry_date':'2026-01-01','quantity_on_hand':2}]}
   elif q.endswith('/inventory'):d=[{'medicine_id':1,'sku':'SKU1','medicine_name':'Paracetamol','generic_name':'Paracetamol','batch_number':'B1','expiry_date':'2027-01-01','purchase_rate':10,'mrp':15,'quantity_on_hand':5,'reorder_level':10}]
   elif q.endswith('/purchases'):d=[{'id':1,'supplier_invoice_number':'INV-001','invoice_date':'2026-12-01','supplier_name':'Alpha Pharma','intake_status':'DRAFT','subtotal':100,'tax_total':5,'grand_total':105}]
   elif q.endswith('/medicines'):d=[]
   else:d=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
  async def static(route):
   from urllib.parse import urlparse
   import mimetypes
   rel=urlparse(route.request.url).path.lstrip('/');f=ROOT.parent/'backend'/'src'/'main'/'resources'/'static'/rel
   if f.is_file():await route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
   else:await route.fulfill(status=404,body='Missing '+rel)
  html=(ROOT.parent/'backend'/'src'/'main'/'resources'/'static'/'index.html').read_text();await page.route('http://app.local/**',static);await page.route('http://app.local/api/v1/pharmacy/**',api);await page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
  cfg=[('suppliers','#toggleSupplierColumns','#supplierColumnsMenu','supplier-columns.png','[data-supplier-filter]'),('inventory','#inventoryColumnsButton','#inventoryColumnsMenu','inventory-columns.png','[data-inventory-filter]'),('stockAlerts','#alertColumnsButton','#alertColumnsMenu','stock-alerts-columns.png','[data-alert-filter]'),('purchases','#purchaseColumnsButton','#purchaseColumnsMenu','purchases-columns.png','[data-purchase-filter]')]
  for fn,button,menu,file,filter_sel in cfg:
   await page.evaluate(f'window.go("{fn}")');await page.wait_for_timeout(100);await page.locator(button).click();await page.wait_for_timeout(50);await page.screenshot(path=str(OUT/file),full_page=False)
   await page.locator(button).click();await page.locator(filter_sel).first.click();await page.wait_for_timeout(50);await page.screenshot(path=str(OUT/file.replace('columns','filter')),full_page=False)
   print(file)
  await b.close()
asyncio.run(main())
