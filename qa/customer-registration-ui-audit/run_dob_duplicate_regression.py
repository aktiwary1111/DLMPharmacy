from pathlib import Path
from playwright.sync_api import sync_playwright
import json

project = Path(__file__).resolve().parents[2]
static = project / 'backend/src/main/resources/static'
css_names = ['ApplicationCore.css','ApplicationFeatureStyles.css','ApplicationLayout.css','PageShell.css','Patients.css','PatientPage.css','LandingPageShell.css','PR70ResponsiveShell.css','Pharmacy.css','PatientRegistrationPage.css']
css = '\n'.join((static/n).read_text(errors='ignore') for n in css_names if (static/n).exists())
js = (static/'Pharmacy.js').read_text(errors='ignore').replace("window.go('dashboard');", '')
html = '''<!doctype html><html><head><meta charset="utf-8"><style>''' + css + '''\nhtml,body{height:100%;margin:0}body{display:flex;flex-direction:column}.approved-header{height:74px;flex:none}.app-shell{flex:1;min-height:0}#app{height:100%;min-height:0}.application-footer{height:24px;flex:none}</style></head><body><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><span class="dlm-brand-copy"><strong>DLM Pharmacy</strong></span></div><nav id="nav" class="dlm-main-nav"></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><div id="toast" role="status"></div><button id="logoutBtn" hidden></button><div id="accountMenu" hidden></div><button id="accountButton"></button><script>window.fetch=async (url,opts={})=>({status:200,ok:true,text:async()=>JSON.stringify(url.includes('customer-categories')?[{category_code:'RETAIL',min_discount_pct:0,max_discount_pct:100}]:[])});window.DLMPageShell={mount:()=>{},clear:()=>{}};</script><script>''' + js + '''</script><script>window.renderNavigation('customers');window.customerForm('customers').catch(e=>window.auditError=e.stack);</script></body></html>'''

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    viewport_results=[]
    for width,height,label in [(2133,1200,'90pct'),(1920,1080,'100pct'),(1745,982,'110pct'),(1536,864,'125pct')]:
        page = browser.new_page(viewport={'width':width,'height':height})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content(html, wait_until='load')
        page.wait_for_timeout(150)
        dob=page.locator('[name="dateOfBirth"]'); age=page.locator('[name="age"]')
        dob.fill('1994-09-12'); dob.dispatch_event('change')
        dob_to_age={'age':age.input_value(),'ageReadOnly':age.evaluate('(e)=>e.readOnly'),'dobReadOnly':dob.evaluate('(e)=>e.readOnly'),'ageRequired':age.evaluate('(e)=>e.required')}
        assert dob_to_age['age']=='32', (label,dob_to_age)
        assert dob_to_age['ageReadOnly'] is True and dob_to_age['dobReadOnly'] is False, (label,dob_to_age)
        dob.fill(''); dob.dispatch_event('input')
        age.fill('28'); age.dispatch_event('input')
        age_to_dob={'age':age.input_value(),'ageReadOnly':age.evaluate('(e)=>e.readOnly'),'dobReadOnly':dob.evaluate('(e)=>e.readOnly'),'dobRequired':dob.evaluate('(e)=>e.required')}
        assert age_to_dob['dobReadOnly'] is True and age_to_dob['ageReadOnly'] is False, (label,age_to_dob)
        age.fill(''); age.dispatch_event('input')
        unlock={'dobReadOnly':dob.evaluate('(e)=>e.readOnly'),'ageRequired':age.evaluate('(e)=>e.required')}
        assert unlock['dobReadOnly'] is False and unlock['ageRequired'] is True, (label,unlock)
        overflow=page.evaluate('({horizontal:document.documentElement.scrollWidth>document.documentElement.clientWidth,vertical:document.documentElement.scrollHeight>document.documentElement.clientHeight})')
        assert not overflow['horizontal'], (label,overflow)
        assert not errors, (label,errors)
        viewport_results.append({'viewport':label,'dob_to_age':dob_to_age,'age_to_dob':age_to_dob,'clear_age_unlocks_dob':unlock,'overflow':overflow,'browser_errors':errors})
        page.close()
    browser.close()

controller=(project/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java').read_text()
checks={
 'backend_age_derived_from_dob':'if (birthDate!=null)' in controller and 'enteredAge=today.getYear()-birth.getYear()' in controller,
 'backend_duplicate_check':'A customer with the same name and mobile number or email address is already registered.' in controller,
 'concurrency_lock':'pg_advisory_xact_lock(824731905214)' in controller,
 'business_gstin_duplicate':'normalizedGstin,normalizedGstin' in controller,
 'http_conflict':'HttpStatus.CONFLICT' in controller,
}
assert all(checks.values()), checks
report={'viewport_regressions':viewport_results,'backend_source_checks':checks}
out=project/'qa/customer-registration-ui-audit/dob-duplicate-regression-report.json'
out.write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
