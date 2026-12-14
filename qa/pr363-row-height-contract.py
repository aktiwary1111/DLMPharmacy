import asyncio,json,os
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
STATIC=ROOT/'backend/src/main/resources/static'
def records(kind):
 out=[]
 for i in range(1,31):
  if kind=='customers': out.append({'id':i,'customer_code':f'C{i:03}','customer_name':f'Customer {i}','phone':'9999999999','email':f'c{i}@example.test','city':'Pune','state':'Maharashtra','postal_code':'411001','gender':'Unknown','active':True})
  elif kind=='staff': out.append({'id':i,'employee_id':f'E{i:03}','full_name':f'Employee {i}','mobile':'9999999999','email':f'e{i}@example.test','is_dispensing_pharmacist':True,'active':True})
  elif kind=='doctors': out.append({'id':i,'doctor_id':f'D{i:03}','doctor_name':f'Doctor {i}','registration_number':f'R{i:03}','mobile':'9999999999','specialization':'General','clinic_name':'Clinic','active':True})
 return out
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':1600,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  async def api(route):
   path=urlparse(route.request.url).path
   if path.endswith('/profile'): data={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
   elif path.endswith('/customers'): data=records('customers')
   elif path.endswith('/staff'): data=records('staff')
   elif path.endswith('/doctors'): data=records('doctors')
   elif path.endswith('/purchase-returns'): data=[{'id':i,'return_number':f'RET-{i:03}','supplier_invoice_number':f'INV-{i:03}','supplier_name':'Alpha Pharma','return_date':'2026-12-02','reason':'Damaged','total_amount':25,'status':'POSTED'} for i in range(1,31)]
   elif path.endswith('/bills'): data=[{'id':i,'bill_number':f'BILL-{i:03}','issued_at':'2026-12-03T10:00:00','amount':100,'status':'PAID','patient_name':f'Customer {i}'} for i in range(1,31)]
   else: data=[]
   await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
  async def static(route):
   rel=urlparse(route.request.url).path.lstrip('/');f=STATIC/rel
   if f.is_file(): await route.fulfill(status=200,body=f.read_bytes())
   else: await route.fulfill(status=404,body='missing '+rel)
  await page.route('http://app.local/**',static);await page.route('http://app.local/api/**',api)
  await page.set_content('<base href="http://app.local/">'+(STATIC/'index.html').read_text(),wait_until='networkidle');await page.wait_for_timeout(200)
  configs=[('customers','#masterPageSize','#masterTableBody','.v091-table-row'),('staff','#phPageSize','.v091-table-body','.v091-table-row'),('doctors','#phPageSize','.v091-table-body','.v091-table-row')]
  for route,size_sel,body_sel,row_sel in configs:
   await page.evaluate(f"window.DLMApplicationRouter.navigate('{route}')");await page.wait_for_selector(size_sel);await page.wait_for_timeout(100)
   for n in ['10','15','20']:
    await page.locator(size_sel).select_option(n);await page.wait_for_timeout(60)
    metrics=await page.locator(body_sel).evaluate("(b,s)=>({available:b.clientHeight, target:parseFloat(getComputedStyle(b).getPropertyValue('--v091-fit-row-height')), row:b.querySelector('.v091-table-row')?.getBoundingClientRect().height, count:b.querySelectorAll('.v091-table-row').length})",n)
    expected=metrics['available']/int(n)
    assert metrics['available']>0 and metrics['row'] is not None and abs(metrics['row']-expected)<1.5,(route,n,metrics,expected)
   print(route,'row-fit PASS',metrics)
  await page.evaluate("window.DLMApplicationRouter.navigate('purchaseReturns')");await page.wait_for_selector('#returnPageSize');await page.wait_for_timeout(80)
  for n in ['10','15','20']:
   await page.locator('#returnPageSize').select_option(n);await page.wait_for_timeout(60)
   m=await page.locator('.return-table-wrap').evaluate("w=>({available:w.clientHeight-w.querySelector('thead').getBoundingClientRect().height,target:parseFloat(getComputedStyle(w).getPropertyValue('--return-row-height')),row:w.querySelector('tbody tr:not(.return-empty-row)').getBoundingClientRect().height,count:w.querySelectorAll('tbody tr').length})")
   assert m['count']==int(n) and abs(m['target']-m['available']/int(n))<1.5 and abs(m['row']-m['target'])<1.5,('purchaseReturns',n,m)
  print('purchaseReturns row-fit PASS',m)
  await page.evaluate("window.DLMApplicationRouter.navigate('newBill')");await page.wait_for_selector('.dlm-bill-create-page')
  assert await page.locator('.dlm-bill-create-title h1').text_content()=='New Pharmacy Bill'
  assert await page.locator('.dlm-billing-record').count()==0
  print('newBill route audit PASS: opens New Pharmacy Bill form; billing remains the separate register route')
  assert not errors,errors
  print('browser errors:',errors)
  await browser.close()
asyncio.run(main())
