from pathlib import Path
from urllib.parse import urlparse
import json,mimetypes
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];STATIC=ROOT/'backend/src/main/resources/static';html=(STATIC/'index.html').read_text()
products=[{'id':1,'sku':'SKU-1','barcode':None,'barcode_values':'8901234567890','medicine_name':'Alpha','generic_name':'Generic A','brand_name':'Brand A','manufacturer':'Maker A','marketer':'Market A','product_category':'Medicine','product_type':'Allopathic','therapeutic_category':'Analgesic','active_ingredient_details':'Paracetamol 500 mg','dosage_form':'Tablet','strength':'500 mg','route_of_administration':'Oral','hsn_code':'30049099','pack_size':'10 tablets','gst_rate':0,'active':True},{'id':2,'sku':'SKU-2','barcode':'8901234567807','barcode_values':'','medicine_name':'Beta','generic_name':None,'brand_name':'Brand B','manufacturer':'Maker B','marketer':None,'product_category':'Device','product_type':'Medical Device','therapeutic_category':None,'active_ingredient_details':None,'dosage_form':'Device','strength':'—','route_of_administration':None,'hsn_code':None,'pack_size':'1 unit','gst_rate':18,'active':False}]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1200,'height':850});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def static(r):
  f=STATIC/urlparse(r.request.url).path.lstrip('/');r.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'text/plain',body=f.read_bytes()) if f.is_file() else r.fulfill(status=404,body='missing')
 def api(r):
  path=urlparse(r.request.url).path.split('/api/v1/pharmacy')[-1];data=products if path.startswith('/medicines') else {'pharmacy_name':'DLM Pharmacy'} if path=='/profile' else []
  r.fulfill(status=200,content_type='application/json',body=json.dumps(data))
 page.route('http://app.local/**',static);page.route('http://app.local/api/v1/pharmacy/**',api);page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
 page.evaluate("window.go('medicines')");page.locator('#mmTableBody').wait_for()
 headers=page.locator('#mmTableHead .mm-column-heading').all_text_contents();assert headers[-1].strip()=='Action',headers
 keys=page.locator('#mmTableHead .mm-sort').evaluate_all('(els)=>els.map(e=>e.dataset.sort)')
 first=page.locator('.mm-grid-row:not(.mm-empty-fill)').first;cells=first.locator('.mm-cell')
 assert cells.nth(0).inner_text().startswith('SKU-1') and '8901234567890' in cells.nth(0).inner_text()
 assert cells.nth(1).inner_text().startswith('Alpha') and cells.nth(2).inner_text()=='Generic A'
 assert cells.nth(keys.index('gst_rate')).inner_text()=='0%',cells.nth(keys.index('gst_rate')).inner_text()
 assert cells.nth(keys.index('active_ingredient_details')).inner_text()=='Paracetamol 500 mg'
 assert cells.nth(keys.index('route_of_administration')).inner_text()=='Oral'
 assert cells.nth(keys.index('hsn_code')).inner_text()=='30049099'
 assert cells.last.locator('button').inner_text()=='View / Edit'
 # Regression guard for the reported defect: each header track must sit exactly
 # above its corresponding data cell, including the Action column.
 header_boxes=page.locator('#mmTableHead .mm-column-heading').evaluate_all('(els)=>els.map(e=>({x:e.getBoundingClientRect().x,w:e.getBoundingClientRect().width}))')
 cell_boxes=cells.evaluate_all('(els)=>els.map(e=>({x:e.getBoundingClientRect().x,w:e.getBoundingClientRect().width}))')
 assert len(header_boxes)==len(cell_boxes),(header_boxes,cell_boxes)
 for index,(head,cell) in enumerate(zip(header_boxes,cell_boxes)):
  assert abs(head['x']-cell['x'])<1.5 and abs(head['w']-cell['w'])<1.5,(index,head,cell)
 # Hiding arbitrary columns leaves the Action column as the final aligned column.
 page.locator('#mmColumnsButton').click();page.locator('[data-column-visible=generic_name]').uncheck();page.locator('#mmColumnsButton').click()
 headers=page.locator('#mmTableHead .mm-column-heading').all_text_contents();assert headers[-1].strip()=='Action'
 # Sorting and filtering are property-based; filter Generic name and confirm only matching row.
 page.locator('#mmColumnsButton').click();page.locator('[data-column-visible=generic_name]').check();page.locator('#mmColumnsButton').click()
 page.locator('[data-sort=generic_name]').click();assert page.locator('.mm-grid-row:not(.mm-empty-fill)').count()==2
 page.locator('[data-filter=generic_name]').click();page.locator('.mm-filter-input').fill('Generic A');page.locator('.mm-filter-apply').click();assert page.locator('.mm-grid-row:not(.mm-empty-fill)').count()==1
 assert page.locator('.mm-grid-row:not(.mm-empty-fill) .mm-actions-cell button').count()==1
 # Header and body share one horizontal scroller, so they cannot drift independently.
 sc=page.locator('.mm-table-scroll');await_width=sc.evaluate('(e)=>({scroll:e.scrollWidth,client:e.clientWidth})')
 if await_width['scroll']>await_width['client']:sc.evaluate('(e)=>e.scrollLeft=e.scrollWidth')
 assert page.locator('#mmTableHead').evaluate('(e)=>e.parentElement===document.querySelector(".mm-table-scroll")')
 assert page.locator('#mmTableBody').evaluate('(e)=>e.parentElement===document.querySelector(".mm-table-scroll")')
 assert not errors,errors;b.close()
print('PASS Medicine Master: header/property mapping, zero values, barcode visibility, configurable columns, sorting/filtering, far-right Action and shared horizontal scroll container.')
