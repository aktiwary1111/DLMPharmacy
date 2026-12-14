from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path('/mnt/data/DLM-Pharmacy-PR383-Reports-Layout-Fix')
FRONT=ROOT/'frontend'
HTML='''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><strong>DLM Pharmacy</strong><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></div><nav class="dlm-main-nav"><button class="dlm-nav-item">⌂<span>Dashboard</span></button><button class="dlm-nav-item">▤<span>Medicine Master</span></button><button class="dlm-nav-item">♟<span>Suppliers</span></button><button class="dlm-nav-item">●<span>Customers</span></button><button class="dlm-nav-item">₹<span>Billing</span></button><button class="dlm-nav-item active">▤<span>Reports</span></button><button class="dlm-nav-item">▣<span>Stock</span></button><button class="dlm-nav-item">⇧<span>Purchases</span></button><button class="dlm-nav-item">⚙<span>Administration</span></button></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div></body></html>'''
with sync_playwright() as p:
 b=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1826,'height':828},device_scale_factor=1)
 page.set_content(HTML)
 for css in ['ApplicationCore.css','ApplicationFeatureStyles.css','PageShell.css','Pharmacy.css','core/ApplicationShell.css','Reports/Reports.css']:
  page.add_style_tag(content=(FRONT/css).read_text())
 page.add_script_tag(content="window.fetch=async()=>new Response('[]',{status:200,headers:{'Content-Type':'application/json'}});")
 page.add_script_tag(content=(FRONT/'Reports/Reports.js').read_text())
 page.evaluate('DLMReports.openLanding()')
 page.wait_for_timeout(150)
 page.screenshot(path='/mnt/data/DLM-Reports-PR384-Actual-Browser-Preview.png',full_page=True)
 result=page.evaluate('''()=>{const q=s=>document.querySelector(s),box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};const labels=[...q('.dlm-gstr1-filters').children].filter(e=>e.tagName==='LABEL'||e.tagName==='BUTTON');return {viewport:{w:innerWidth,h:innerHeight},doc:{w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight},heading:box(q('.dlm-report-heading')),title:box(q('.dlm-report-heading h1')),sidebar:box(q('.dlm-report-sidebar')),workspace:box(q('.dlm-report-main')),overlap:q('.dlm-report-main').getBoundingClientRect().left<q('.dlm-report-sidebar').getBoundingClientRect().right,filters:box(q('.dlm-gstr1-filters')),filterItems:labels.map(e=>({text:e.innerText||e.textContent,box:box(e)})),forbidden:[...document.querySelectorAll('.dlm-report-heading .eyebrow,.dlm-report-heading p,.dlm-report-main-head .eyebrow,.dlm-report-main-head p')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.textContent),sideOverflow:q('.dlm-report-sidebar').scrollWidth>q('.dlm-report-sidebar').clientWidth,filterRows:[...new Set(labels.map(e=>Math.round(e.getBoundingClientRect().y)))],titleText:q('.dlm-report-main-head h2').innerText}}''')
 print(result)
 assert result['doc']['w']==1826, result
 assert not result['overlap'], result
 assert not result['sideOverflow'], result
 assert not result['forbidden'], result
 assert max(result['filterRows'])-min(result['filterRows'])<=8, result
 assert result['titleText']=='GSTR-1 Sales Summary',result
 page.locator('#g1More').click()
 page.wait_for_timeout(30)
 assert page.locator('#g1Advanced').is_visible()
 page.locator('#g1More').click()
 page.locator('[data-report-group="stock"]').click()
 page.wait_for_timeout(50)
 title=page.locator('#reportTitle').inner_text()
 assert title=='Current Stock Summary',title
 assert not page.locator('#reportDescription').count()
 page.screenshot(path='/mnt/data/DLM-Reports-PR384-Stock-Heading-Preview.png',full_page=True)
 page.locator('[data-report-group="gst"]').click()
 page.locator('[data-report="gstr1"]').click()
 page.set_viewport_size({'width':390,'height':844})
 page.wait_for_timeout(50)
 mobile=page.evaluate('''()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,grid:getComputedStyle(document.querySelector('.dlm-report-layout')).gridTemplateColumns,filterColumns:getComputedStyle(document.querySelector('.dlm-gstr1-filters')).gridTemplateColumns})''')
 print('mobile',mobile)
 assert mobile['doc']==mobile['viewport'],mobile
 b.close()
