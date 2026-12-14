#!/usr/bin/env python3
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
css=(ROOT/'frontend/Billing/DownloadBill.css').read_text()
js=(ROOT/'frontend/Billing/DownloadBill.js').read_text()
html='''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;font:14px Arial;color:#173d68}body{display:flex;flex-direction:column}#nav{height:9vh;flex:0 0 9vh;background:#0c4778}#app{height:calc(100vh - 12vh);min-height:0;flex:1 1 auto}footer{height:3vh;flex:0 0 3vh;background:#edf8f6}
</style><style>'''+css+'''</style></head><body><header id="nav"></header><section id="app"></section><footer>© 2026 DLMClinicFlow</footer><script>window.DLMBilling={view(){},send(){},downloadFormat(){}};</script><script>'''+js+'''</script><script>window.DLMDownloadBillPage.render(29,{bill_number:'BILL00000029'});</script></body></html>'''
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 try:
  page=browser.new_page(viewport={'width':1440,'height':900})
  page.set_content(html,wait_until='load')
  res=page.evaluate('''()=>({title:document.querySelector('h1')?.textContent, hero:!!document.querySelector('.dlm-bill-download-hero'),note:!!document.querySelector('.dlm-bill-download-note'),cards:document.querySelectorAll('.dlm-bill-format-grid button').length,actions:[...document.querySelectorAll('.dlm-bill-download-heading-actions button')].map(x=>x.textContent.trim()),horizontal:document.documentElement.scrollWidth>innerWidth,vertical:document.documentElement.scrollHeight>innerHeight,app:document.querySelector('#app').getBoundingClientRect().toJSON(),page:document.querySelector('.dlm-bill-download-v237').getBoundingClientRect().toJSON()})''')
  assert res['title']=='Download BILL00000029',res
  assert not res['hero'] and not res['note'],res
  assert res['cards']==3,res
  assert res['actions']==['← Back to Bill','Send Bill'],res
  assert not res['horizontal'],res
  assert not res['vertical'],res
  assert 'PATIENT-READY DOCUMENT' not in js and 'One bill, one source of truth' not in js
  print('PASS: dedicated Download Bill page renders without summary/note boxes; three format actions preserved; heading actions present.')
  print('PASS: 1440x900 fixture has no horizontal or vertical page scrolling.')
  print('METRICS:',res)
  page.set_viewport_size({'width':1440,'height':580})
  page.wait_for_timeout(50)
  print('SHORT VIEWPORT:',page.evaluate('''()=>({scrollHeight:document.documentElement.scrollHeight,clientHeight:document.documentElement.clientHeight,horizontal:document.documentElement.scrollWidth>innerWidth})'''))
  page.close()
 finally: browser.close()
