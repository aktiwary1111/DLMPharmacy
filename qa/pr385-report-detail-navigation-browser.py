from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]; F=ROOT/'frontend'
HTML='''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><header class="approved-header dlm-header"><div class="dlm-header-row"><div class="dlm-brand"><strong>DLM Pharmacy</strong><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></div><nav class="dlm-main-nav"><button class="dlm-nav-item active">Reports</button></nav></div></header><div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div></body></html>'''
with sync_playwright() as p:
 b=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1600,'height':900})
 page.set_content(HTML)
 for css in ['ApplicationCore.css','ApplicationFeatureStyles.css','PageShell.css','Pharmacy.css','core/ApplicationShell.css','Reports/Reports.css']:
  path=F/css
  if path.exists(): page.add_style_tag(content=path.read_text())
 page.add_script_tag(content="window.fetch=async()=>new Response('[]',{status:200,headers:{'Content-Type':'application/json'}});")
 page.add_script_tag(content=(F/'Reports/Reports.js').read_text())
 page.evaluate('DLMReports.openLanding()'); page.wait_for_timeout(100)
 assert page.locator('.dlm-report-sidebar').count()==1
 assert page.locator('.dlm-report-layout').evaluate("e=>e.classList.contains('landing-view')")
 page.screenshot(path='/mnt/data/DLM-Reports-PR385-Landing-Verified.png',full_page=True)
 # Verify report selection hides catalogue and detail fills full workspace.
 page.locator('[data-report-group="purchase"]').click(); page.wait_for_timeout(20)
 page.locator('[data-report="purchases"]').click(); page.wait_for_timeout(100)
 assert page.locator('.dlm-report-sidebar').count()==0
 assert page.locator('.dlm-report-breadcrumb').inner_text().startswith('Reports')
 assert page.locator('.dlm-report-layout').evaluate("e=>e.classList.contains('detail-view')")
 assert page.locator('.dlm-report-main').evaluate('e=>Math.abs(e.getBoundingClientRect().width-e.parentElement.getBoundingClientRect().width)<2')
 page.screenshot(path='/mnt/data/DLM-Reports-PR385-Detail-Verified.png',full_page=True)
 page.locator('#reportsHomeLink').click(); page.wait_for_timeout(100)
 assert page.locator('.dlm-report-sidebar').count()==1
 assert page.locator('.dlm-report-title-line h1').inner_text()=='Reports'
 # GST Sales Register selection also transitions and returns.
 page.locator('[data-report-group="sales"]').click(); page.wait_for_timeout(50)
 page.locator('[data-report="gstSalesRegister"]').click(); page.wait_for_timeout(100)
 assert page.locator('.dlm-report-sidebar').count()==0
 page.locator('#reportsHomeLink').click(); page.wait_for_timeout(50)
 assert page.locator('.dlm-report-sidebar').count()==1
 # every report type click enters detail; iterate through all catalogue buttons.
 page.evaluate("document.querySelectorAll('[data-report-group]').forEach((b,i)=>{if(i===0)b.click()})")
 ids=[]
 for group in page.locator('[data-report-group]').evaluate_all('(els)=>els.map(e=>e.dataset.reportGroup)'):
  page.locator(f'[data-report-group="{group}"]').click(); page.wait_for_timeout(10)
  group_ids=page.locator(f'[data-report-group="{group}"]').evaluate("b=>[...b.parentElement.querySelectorAll('[data-report]')].map(e=>e.dataset.report)")
  for rid in group_ids:
   page.locator(f'[data-report="{rid}"]').click(); page.wait_for_timeout(15)
   ids.append(rid)
   assert page.locator('.dlm-report-sidebar').count()==0, rid
   assert page.locator('#reportsHomeLink').count()==1, rid
   page.locator('#reportsHomeLink').click(); page.wait_for_timeout(10)
   page.locator(f'[data-report-group="{group}"]').click(); page.wait_for_timeout(10)
 print('PASS PR385: landing sidebar visible; report selection hides sidebar; full-width detail; Reports breadcrumb restores sidebar; GST Sales Register follows same behaviour; all',len(ids),'report links enter detail correctly.')
 b.close()
 print('PASS PR385: landing sidebar visible; report selection hides sidebar; full-width detail; Reports breadcrumb restores sidebar; GST Sales Register follows same behaviour; all',len(ids),'report links enter detail correctly.')
 b.close()
