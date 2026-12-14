from playwright.sync_api import sync_playwright
from pathlib import Path
import json
root=Path('/mnt/data/dlm-customer-v17/pr309project/backend/src/main/resources/static')
css='\n'.join((root/n).read_text(errors='ignore') for n in ['ApplicationCore.css','ApplicationFeatureStyles.css','ApplicationLayout.css','PageShell.css','Patients.css','PatientPage.css','LandingPageShell.css','PR70ResponsiveShell.css','Pharmacy.css','PatientRegistrationPage.css'])
js=(root/'Pharmacy.js').read_text(errors='ignore').replace("window.go('dashboard');",'')
html='''<!doctype html><html><head><meta charset="utf-8"><style>'''+css+'''\nhtml,body{height:100%;margin:0}body{display:flex;flex-direction:column}.approved-header{height:74px;flex:none}.app-shell{flex:1;min-height:0}#app{height:100%;min-height:0}.application-footer{height:24px;flex:none}</style></head><body><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><span class="dlm-brand-copy"><strong>DLM Pharmacy</strong></span></div><nav id="nav" class="dlm-main-nav"></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><div id="toast" role="status"></div><button id="logoutBtn" hidden></button><div id="accountMenu" hidden></div><button id="accountButton"></button><script>window.savedPayload=null;window.fetch=async (url,opts={})=>{let data=[];if(url.includes('customer-categories'))data=[{category_code:'RETAIL',min_discount_pct:0,max_discount_pct:100}];if(url.endsWith('/customers')&&opts.method==='POST'){window.savedPayload=JSON.parse(opts.body);data={id:1,customer_code:'CUS-0001',customer_name:window.savedPayload.businessName||[window.savedPayload.firstName,window.savedPayload.lastName].filter(Boolean).join(' '),credit_balance:0,phone:window.savedPayload.phone};}return {status:200,ok:true,text:async()=>JSON.stringify(data)}};window.DLMPageShell={mount:()=>{},clear:()=>{}};</script><script>'''+js+'''</script><script>window.renderNavigation('customers');window.customerForm('customers').catch(e=>window.auditError=e.stack);</script></body></html>'''
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 outputs=[]
 for typ in ['Individual','Business']:
  page=b.new_page(viewport={'width':1440,'height':900});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.set_content(html);page.wait_for_timeout(200)
  defaults=page.evaluate('''()=>Object.fromEntries(['customerId','customerType','discountPct','creditBalance','state','country','bloodGroup'].map(n=>{let e=document.querySelector(`[name="${n}"]`);return [n,{value:e.value,readOnly:e.readOnly,required:e.required}]}))''')
  if typ=='Individual':
   page.locator('[name="firstName"]').fill('Asha');page.locator('[name="lastName"]').fill('Kumar');page.locator('[name="phone"]').fill('9876543210');page.locator('[name="age"]').fill('30')
  else:
   page.locator('[name="customerType"]').select_option(label='Business');page.locator('[name="businessName"]').fill('Asha Medicals');page.locator('[name="gstin"]').fill('22ABCDE1234F1Z5')
  page.locator('#customerSave').click();page.wait_for_timeout(250)
  payload=page.evaluate('window.savedPayload')
  state=page.evaluate('''()=>{let vis=n=>{let e=document.querySelector(`[name="${n}"]`);return !!e&&e.getBoundingClientRect().width>0};let req=n=>!!document.querySelector(`[name="${n}"]`)?.required;return {individualVisible:vis('firstName'),panVisible:vis('pan'),businessNameVisible:vis('businessName'),gstinVisible:vis('gstin'),businessNameRequired:req('businessName'),phoneRequired:req('phone'),countryList:document.querySelector('[name="country"]')?.getAttribute('list')}}''')
  outputs.append({'type':typ,'defaults':defaults,'payload':payload,'stateAfterSubmit':state,'errors':errs})
  page.close()
 b.close()
 print(json.dumps(outputs,indent=2))
