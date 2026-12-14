from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path('/mnt/data/dlm_pr_work/pr395/DLM-Pharmacy-PR395-Business-Profile-and-Login-Fix')
css=(ROOT/'frontend/PatientRegistrationPage.css').read_text()+'\n'+(ROOT/'frontend/Doctors/Doctors.css').read_text()+'\n'+(ROOT/'frontend/BranchManagement/BranchManagement.css').read_text()
js=(ROOT/'frontend/BranchManagement/BranchManagement.js').read_text()
html='''<!doctype html><html><head><meta charset="utf-8"><style>:root{--dlm-page-header:38px;--dlm-action:38px;--dlm-action-button:28px;--dlm-control-height:clamp(34px,5.6vh,50px);--dlm-page-inset:.5%}html,body{margin:0;width:100%;height:100%;font-family:Arial,sans-serif}#app{width:100%;height:100vh}</style></head><body><div id="app"></div></body></html>'''
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-extensions'])
    page=browser.new_page(viewport={'width':1918,'height':900}, device_scale_factor=1)
    page.set_content(html, wait_until='load')
    page.add_style_tag(content=css)
    page.evaluate('''() => { window.__requests=[]; window.fetch=async (url,opts={})=>{window.__requests.push({url,method:opts.method||'GET',body:opts.body||null});let data=[];if(String(url).endsWith('/gst'))data=[{id:1,status:'ACTIVE',gstin:'29ABCDE1234F1Z5',state_name:'Karnataka'}];if(String(url).endsWith('/branches')&&(opts.method||'GET')==='GET')data=[];return {ok:true,status:200,text:async()=>JSON.stringify(data)}}; }''')
    page.add_script_tag(content=js)
    page.evaluate('window.DLMBranchManagement.open()')
    page.wait_for_selector('#bm-add')
    page.click('#bm-add')
    page.wait_for_selector('#bm-form')
    assert page.locator('.patient-page-title-copy h1').inner_text()=='Register Branch'
    assert page.locator('.patient-page-title-copy p').count()==0
    assert page.locator('.patient-section').count()==2
    assert page.locator('#bm-form input').count()==10
    assert page.locator('#bm-form select').count()==2
    assert page.locator('input[name="code"]').get_attribute('readonly') is not None
    assert page.locator('select[name="gstRegistrationId"] option').count()==2
    page.evaluate('''() => {const d=document.createElement('div');d.id='doctor-ref';d.className='patient-registration-page doctor-registration-page pharmacy-master-registration';d.style='position:absolute;left:-10000px;top:0';d.innerHTML='<div class="patient-field"><label>Reference label</label><input value="Reference value"></div>';document.querySelector('#app').appendChild(d)}''')
    style=page.locator('.patient-field label').first.evaluate('(e)=>({fontSize:getComputedStyle(e).fontSize,color:getComputedStyle(e).color,fontWeight:getComputedStyle(e).fontWeight})')
    input_style=page.locator('input[name="name"]').evaluate('(e)=>({fontSize:getComputedStyle(e).fontSize,color:getComputedStyle(e).color,height:getComputedStyle(e).height})')
    doctor_label=page.locator('#doctor-ref label').evaluate('(e)=>({fontSize:getComputedStyle(e).fontSize,color:getComputedStyle(e).color,fontWeight:getComputedStyle(e).fontWeight})')
    doctor_input=page.locator('#doctor-ref input').evaluate('(e)=>({fontSize:getComputedStyle(e).fontSize,color:getComputedStyle(e).color,height:getComputedStyle(e).height})')
    assert style==doctor_label, (style,doctor_label)
    assert input_style==doctor_input, (input_style,doctor_input)
    page.locator('#doctor-ref').evaluate('(e)=>e.remove()')
    action=page.locator('.patient-registration-actions').bounding_box(); action_bottom=action['y']+action['height']
    assert abs(action_bottom-900)<2, action_bottom
    page.screenshot(path='/mnt/data/dlm_pr_work/register-branch-100.png',full_page=True)
    page.click('#bm-cancel')
    page.wait_for_selector('#bm-add')
    print({'heading':'Register Branch','subtitle_count':0,'sections':2,'inputs':10,'selects':2,'branch_code_readonly':True,'gst_association_options':2,'label_style_matches_doctor':style==doctor_label,'input_style_matches_doctor':input_style==doctor_input,'action_row_bottom':action_bottom,'cancel_returns_to_list':True})
    page.click('#bm-add')
    page.locator('input[name="name"]').fill('Branch Test')
    page.click('button[type="submit"][form="bm-form"]')
    page.wait_for_selector('#bm-add')
    posted=[x for x in page.evaluate('window.__requests') if x['method']=='POST']
    assert len(posted)==1 and 'code' not in json.loads(posted[0]['body'])
    print({'create_branch_post':'PASS','client_does_not_submit_branch_code':True})
    for zoom, viewport in [('90%',{'width':2131,'height':1000}),('100%',{'width':1918,'height':900}),('110%',{'width':1744,'height':818}),('125%',{'width':1534,'height':720})]:
        page.set_viewport_size(viewport)
        if not page.locator('#bm-form').count(): page.click('#bm-add')
        page.wait_for_selector('#bm-form')
        dims=page.evaluate('''() => {const a=document.querySelector('.patient-registration-actions').getBoundingClientRect();return {scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,scrollHeight:document.documentElement.scrollHeight,clientHeight:document.documentElement.clientHeight,actionBottom:a.bottom}}''')
        assert dims['scrollWidth']==dims['clientWidth'], (zoom,dims)
        assert abs(dims['actionBottom']-viewport['height'])<2, (zoom,dims)
        assert dims['scrollHeight']<=dims['clientHeight']+1, (zoom,dims)
        print({'zoom':zoom,'layout':dims})
    browser.close()
