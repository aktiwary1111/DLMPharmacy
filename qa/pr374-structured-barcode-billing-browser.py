from pathlib import Path
from urllib.parse import urlparse
import json,mimetypes
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];STATIC=ROOT/'backend/src/main/resources/static';html=(STATIC/'index.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1500,'height':950});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def static(r):
  f=STATIC/urlparse(r.request.url).path.lstrip('/');r.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'text/plain',body=f.read_bytes()) if f.is_file() else r.fulfill(status=404,body='missing')
 def api(r):
  path=urlparse(r.request.url).path.split('/api/v1/pharmacy')[-1]
  data={'/profile':{'state':'Karnataka','pharmacy_name':'DLM Pharmacy'},'/medicines':[{'id':5,'sku':'SKU-5','medicine_name':'Test medicine','barcode':None,'barcode_values':'8901234567890 8901234567807','gst_rate':5}],'/customers':[],'/inventory':[{'id':50,'medicine_id':5,'batch_number':'BATCH-5','expiry_date':'2027-12-31','quantity_on_hand':20,'mrp':12.5,'recalled':False,'quarantined':False}],'/doctors':[],'/staff?role=SALESPERSON':[],'/staff?role=DISPENSING_PHARMACIST':[]}.get(path,[])
  r.fulfill(status=200,content_type='application/json',body=json.dumps(data))
 page.route('http://app.local/**',static);page.route('http://app.local/api/v1/pharmacy/**',api)
 page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
 awaiter=page.evaluate('window.DLMPharmacyBillForm.open()')
 page.locator('#billMedicineSearch').wait_for();page.locator('#billMedicineSearch').fill('8901234567807');page.locator('#addBillMedicine').click()
 assert page.locator('#billingRows tr').count()==1
 assert 'Test medicine' in page.locator('#billingRows').inner_text()
 assert 'BATCH-5' in page.locator('#billingRows').inner_text()
 assert '8901234567807' in page.locator('#billMedicineOptions').inner_html()
 assert not errors,errors
 b.close()
print('PASS Billing product lookup resolves structured GTIN barcode identifiers and selects eligible FEFO batch.')
