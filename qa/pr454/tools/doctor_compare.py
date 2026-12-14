from pathlib import Path
import asyncio
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr454_impl/source/frontend')
css='\n'.join((root/x).read_text() for x in ['ApplicationCore.css','Pharmacy.css','core/ApplicationShell.css','Doctors/Doctors.css'])
js=(root/'Doctors/Doctors.js').read_text()
html=f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><header class="approved-header dlm-header"><div style="height:100%;display:flex;align-items:center;padding:0 18px;color:#fff;font-weight:800;font-size:22px">🌿 DLM Pharmacy <nav style="margin-left:auto;font-size:12px">Dashboard　Medicine Master　Suppliers　Customers　Billing　Accounting　Reports　Stock　Purchases　Administration</nav></div></header><div class="app-shell dlm-shell"><main><div id="app"></div><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><script>window.toast=()=>{{}};window.fetch=async()=>({{ok:true,status:200,text:async()=>JSON.stringify([])}});</script><script>{js}</script><script>window.DLMDoctors.openRegistration(false);</script></body></html>'''
async def go():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  page=await b.new_page(viewport={'width':1800,'height':900})
  await page.set_content(html,wait_until='domcontentloaded');await page.wait_for_timeout(100)
  await page.screenshot(path='/mnt/data/pr454_impl/RegisterDoctor-Reference.png',full_page=True)
  print(await page.locator('#app').inner_text())
  await b.close()
asyncio.run(go())
