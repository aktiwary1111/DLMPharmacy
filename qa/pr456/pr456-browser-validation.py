import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr456_work/source')
def rd(p):return (root/p).read_text()
header='''<header class="dlm-topbar"><div class="dlm-brand"><span class="dlm-logo">✚</span><div><b>DLM Pharmacy</b><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></div></div><nav>Dashboard　 Medicine Master　 Suppliers　 Customers　 Billing　 Accounting　 Reports　 Stock　 Purchases　 Administration</nav><div class="dlm-user">S　 Super Admin</div></header>'''
html='''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'''+rd('frontend/ApplicationCore.css')+rd('frontend/Pharmacy.css')+rd('frontend/core/ApplicationShell.css')+rd('frontend/Employees/Employees.css')+'''
html,body{margin:0;width:100%;height:100%;overflow:hidden}.dlm-topbar{height:70px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 16px;background:linear-gradient(90deg,#073f75,#08618b);color:#fff;font:700 11px Segoe UI,Arial}.dlm-brand{display:flex;align-items:center;gap:10px;min-width:240px}.dlm-logo{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#0b877b;font-size:26px}.dlm-brand b{display:block;font-size:22px}.dlm-brand small{display:block;color:#8de8e1}.dlm-topbar nav{margin:0;white-space:nowrap;font-size:10px}.dlm-user{white-space:nowrap}.app-shell.dlm-shell{height:calc(100vh - 70px)}
</style></head><body class="v091">'''+header+'''<div class="app-shell dlm-shell"><main><div id="app"></div><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><script>'''+rd('frontend/Employees/Employees.js')+'''</script></body></html>'''
branches=[{'id':1,'name':'Maker','code':'MAIN'},{'id':2,'name':'Warehouse','code':'WH'},{'id':3,'name':'Retail Branch North','code':'NORTH'}]
async def main():
 results=[]
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for w,h in [(1796,889),(1366,768),(1024,768),(768,1024),(480,900)]:
   page=await b.new_page(viewport={'width':w,'height':h})
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   await page.set_content(html,wait_until='domcontentloaded')
   await page.evaluate("""(branches)=>{window.fetch=async()=>new Response(JSON.stringify(branches),{status:200,headers:{'Content-Type':'application/json'}})}""",branches)
   await page.evaluate('window.DLMEmployees.openRegistration()')
   await page.wait_for_timeout(100)
   await page.locator('#employeeRoleSummary').click()
   if w==1796: await page.screenshot(path='/mnt/data/pr456_work/PR456-Roles-Dropdown.png',full_page=True)
   await page.locator('.employee-role-option input').nth(0).check()
   await page.locator('.employee-role-option input').nth(1).check()
   role_summary=await page.locator('#employeeRoleSummary').evaluate('(e)=>({text:e.textContent,title:e.title,expanded:e.getAttribute("aria-expanded")})')
   role_opt=await page.locator('.employee-role-option').first.evaluate('e=>{let a=e.getBoundingClientRect(),b=e.querySelector("input").getBoundingClientRect(),c=e.querySelector("span").getBoundingClientRect();return {rowHeight:a.height,checkboxWidth:b.width,checkboxHeight:b.height,checkboxBeforeText:b.left<c.left,gap:c.left-b.right}}')
   await page.locator('#employeeRoleSummary').click()
   await page.locator('#employeeBranchSummary').click()
   await page.locator('.employee-branch-option input').nth(0).check()
   await page.locator('.employee-branch-option input').nth(1).check()
   branch_summary=await page.locator('#employeeBranchSummary').evaluate('(e)=>({text:e.textContent,title:e.title,expanded:e.getAttribute("aria-expanded")})')
   branch_opt=await page.locator('.employee-branch-option').first.evaluate('e=>{let a=e.getBoundingClientRect(),b=e.querySelector("input").getBoundingClientRect(),c=e.querySelector("span").getBoundingClientRect();return {rowHeight:a.height,checkboxWidth:b.width,checkboxHeight:b.height,checkboxBeforeText:b.left<c.left,gap:c.left-b.right}}')
   if w==1796:
    await page.screenshot(path='/mnt/data/pr456_work/PR456-Branches-Dropdown.png',full_page=True)
    # close dropdowns and save a clean full-page screenshot
    await page.locator('#employeeBranchSummary').click()
    await page.screenshot(path='/mnt/data/pr456_work/PR456-RegisterEmployee-Desktop.png',full_page=True)
   if w==480:
    await page.screenshot(path='/mnt/data/pr456_work/PR456-RegisterEmployee-Mobile.png',full_page=True)
   doc=await page.evaluate('({width:document.documentElement.scrollWidth,viewport:innerWidth})')
   passed=(not errors and role_opt['checkboxBeforeText'] and branch_opt['checkboxBeforeText'] and role_opt['rowHeight']==32 and branch_opt['rowHeight']==32 and role_opt['checkboxWidth']==15 and role_opt['checkboxHeight']==15 and branch_opt['checkboxWidth']==15 and branch_opt['checkboxHeight']==15 and len(role_summary['title'].split(','))==2 and len(branch_summary['title'].split(','))==2 and doc['width']<=doc['viewport'])
   results.append({'viewport':f'{w}x{h}','pass':passed,'runtime_errors':errors,'role_summary':role_summary,'branch_summary':branch_summary,'role_option':role_opt,'branch_option':branch_opt,'document_width':doc})
   await page.close()
  await b.close()
 Path('/mnt/data/pr456_work/browser-results.json').write_text(json.dumps(results,indent=2))
 print(json.dumps(results,indent=2))
 assert all(x['pass'] for x in results)
asyncio.run(main())
