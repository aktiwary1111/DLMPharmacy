import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr456_work/source')
def rd(p):return (root/p).read_text()
html='''<html><head><style>'''+rd('frontend/ApplicationCore.css')+rd('frontend/Pharmacy.css')+rd('frontend/core/ApplicationShell.css')+rd('frontend/Employees/Employees.css')+'''</style></head><body class="v091"><div class="app-shell dlm-shell"><main><div id="app"></div><footer class="application-footer"></footer></main></div><script>'''+rd('frontend/Employees/Employees.js')+'''</script></body></html>'''
branches=[{'id':1,'name':'Maker','code':'MAIN'},{'id':2,'name':'Warehouse','code':'WH'}]
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=await b.new_page(viewport={'width':1200,'height':900});await page.set_content(html)
  await page.evaluate("x=>window.fetch=async()=>new Response(JSON.stringify(x),{status:200})",branches)
  await page.evaluate('window.DLMEmployees.openRegistration()');await page.wait_for_timeout(100)
  await page.locator('#employeeRoleSummary').click();await page.locator('#employeeRoleSearch').fill('pharm')
  roles=await page.locator('.employee-role-option:visible').count();assert roles==1
  await page.locator('#employeeRoleSearch').fill('')
  await page.locator('.employee-role-option input').first.check();await page.locator('#employeeRoleSummary').click()
  await page.locator('#employeeBranchSummary').click();await page.locator('#employeeBranchSearch').fill('ware')
  branchopts=await page.locator('.employee-branch-option:visible').count();assert branchopts==1
  await page.locator('#employeeBranchSearch').fill('')
  await page.locator('.employee-branch-option input').first.check()
  default=await page.locator('#employeeDefaultBranch option').all_text_contents()
  val=await page.locator('#employeeDefaultBranch').input_value()
  assert len(default)==2 and val=='1'
  print({'role_search_results':roles,'branch_search_results':branchopts,'default_branch_options':default,'default_branch_value':val,'pass':True})
  await b.close()
asyncio.run(main())
