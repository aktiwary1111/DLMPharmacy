from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path('/mnt/data/dlm-customer-v17/pr309project/backend/src/main/resources/static')
css='\n'.join((root/n).read_text(errors='ignore') for n in ['ApplicationCore.css','ApplicationFeatureStyles.css','ApplicationLayout.css','PageShell.css','Patients.css','PatientPage.css','LandingPageShell.css','PR70ResponsiveShell.css','Pharmacy.css','PatientRegistrationPage.css'])
js=(root/'Pharmacy.js').read_text(errors='ignore').replace("window.go('dashboard');",'')
html='''<!doctype html><html><head><meta charset="utf-8"><style>'''+css+'''\nhtml,body{height:100%;margin:0}body{display:flex;flex-direction:column}.approved-header{height:74px;flex:none}.app-shell{flex:1;min-height:0}#app{height:100%;min-height:0}.application-footer{height:24px;flex:none}</style></head><body><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><span class="dlm-brand-copy"><strong>DLM Pharmacy</strong></span></div><nav id="nav" class="dlm-main-nav"></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><div id="toast" role="status"></div><button id="logoutBtn" hidden></button><div id="accountMenu" hidden></div><button id="accountButton"></button><script>window.fetch=async (url,opts={})=>({status:200,ok:true,text:async()=>JSON.stringify(url.includes('customer-categories')?[{category_code:'RETAIL',min_discount_pct:0,max_discount_pct:100}]:[])});window.DLMPageShell={mount:()=>{document.body.classList.add('dlm-clean-page-shell');document.body.dataset.dlmPageShell='patientRegistration';document.documentElement.classList.add('dlm-clean-page-shell')},clear:()=>{}};</script><script>'''+js+'''</script><script>window.renderNavigation('customers');window.customerForm('customers').catch(e=>window.auditError=e.stack);</script></body></html>'''
os.makedirs('/mnt/data/customer-ui-audit',exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 results=[]
 for width,height,label in [(2133,1200,'90pct'),(1920,1080,'100pct'),(1745,982,'110pct'),(1536,864,'125pct'),(1366,768,'1366')]:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(html,wait_until='load');page.wait_for_timeout(250)
  page.screenshot(path=f'/mnt/data/customer-ui-audit/{label}-individual.png',full_page=True)
  metrics=page.evaluate('''()=>{let names=['customerId','customerType','discountPct','creditBalance','salutation','firstName','middleName','lastName','gender','phone','alternatePhone','email','dateOfBirth','age','bloodGroup','pan','businessName','gstin','addressLine1','city','state','postalCode','country'];let f={};for(let n of names){let e=document.querySelector(`[name="${n}"]`);if(e){let r=e.getBoundingClientRect();f[n]={x:r.x,y:r.y,w:r.width,h:r.height,visible:r.width>0&&r.height>0,required:e.required,disabled:e.disabled,readOnly:e.readOnly,value:e.value}}}return {viewport:[innerWidth,innerHeight],doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],client:[document.documentElement.clientWidth,document.documentElement.clientHeight],horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,verticalOverflow:document.documentElement.scrollHeight>document.documentElement.clientHeight,fields:f,agePlaceholder:document.querySelector('[name="age"]')?.placeholder,countryList:document.querySelector('[name="country"]')?.getAttribute('list'),countryOptions:document.querySelectorAll('#pharmacyCountryOptions option').length,footer:document.querySelector('.application-footer')?.getBoundingClientRect().toJSON()}}''')
  # DOB auto-age and editable override
  page.locator('[name="dateOfBirth"]').fill('2000-12-02');page.locator('[name="dateOfBirth"]').dispatch_event('change');auto_age=page.locator('[name="age"]').input_value()
  page.locator('[name="age"]').fill('26');page.locator('[name="age"]').blur();manual_age=page.locator('[name="age"]').input_value()
  # Switch to business and check the correct fields
  page.locator('[name="customerType"]').select_option(label='Business');page.wait_for_timeout(80)
  business=page.evaluate('''()=>{let v=n=>{let e=document.querySelector(`[name="${n}"]`),r=e.getBoundingClientRect();return {visible:r.width>0&&r.height>0,disabled:e.disabled,required:e.required,x:r.x,y:r.y,w:r.width}};return {businessName:v('businessName'),gstin:v('gstin'),pan:v('pan'),firstName:v('firstName'),dob:v('dateOfBirth'),address:v('addressLine1'),city:v('city'),state:v('state'),pin:v('postalCode'),country:v('country')}}''')
  page.screenshot(path=f'/mnt/data/customer-ui-audit/{label}-business.png',full_page=True)
  results.append({'label':label,'individual':metrics,'dobAutoAgeExpected':25,'dobAutoAgeActual':auto_age,'manualAgeAfterEdit':manual_age,'business':business,'pageErrors':errors})
  page.close()
 b.close()
open('/mnt/data/customer-ui-audit/functional-report.json','w').write(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
