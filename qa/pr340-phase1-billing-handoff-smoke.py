import asyncio,json,mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
CUSTOMERS=[]
DOCTORS=[]
ROOT=Path(__file__).resolve().parents[1]/'backend/src/main/resources/static'
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=await b.new_page(); page.set_default_timeout(10000); errs=[]; page.on('pageerror',lambda e:errs.append(str(e))); page.on('console',lambda m:errs.append('console:'+m.text) if m.type=='error' else None)
  async def static(r):
   f=ROOT/urlparse(r.request.url).path.lstrip('/')
   if f.is_file(): await r.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
   else: await r.fulfill(status=404,body='missing')
  async def api(r):
   path=urlparse(r.request.url).path.split('/api/v1/pharmacy')[-1]; m=r.request.method; body=r.request.post_data_json if r.request.post_data else {}
   if path=='/profile': data={}
   elif path=='/customer-categories': data=[{'category_code':'RETAIL','min_discount_pct':0,'max_discount_pct':100}]
   elif path.startswith('/customers') and m=='POST':
    data={'id':55,'customer_code':'C-55','customer_name':'Billing Customer','first_name':'Billing','last_name':'Customer','phone':'9876543210','credit_balance':0}; CUSTOMERS.append(data)
   elif path.startswith('/customers'): data=CUSTOMERS
   elif path.startswith('/doctors') and m=='POST':
    data={'id':66,'doctor_name':'Dr Billing Doctor','registration_number':'REG-66','mobile':'9876543212'}; DOCTORS.append(data)
   elif path.startswith('/doctors'): data=DOCTORS
   elif path.startswith('/staff'): data=[]
   elif path.startswith('/medicines'): data=[]
   else: data=[]
   await r.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  await page.route('http://app.local/**',static); await page.route('http://app.local/api/v1/pharmacy/**',api)
  await page.set_content('<base href="http://app.local/">'+(ROOT/'index.html').read_text(),wait_until='networkidle')
  await page.locator('[data-pharmacy-page="billing"]').click(); await page.wait_for_timeout(500); print('billing app:',(await page.locator('#app').inner_text())[:800], 'errors',errs); await page.locator('#addBillCustomer').wait_for()
  await page.locator('#addBillCustomer').click(); await page.locator('#pharmacyCustomerForm').wait_for()
  await page.locator('[name="firstName"]').fill('Billing'); await page.locator('[name="lastName"]').fill('Customer'); await page.locator('[name="phone"]').fill('9876543210'); await page.locator('[name="age"]').fill('29')
  await page.locator('#pharmacyCustomerForm').evaluate('(f)=>f.requestSubmit()')
  await page.wait_for_selector('#addBillCustomer')
  print('customer returns to billing:',await page.locator('#billCustomerSearch').input_value(),await page.locator('#selectedCustomerLabel').inner_text())
  await page.locator('#addBillDoctor').click(); await page.locator('#doctorData').wait_for()
  await page.locator('[name="firstName"]').fill('Billing'); await page.locator('[name="lastName"]').fill('Doctor'); await page.locator('[name="mobile"]').fill('9876543212'); await page.locator('[name="age"]').fill('41'); await page.locator('[name="registrationNumber"]').fill('REG-66')
  await page.locator('#doctorData').evaluate('(f)=>f.requestSubmit()')
  await page.wait_for_selector('#addBillDoctor')
  print('doctor returns to billing:',await page.locator('#billDoctorSearch').input_value(),await page.locator('#selectedDoctorLabel').inner_text())
  print('errors:',errs)
  await b.close()
asyncio.run(main())
