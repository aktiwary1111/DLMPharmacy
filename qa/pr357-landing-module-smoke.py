import asyncio, json, os
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]/'frontend'
OUT=Path(__file__).resolve().parent/'evidence'/'pr357';OUT.mkdir(parents=True,exist_ok=True)
CHROMIUM=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True, executable_path=CHROMIUM, args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1366,'height':768})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)+' | '+e.stack))
  async def api(route):
   from urllib.parse import urlparse
   req=route.request; path=urlparse(req.url).path; method=req.method
   if path.endswith('/profile'): data={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif path.endswith('/suppliers'):
    data=[{'id':1,'supplier_code':'SUP-001','supplier_name':'Alpha Pharma','contact_person':'A','phone':'9999999999','email':'a@x.com','gstin':'GST1','drug_license_number':'DL1','active':True}]
   elif path.endswith('/inventory/summary'):
    data={'total_units':120,'batch_count':3,'expiring_batches':1,'expired_batches':0}
   elif path.endswith('/inventory/alerts'):
    data={'lowStock':[{'medicine_name':'Paracetamol','sku':'SKU1','quantity_on_hand':2,'reorder_level':10}], 'nearExpiry':[{'medicine_name':'Paracetamol','batch_number':'B1','expiry_date':'2027-01-01','quantity_on_hand':5}], 'expired':[]}
   elif path.endswith('/inventory'):
    data=[{'medicine_id':1,'sku':'SKU1','medicine_name':'Paracetamol','generic_name':'Paracetamol','batch_number':'B1','expiry_date':'2027-01-01','purchase_rate':10,'mrp':15,'quantity_on_hand':5,'reorder_level':10}]
   elif path.endswith('/medicines'):
    data=[{'id':1,'medicine_name':'Paracetamol','sku':'SKU1','generic_name':'Paracetamol','strength':'500 mg','pack_size':'10','gst_rate':5,'manufacturer':'Alpha Labs','brand_name':'Para'}]
   elif path.endswith('/purchase-returns'):
    data=[{'id':1,'return_number':'RET-001','supplier_invoice_number':'INV-001','supplier_name':'Alpha Pharma','return_date':'2026-12-02','reason':'Damaged','total_amount':25,'status':'POSTED'}]
   elif path.endswith('/purchases'):
    data=[{'id':1,'supplier_invoice_number':'INV-001','invoice_date':'2026-12-01','supplier_name':'Alpha Pharma','intake_status':'DRAFT','subtotal':100,'tax_total':5,'grand_total':105}]
   elif path.endswith('/purchases/1'):
    data={'id':1,'supplier_invoice_number':'INV-001','invoice_date':'2026-12-01','supplier_name':'Alpha Pharma','intake_status':'DRAFT','subtotal':100,'tax_total':5,'grand_total':105,'lines':[]}
   elif '/purchases/1/post' in path: data={'id':1,'intake_status':'POSTED'}
   else: data=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  async def static(route):
   from urllib.parse import urlparse
   import mimetypes
   rel=urlparse(route.request.url).path.lstrip('/')
   f=ROOT.parent/'backend'/'src'/'main'/'resources'/'static'/rel
   if f.is_file(): await route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
   else: await route.fulfill(status=404,body='Missing static asset: '+rel)
  html=(ROOT.parent/'backend'/'src'/'main'/'resources'/'static'/'index.html').read_text()
  await page.route('http://app.local/**',static)
  await page.route('http://app.local/api/v1/pharmacy/**',api)
  await page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
  configs=[('Suppliers','suppliers','#supplierPageSize','.supplier-table tbody tr','supplier-landing.png'),('Inventory','inventory','#inventoryPageSize','.inventory-table tbody tr','inventory-landing.png'),('Stock Alerts','stockAlerts','#alertPageSize','.alert-table-wrap tbody tr','stock-alerts-landing.png'),('Purchases','purchases','#purchasePageSize','#purchaseRegisterTable tbody tr','purchases-landing.png')]
  for name,fn,size_sel,row_sel,shot in configs:
   await page.evaluate(f'window.go("{fn}")');await page.wait_for_timeout(80)
   assert await page.locator('#app h1').first.text_content() is not None
   assert await page.locator('#app .landing-pagination, #app .supplier-pagination').count()==1
   for page_size in ['10','15','20']:
    await page.locator(size_sel).select_option(page_size)
    count=await page.locator(row_sel).count();assert count==int(page_size),(name,page_size,count)
   row_h=await page.locator(row_sel).first.evaluate('(e)=>getComputedStyle(e).height')
   wrapper_sel={'Suppliers':'.supplier-table-wrap','Inventory':'.inventory-table-area','Stock Alerts':'.alert-table-wrap','Purchases':'.purchase-table-area'}[name]
   variable_name={'Suppliers':'--supplier-row-height','Inventory':'--inventory-row-height','Stock Alerts':'--alert-row-height','Purchases':'--purchase-row-height'}[name]
   formula=await page.locator(wrapper_sel).evaluate("(w,v)=>({available:w.clientHeight-w.querySelector('thead').offsetHeight, target:parseFloat(getComputedStyle(w).getPropertyValue(v)), row:(w.querySelector('tbody tr')||w.querySelector('tbody')).getBoundingClientRect().height})",variable_name)
   expected=formula['available']/20
   assert abs(formula['target']-expected)<0.2,(name,formula,expected)
   assert formula['row']>=formula['target']-1 and formula['row']<=formula['target']+3,(name,formula,expected)
   pagination_bottom=await page.locator('#app .landing-pagination, #app .supplier-pagination').bounding_box()
   footer=await page.locator('.application-footer').bounding_box()
   assert pagination_bottom['y']+pagination_bottom['height'] <= footer['y']+1, (name,pagination_bottom,footer)
   await page.screenshot(path=str(OUT/shot),full_page=False)
   print(name,'20 rows:',count,'row-height:',row_h,'pagination-bottom:',round(pagination_bottom['y']+pagination_bottom['height']),'footer-top:',round(footer['y']))
   for width,height in [(1920,1080),(1366,768),(800,900),(390,844)]:
    await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(60)
    metrics=await page.evaluate('({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth})')
    assert metrics['documentWidth']<=metrics['viewport'],(name,width,metrics)
    row_metric=await page.locator(row_sel).first.evaluate('(e)=>({height:e.getBoundingClientRect().height, css:getComputedStyle(e).height})')
    assert row_metric['height']>0,(name,width,row_metric)
    pager=await page.locator('#app .landing-pagination, #app .supplier-pagination').bounding_box();foot=await page.locator('.application-footer').bounding_box()
    assert pager['y']+pager['height']<=foot['y']+1,(name,width,pager,foot)
   await page.set_viewport_size({'width':1366,'height':768})
   if name=='Suppliers':
    await page.locator('#addSupplier').click();assert await page.locator('#supplierForm').count()==1
    await page.locator('[name=supplierCode]').fill('SUP-QA-2');await page.locator('[name=supplierName]').fill('QA Supplier')
    await page.locator('#supplierForm button[type=submit]').click();await page.locator('.supplier-register h1').wait_for();await page.evaluate("document.getElementById('toast')?.replaceChildren();document.getElementById('toast')?.classList.remove('show')")
   if name=='Inventory':
    await page.locator('[data-inventory-detail]').first.click();await page.locator('.inventory-detail-tabs').wait_for()
    await page.locator('#backInventory').click();await page.locator('#inventorySearch').wait_for()
   if name=='Stock Alerts':
    await page.locator('[data-alert-tab=near]').click();assert await page.locator('#alertHeading').text_content()=='Near expiry'
    await page.locator('[data-alert-tab=expired]').click();assert await page.locator('#alertHeading').text_content()=='Expired'
   if name=='Purchases':
    await page.locator('[data-purchase-view]').first.click();await page.locator('#postPurchase').wait_for()
    await page.locator('#backPurchases').click();await page.locator('#newPurchase').click();assert await page.locator('#purchaseHeader').count()==1

  await page.evaluate('window.go("purchaseReturns")');await page.wait_for_timeout(80)
  assert await page.locator('#app h1').text_content()=='Purchase Returns'
  assert await page.locator('.pharmacy-purchaseReturns .eyebrow').count()==0
  assert await page.locator('.pharmacy-purchaseReturns .muted').filter(has_text='Select the original purchase').count()==0
  for page_size in ['10','15','20']:
   await page.locator('#returnPageSize').select_option(page_size)
   assert await page.locator('.return-filter-table tbody tr').count()==int(page_size)
  await page.locator('#returnSearch').fill('notfound')
  assert await page.locator('#returnCount').text_content()=='0 returns'
  await page.locator('#clearReturnFilters').click()
  await page.locator('#returnColumnsButton').click()
  assert await page.locator('#returnColumnsMenu input').count()==7
  await page.locator('[data-return-filter="supplier_name"]').click()
  assert await page.locator('.return-filter-pop').count()==1
  await page.locator('.return-filter-pop input').fill('Alpha')
  await page.locator('.return-filter-pop [data-apply]').click()
  assert await page.locator('#returnCount').text_content()=='1 return'
  assert await page.locator('.application-footer').count()==1
  print('page_errors',errors);assert not errors
  await browser.close()
asyncio.run(main())
