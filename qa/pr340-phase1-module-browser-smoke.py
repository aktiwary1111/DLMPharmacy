import asyncio, json, mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

ROOT=Path(__file__).resolve().parents[1]/'backend/src/main/resources/static'
CUSTOMERS=[{'id':1,'customer_code':'CUST-001','customer_name':'Test Customer','phone':'9876543210','email':'test@example.com','city':'Pune','state':'Maharashtra','postal_code':'411001','gender':'Female','active':True,'first_name':'Test','last_name':'Customer','age':30,'customer_type':'Individual','discount_pct':0,'credit_balance':0}]
STAFF=[{'id':2,'employee_id':'EMP-002','full_name':'Test Employee','mobile':'9876543211','email':'employee@example.com','is_dispensing_pharmacist':True,'active':True}]
DOCTORS=[{'id':3,'doctor_id':'DOC-003','doctor_name':'Dr Test Doctor','registration_number':'REG-003','mobile':'9876543212','specialization':'General','clinic_name':'Test Clinic','active':True}]
CALLS=[]
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1440,'height':900})
  page.set_default_timeout(8000)
  errors=[]
  page.on('pageerror', lambda e: errors.append(str(e)))
  page.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' else None)
  async def static(route):
   rel=urlparse(route.request.url).path.lstrip('/'); f=ROOT/rel
   if f.is_file(): await route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
   else: await route.fulfill(status=404,body='missing '+rel)
  async def api(route):
   req=route.request; path=urlparse(req.url).path.split('/api/v1/pharmacy')[-1]; method=req.method
   body=req.post_data_json if req.post_data else None
   if method in ('POST','PUT'): CALLS.append((method,path,body))
   if path=='/profile': data={'name':'admin'}
   elif path.startswith('/medicines') or path.startswith('/suppliers'): data=[]
   elif path=='/customer-categories': data=[{'category_code':'RETAIL','min_discount_pct':0,'max_discount_pct':100}]
   elif path=='/customers' and method=='GET': data=CUSTOMERS
   elif path.startswith('/customers/') and method=='GET': data=CUSTOMERS[0]
   elif path.startswith('/customers') and method in ('POST','PUT'):
    data={'id':4,'customer_code':'CUST-004','customer_name':'New Customer','phone':(body or {}).get('phone','9876543210'),'first_name':(body or {}).get('firstName'),'last_name':(body or {}).get('lastName'),'credit_balance':0}
   elif path.startswith('/staff') and method=='GET' and path!='/staff/2': data=STAFF
   elif path=='/staff/2' and method=='GET': data={'id':2,'employee_id':'EMP-002','full_name':'Test Employee','first_name':'Test','last_name':'Employee','mobile':'9876543211','email':'employee@example.com','age':34,'is_dispensing_pharmacist':True,'active':True}
   elif path.startswith('/staff') and method in ('POST','PUT'): data={'id':4,'employee_id':'EMP-004','full_name':'New Employee'}
   elif path.startswith('/doctors') and method=='GET' and path!='/doctors/3': data=DOCTORS
   elif path=='/doctors/3' and method=='GET': data={'id':3,'doctor_id':'DOC-003','doctor_name':'Dr Test Doctor','first_name':'Test','last_name':'Doctor','registration_number':'REG-003','mobile':'9876543212','specialization':'General','clinic_name':'Test Clinic','age':42,'active':True}
   elif path.startswith('/doctors') and method in ('POST','PUT'): data={'id':4,'doctor_id':'DOC-004','doctor_name':'Dr New Doctor','registration_number':'REG-004','mobile':'9876543212'}
   else: data=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  await page.route('http://app.local/**', static)
  await page.route('http://app.local/api/v1/pharmacy/**', api)
  await page.route('http://app.local/api/v1/auth/logout', lambda r: r.fulfill(status=200,body='{}'))
  html=(ROOT/'index.html').read_text()
  await page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
  await page.wait_for_timeout(150)
  print('startup:',(await page.locator('#app h1').inner_text()))
  # Customers: landing, filters, view/edit, registration and age behaviour
  await page.locator('[data-pharmacy-page="customers"]').click(); await page.locator('#masterAdd').wait_for()
  print('customers landing:',await page.locator('#app h1').inner_text(),'rows',await page.locator('.v091-table-row').count())
  await page.locator('[data-filter="customer_code"]').click(); await page.locator('#masterFilterValue').fill('CUST'); await page.locator('.v091-filter-apply').click()
  print('customer filter rows:',await page.locator('.v091-table-row').count())
  await page.locator('[data-customer-view="1"]').click(); await page.locator('#pharmacyCustomerForm').wait_for()
  print('customer view:',await page.locator('#app h1').inner_text(),'disabled',await page.locator('[name="firstName"]').is_disabled())
  await page.locator('#customerClear').click(); await page.locator('#masterAdd').click(); await page.locator('#pharmacyCustomerForm').wait_for()
  await page.locator('[name="customerType"]').select_option(label='Business')
  assert await page.locator('#businessCustomerFields').is_visible() and not await page.locator('#individualCustomerFields').is_visible()
  assert await page.locator('[name="businessName"]').is_enabled() and await page.locator('[name="phone"]').is_disabled()
  await page.locator('[name="customerType"]').select_option(label='Individual')
  assert await page.locator('#individualCustomerFields').is_visible() and not await page.locator('#businessCustomerFields').is_visible()
  await page.locator('[name="age"]').fill('32')
  print('customer manual age locks DOB:',await page.locator('[name="dateOfBirth"]').evaluate('(e)=>e.readOnly'))
  await page.locator('[name="age"]').fill('')
  print('customer clearing age unlocks DOB:',not await page.locator('[name="dateOfBirth"]').evaluate('(e)=>e.readOnly'))
  await page.locator('[name="firstName"]').fill('New'); await page.locator('[name="lastName"]').fill('Customer'); await page.locator('[name="phone"]').fill('9876543210'); await page.locator('[name="age"]').fill('32')
  await page.locator('#pharmacyCustomerForm').evaluate('(f)=>f.requestSubmit()')
  await page.wait_for_function("document.querySelector('#masterAdd') && document.querySelector('#app h1')?.textContent==='Customers'")
  print('customer POST:',any(x[0]=='POST' and x[1]=='/customers' for x in CALLS))
  # Employee landing, view/edit, registration and age interaction
  await page.locator('.dlm-pharmacy-admin > summary').click(); await page.locator('[data-pharmacy-page="staff"]').click(); await page.locator('#phMasterAdd').wait_for()
  print('employee landing:',await page.locator('#app h1').inner_text(),'rows',await page.locator('.v091-table-row').count())
  await page.locator('[data-ph-view="2"]').click(); await page.locator('#staffData').wait_for()
  print('employee view:',await page.locator('#app h1').inner_text(),'disabled',await page.locator('[name="firstName"]').is_disabled())
  await page.locator('#cancelStaff').click(); await page.locator('[data-ph-edit="2"]').click(); await page.locator('#staffData').wait_for()
  print('employee edit:',await page.locator('#app h1').inner_text(),'age',await page.locator('[name="age"]').input_value())
  await page.locator('#cancelStaff').click(); await page.locator('#phMasterAdd').click(); await page.locator('#staffData').wait_for()
  await page.locator('[name="age"]').fill('31')
  print('employee manual age locks DOB:',await page.locator('[name="dateOfBirth"]').evaluate('(e)=>e.readOnly'))
  await page.locator('[name="age"]').fill('')
  print('employee clear age unlocks DOB:',not await page.locator('[name="dateOfBirth"]').evaluate('(e)=>e.readOnly'))
  await page.locator('[name="dateOfBirth"]').fill('1992-04-03')
  assert await page.locator('[name="age"]').evaluate('(e)=>e.readOnly')
  await page.locator('[name="dateOfBirth"]').fill('')
  assert not await page.locator('[name="age"]').evaluate('(e)=>e.readOnly')
  await page.locator('[name="firstName"]').fill('New'); await page.locator('[name="lastName"]').fill('Employee'); await page.locator('[name="mobile"]').fill('9876543211'); await page.locator('[name="age"]').fill('31'); await page.locator('[name="dispensingPharmacist"]').check()
  await page.locator('#staffData').evaluate('(f)=>f.requestSubmit()')
  await page.wait_for_function("document.querySelector('#phMasterAdd') && document.querySelector('#app h1')?.textContent==='Employee'")
  print('employee POST:',any(x[0]=='POST' and x[1]=='/staff' for x in CALLS))
  # Doctor landing, view/edit, registration and age interaction
  await page.locator('.dlm-pharmacy-admin > summary').click(); await page.locator('[data-pharmacy-page="doctors"]').click(); await page.locator('#phMasterAdd').wait_for()
  print('doctor landing:',await page.locator('#app h1').inner_text(),'rows',await page.locator('.v091-table-row').count())
  await page.locator('[data-ph-view="3"]').click(); await page.locator('#doctorData').wait_for()
  print('doctor view:',await page.locator('#app h1').inner_text(),'disabled',await page.locator('[name="firstName"]').is_disabled())
  await page.locator('#cancelDoctor').click(); await page.locator('[data-ph-edit="3"]').click(); await page.locator('#doctorData').wait_for()
  print('doctor edit:',await page.locator('#app h1').inner_text(),'age',await page.locator('[name="age"]').input_value())
  await page.locator('#cancelDoctor').click(); await page.locator('#phMasterAdd').click(); await page.locator('#doctorData').wait_for()
  await page.locator('[name="dateOfBirth"]').fill('1990-01-01')
  print('doctor DOB auto-age read-only:',await page.locator('[name="age"]').evaluate('(e)=>e.readOnly'))
  await page.locator('[name="dateOfBirth"]').fill('')
  print('doctor clear DOB unlocks age:',not await page.locator('[name="age"]').evaluate('(e)=>e.readOnly'))
  await page.locator('[name="firstName"]').fill('New'); await page.locator('[name="lastName"]').fill('Doctor'); await page.locator('[name="mobile"]').fill('9876543212'); await page.locator('[name="age"]').fill('40'); await page.locator('[name="registrationNumber"]').fill('REG-NEW')
  await page.locator('#doctorData').evaluate('(f)=>f.requestSubmit()')
  await page.wait_for_function("document.querySelector('#phMasterAdd') && document.querySelector('#app h1')?.textContent==='Doctor'")
  print('doctor POST:',any(x[0]=='POST' and x[1]=='/doctors' for x in CALLS))
  print('module globals:',await page.evaluate("({customers:!!window.DLMCustomers,employees:!!window.DLMEmployees,doctors:!!window.DLMDoctors,router:!!window.DLMApplicationRouter,legacyCustomerForm:typeof window.customerForm})"))
  print('browser errors:',errors)
  await browser.close()
asyncio.run(main())
