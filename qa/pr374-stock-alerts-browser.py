from pathlib import Path
from urllib.parse import urlparse
import json,mimetypes
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];STATIC=ROOT/'backend/src/main/resources/static';html=(STATIC/'index.html').read_text()
alerts={'lowStock':[{'medicine_id':1,'medicine_name':'Medicine A','sku':'SKU-A','quantity_on_hand':3,'reorder_level':5,'reorder_quantity':10,'batch_id':11,'batch_number':'A-1','expiry_date':'2027-05-01','batch_quantity':2,'mrp':12,'rack_shelf':'R1-S1','supplier_name':'Supplier A'},{'medicine_id':1,'medicine_name':'Medicine A','sku':'SKU-A','quantity_on_hand':3,'reorder_level':5,'reorder_quantity':10,'batch_id':12,'batch_number':'A-2','expiry_date':'2027-06-01','batch_quantity':1,'mrp':13,'rack_shelf':'R1-S2','supplier_name':'Supplier B'},{'medicine_id':2,'medicine_name':'Medicine B','sku':'SKU-B','quantity_on_hand':0,'reorder_level':4,'reorder_quantity':8,'batch_id':None,'batch_number':None,'expiry_date':None,'batch_quantity':None,'mrp':None,'rack_shelf':'R2-S1','supplier_name':'Supplier C'}], 'nearExpiry':[{'medicine_id':1,'medicine_name':'Medicine A','sku':'SKU-A','batch_id':12,'batch_number':'A-2','expiry_date':'2027-01-01','days_remaining':27,'quantity_on_hand':1,'mrp':13,'rack_shelf':'R1-S2','supplier_name':'Supplier B'}], 'expired':[{'medicine_id':2,'medicine_name':'Medicine B','sku':'SKU-B','batch_id':21,'batch_number':'B-OLD','expiry_date':'2026-11-01','days_expired':34,'quantity_on_hand':4,'mrp':10,'rack_shelf':'R2-S1','supplier_name':'Supplier C'}]}
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1600,'height':950});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def static(r):
  f=STATIC/urlparse(r.request.url).path.lstrip('/');r.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'text/plain',body=f.read_bytes()) if f.is_file() else r.fulfill(status=404,body='missing')
 def api(r):
  path=urlparse(r.request.url).path.split('/api/v1/pharmacy')[-1];data=alerts if path=='/inventory/alerts' else {'pharmacy_name':'DLM Pharmacy'} if path=='/profile' else []
  r.fulfill(status=200,content_type='application/json',body=json.dumps(data))
 page.route('http://app.local/**',static);page.route('http://app.local/api/v1/pharmacy/**',api)
 page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle');page.evaluate("window.go('stockAlerts')");page.locator('#alertHeading').wait_for()
 assert 'Low stock (2)' in page.locator('[data-alert-tab=low]').inner_text()
 lowheaders=page.locator('#alertTable thead').inner_text()
 for label in ['Medicine','SKU','Batch','Expiry','Available total','Minimum level','Reorder qty','Batch qty','Rack / Shelf','Preferred / batch supplier','Action']:assert label in lowheaders,label
 assert page.locator('#alertTable tbody tr:not(.alert-empty-row)').count()==3
 page.locator('[data-alert-tab=low]').click();page.locator('.alert-view-detail').first.click();assert 'A-1' in page.locator('body').inner_text()
 page.locator('[data-alert-tab=near]').click();h=page.locator('#alertTable thead').inner_text()
 for label in ['Days remaining','Batch quantity','MRP','Rack / Shelf','Supplier','Action']:assert label in h,label
 page.locator('.alert-view-detail').click();assert 'A-2' in page.locator('body').inner_text()
 page.locator('[data-alert-tab=expired]').click();h=page.locator('#alertTable thead').inner_text()
 for label in ['Days expired','Available qty','MRP','Rack / Shelf','Supplier','Action']:assert label in h,label
 page.locator('.alert-view-detail').click();assert 'B-OLD' in page.locator('body').inner_text()
 assert not errors,errors;b.close()
print('PASS Stock Alerts: distinct-product low-stock count, multiple batch details, requested low/near-expiry/expired columns and batch actions.')
