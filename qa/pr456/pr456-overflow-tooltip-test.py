import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr456_work/source')
def rd(p):return (root/p).read_text()
html='''<!doctype html><html><head><meta charset="utf-8"><style>'''+rd('frontend/ApplicationCore.css')+rd('frontend/Pharmacy.css')+rd('frontend/core/ApplicationShell.css')+rd('frontend/Employees/Employees.css')+'''</style></head><body class="v091"><div class="app-shell dlm-shell"><main><div id="app"></div><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><script>'''+rd('frontend/Employees/Employees.js')+'''</script></body></html>'''
branches=[{'id':i,'name':f'Long Regional Distribution Warehouse Branch {i:02d}','code':f'BR{i:02d}'} for i in range(1,13)]
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for w in [1024,480]:
   page=await b.new_page(viewport={'width':w,'height':900})
   await page.set_content(html)
   await page.evaluate("""(x)=>{window.fetch=async()=>new Response(JSON.stringify(x),{status:200,headers:{'Content-Type':'application/json'}})}""",branches)
   await page.evaluate('window.DLMEmployees.openRegistration()');await page.wait_for_timeout(100)
   await page.locator('#employeeBranchSummary').click()
   for i in range(len(branches)): await page.locator('.employee-branch-option input').nth(i).check()
   d=await page.locator('#employeeBranchSummary').evaluate('e=>({text:e.textContent,title:e.title,overflow:getComputedStyle(e).textOverflow,whiteSpace:getComputedStyle(e).whiteSpace,client:e.clientWidth,scroll:e.scrollWidth})')
   assert d['title']==d['text'] and d['overflow']=='ellipsis' and d['whiteSpace']=='nowrap' and d['scroll']>d['client']
   print(w,json.dumps(d))
  await b.close()
asyncio.run(main())
