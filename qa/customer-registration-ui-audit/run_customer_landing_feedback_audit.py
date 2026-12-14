from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
STATIC=ROOT/'backend/src/main/resources/static'
OUT=Path(__file__).resolve().parent
OUT.mkdir(parents=True,exist_ok=True)
CSS_FILES=['ApplicationCore.css','ApplicationFeatureStyles.css','core/ApplicationShell.css','PageShell.css','Patients.css','PatientPage.css','LandingPageShell.css','PR70ResponsiveShell.css','Pharmacy.css','Customers/Customers.css']
css='\n'.join((STATIC/n).read_text(errors='ignore') for n in CSS_FILES)
pharmacy_js=(STATIC/'Pharmacy.js').read_text()
customer_js=(STATIC/'Customers/Customers.js').read_text()
router_js=(STATIC/'core/ApplicationRouter.js').read_text()
page_shell_js=(STATIC/'PageShell.js').read_text()
html='''<!doctype html><html><head><meta charset="utf-8"><style>'''+css+'''\nhtml,body{height:100%;margin:0}body{display:flex;flex-direction:column}.approved-header{height:74px;flex:none}.app-shell{flex:1;min-height:0}.app-shell main{height:100%;min-height:0}#app{height:100%;min-height:0}.application-footer{height:24px;flex:none}</style></head><body class="dlm-v01 dlm-v02"><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><span class="dlm-brand-copy"><strong>DLM Pharmacy</strong></span></div><nav id="nav" class="dlm-main-nav"></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><div id="toast" role="status" aria-live="polite"></div><button id="logoutBtn" hidden></button><button id="accountButton" hidden></button><div id="accountMenu" hidden></div><script>window.__saved=[];window.__failNext=false;window.fetch=async (url,opts={})=>{let path=String(url).split('?')[0];let data=[];if(path.includes('/customer-categories'))data=[{category_code:'RETAIL',min_discount_pct:0,max_discount_pct:5}];else if(path.endsWith('/customers')&&opts.method==='POST'){if(window.__failNext){window.__failNext=false;return {status:400,ok:false,text:async()=> 'Customer API rejected the request'}}let payload=JSON.parse(opts.body);let saved={id:101,customer_code:'CUS-202612-000101',customer_name:payload.businessName||[payload.firstName,payload.lastName].filter(Boolean).join(' '),phone:payload.phone,email:payload.email,city:payload.city,state:payload.state,postal_code:payload.postalCode,gender:payload.gender,active:true};window.__saved.push(saved);return {status:200,ok:true,text:async()=>JSON.stringify(saved)}}else if(path.endsWith('/customers'))data=window.__saved;else if(path.endsWith('/medicines')||path.endsWith('/suppliers')||path.endsWith('/profile'))data=[];return {status:200,ok:true,text:async()=>JSON.stringify(data)}};window.DLMPageShell={mount:()=>{document.body.classList.add('dlm-clean-page-shell');document.body.dataset.dlmPageShell='patientRegistration'},clear:()=>{}};</script><script>'''+pharmacy_js+'''</script><script>'''+page_shell_js+'''</script><script>'''+customer_js+'''</script><script>'''+router_js+'''</script></body></html>'''

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1536,'height':864})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content(html,wait_until='load')
    page.wait_for_timeout(200)
    page.evaluate("window.go('customers')")
    page.wait_for_selector('.v091-patient-page')
    landing_initial=page.locator('.v091-patient-page').count()==1
    city_header=page.locator('.v091-column-filter-trigger[aria-label="Filter City"]').count()==1
    no_old_city_district=page.get_by_text('City / District',exact=True).count()==0
    page.screenshot(path=str(OUT/'customers-landing-before.png'),full_page=True)

    page.get_by_role('button',name='＋ Register Customer').click()
    page.wait_for_selector('#pharmacyCustomerForm')
    page.locator('[name="firstName"]').fill('Test')
    page.locator('[name="lastName"]').fill('Customer')
    page.locator('[name="phone"]').fill('9876543210')
    page.locator('[name="age"]').fill('30')
    page.locator('[name="city"]').fill('Patna')
    page.locator('#customerSave').click()
    page.wait_for_selector('.v091-patient-page')
    page.wait_for_selector('#toast .toast')
    page.wait_for_timeout(250)
    success_text=page.locator('#toast .toast').inner_text()
    success_class=page.locator('#toast .toast').get_attribute('class')
    after_save_landing=page.locator('.v091-patient-page').count()==1
    saved_code_visible=page.get_by_text('CUS-202612-000101',exact=True).count()==1
    page.screenshot(path=str(OUT/'customers-landing-after-save.png'),full_page=True)

    page.evaluate('window.__failNext=true')
    page.get_by_role('button',name='＋ Register Customer').click()
    page.wait_for_selector('#pharmacyCustomerForm')
    page.locator('[name="firstName"]').fill('Fail')
    page.locator('[name="lastName"]').fill('Case')
    page.locator('[name="phone"]').fill('9876543210')
    page.locator('[name="age"]').fill('30')
    page.locator('#customerSave').click()
    page.wait_for_selector('#toast .toast.bad')
    failure_text=page.locator('#toast .toast.bad').inner_text()
    failure_class=page.locator('#toast .toast.bad').get_attribute('class')
    responsive=[]
    for width,height in [(1366,768),(768,1024),(390,844)]:
        rp=browser.new_page(viewport={'width':width,'height':height})
        rp.set_content(html,wait_until='load')
        rp.wait_for_timeout(120)
        rp.evaluate("window.go('customers')")
        rp.wait_for_selector('.v091-patient-page')
        responsive.append(rp.evaluate("()=>({viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth})"))
        rp.close()
    browser.close()

report={
 'tested_assets':'backend/src/main/resources/static (Spring-served copies)',
 'landing_uses_v091_master_layout':landing_initial,
 'city_column_label_is_City':city_header,
 'city_district_label_removed':no_old_city_district,
 'post_registration_returns_to_master_landing':after_save_landing,
 'saved_customer_id_visible_in_table':saved_code_visible,
 'success_toast_text':success_text,
 'success_toast_class':success_class,
 'failure_toast_text':failure_text,
 'failure_toast_class':failure_class,
 'responsive_landing_checks':responsive,
 'javascript_page_errors':errors,
 'screenshots':['customers-landing-before.png','customers-landing-after-save.png']
}
(OUT/'customer-landing-feedback-audit.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
assert all([landing_initial,city_header,no_old_city_district,after_save_landing,saved_code_visible,'bad' in failure_class,not errors,all(not x['horizontalOverflow'] for x in responsive)])
