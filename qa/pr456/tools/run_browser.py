from pathlib import Path
import asyncio, json
from playwright.async_api import async_playwright
root=Path('/mnt/data/pr455_work/source/frontend')
core=(root/'ApplicationCore.css').read_text(); pharmacy=(root/'Pharmacy.css').read_text(); shell=(root/'core/ApplicationShell.css').read_text()
employee_css=(root/'Employees/Employees.css').read_text(); product_css=(root/'AddProduct.css').read_text()
employee_js=(root/'Employees/Employees.js').read_text(); product_js=(root/'AddProduct.js').read_text()
import base64
logo64=base64.b64encode((root/'dlm-leaf-logo.png').read_bytes()).decode()
header=f'''<header class="approved-header dlm-header"><div class="dlm-header-row"><button class="dlm-brand" type="button"><img class="dlm-brand-logo" src="data:image/png;base64,{logo64}" alt="DLM Pharmacy logo"><span class="dlm-brand-copy"><strong>DLM Pharmacy</strong><small>आपका स्वास्थ्य, हमारी प्राथमिकता</small></span></button><nav id="nav" class="dlm-main-nav" aria-label="Primary navigation"><button class="dlm-nav-item"><span class="dlm-nav-icon">⌂</span>Dashboard</button><button class="dlm-nav-item"><span class="dlm-nav-icon">▤</span>Medicine Master</button><button class="dlm-nav-item"><span class="dlm-nav-icon">♟</span>Suppliers</button><button class="dlm-nav-item"><span class="dlm-nav-icon">●</span>Customers</button><button class="dlm-nav-item"><span class="dlm-nav-icon">₹</span>Billing</button><button class="dlm-nav-item"><span class="dlm-nav-icon">▧</span>Accounting</button><button class="dlm-nav-item"><span class="dlm-nav-icon">▤</span>Reports</button><button class="dlm-nav-item active"><span class="dlm-nav-icon">▣</span>Stock</button><button class="dlm-nav-item"><span class="dlm-nav-icon">⇧</span>Purchases</button><button class="dlm-nav-item"><span class="dlm-nav-icon">⚙</span>Administration</button></nav><div class="dlm-header-tools"><div class="dlm-account-block"><button id="accountButton" class="dlm-account-button"><span class="user-avatar">S</span><span class="user-copy"><b>Super Admin</b><small>SUPER ADMIN</small></span><span class="user-chevron">⌄</span></button></div></div></div></header>'''
def doc(css,js,call):
 return f'''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>{core}\n{pharmacy}\n{shell}\n{css}\nhtml,body{{width:100%;height:100%;margin:0;overflow:hidden}}.approved-header.dlm-header{{height:var(--dlm-nav);min-height:var(--dlm-nav);background:#064b7e}}.app-shell.dlm-shell{{height:calc(100vh - var(--dlm-nav));min-height:0;display:block;overflow:hidden}}.app-shell.dlm-shell>main{{height:100%;display:grid;grid-template-rows:minmax(0,1fr) var(--dlm-footer);overflow:hidden}}#app{{height:100%;min-height:0;overflow:hidden}}</style></head><body>{header}<div class="app-shell dlm-shell"><main><section id="app"></section><footer class="application-footer">© 2026 DLM Pharmacy. All rights reserved.</footer></main></div><div id="toast"></div><script>{js}</script><script>
window.fetch=async (url,opts={{}})=>{{let data=[]; if(String(url).includes('/business-admin/branches')) data=['Bangalore Main Branch with Extended Regional Name','Pune Central Distribution Branch with Long Descriptor','Hyderabad Regional Branch with Extended Name','Chennai Metropolitan Pharmacy Distribution Centre','Kolkata Eastern Regional Warehouse and Pharmacy','Mumbai Western Regional Pharmacy Operations'].map((name,i)=>({{id:i+1,name,code:['BLR01','PUN02','HYD03','CHE04','KOL05','MUM06'][i]}})); return {{ok:true,status:200,text:async()=>JSON.stringify(data),json:async()=>data}};}};
(async()=>{{{call}}})().catch(e=>window.__harnessError=String(e));
</script></body></html>'''
emp_html=doc(employee_css,employee_js,"await window.DLMEmployees.openRegistration();")
prod_html=doc(product_css,product_js,"await window.DLMAddProduct.open();")
Path('/mnt/data/pr455_work/employee-test.html').write_text(emp_html)
Path('/mnt/data/pr455_work/product-test.html').write_text(prod_html)
async def main():
 results=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for w,h in [(1796,829),(1366,768),(1024,768),(768,1024),(480,900)]:
   page=await browser.new_page(viewport={'width':w,'height':h})
   errors=[]; page.on('pageerror',lambda e: errors.append(str(e)))
   await page.set_content(emp_html,wait_until='domcontentloaded'); await page.wait_for_timeout(250)
   if w==1796:
    # open role and branch pickers, select values to test comma summary and title tooltip.
    await page.evaluate("""() => {document.querySelectorAll('#employeeRoleOptions input[type=checkbox]').forEach((x,i)=>{x.checked=[0,2].includes(i);x.dispatchEvent(new Event('change',{bubbles:true}))});document.querySelectorAll('#employeeBranchOptionList input[type=checkbox]').forEach(x=>{x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))});}""")
    await page.screenshot(path='/mnt/data/pr455_work/PR455-RegisterEmployee-Desktop.png',full_page=True)
   emp=await page.evaluate('''() => {const q=s=>document.querySelector(s), r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:+b.x.toFixed(1),y:+b.y.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1),right:+b.right.toFixed(1)}};const g=q('.employee-access-grid'), rows=q('.employee-access-grid-row-two'), controls=[q('[name=employeeIdDisplay]'),q('#employeeTemporaryPassword'),q('#generateEmployeePassword'),q('#employeeRoleSummary'),q('#employeeBranchSummary'),q('#employeeDefaultBranch')];return {grid:r(g),row2:r(rows),fields:controls.map(r),row1Children:[...g.children].slice(0,3).map(x=>x.className),roleSummary:q('#employeeRoleSummary')?.textContent,branchSummary:q('#employeeBranchSummary')?.textContent,branchTitle:q('#employeeBranchSummary')?.title,branchTextOverflow:q('#employeeBranchSummary')?.scrollWidth>q('#employeeBranchSummary')?.clientWidth,branchTextOverflowStyle:getComputedStyle(q('#employeeBranchSummary')).textOverflow,generatedPassword:!!q('#employeeTemporaryPassword')?.value,footer:r(q('.application-footer')),app:r(q('#app')),scrollWidth:document.documentElement.scrollWidth,gridColumns:getComputedStyle(g).gridTemplateColumns,row2Columns:getComputedStyle(rows).gridTemplateColumns,fieldHeights:controls.map(x=>x?Math.round(x.getBoundingClientRect().height):null)}}''')
   emp_ok=(not errors and len(emp['row1Children'])==3 and emp['fieldHeights'][0]==28 and emp['fieldHeights'][1]==28 and emp['fieldHeights'][3]==28 and emp['fieldHeights'][4]==28 and emp['fieldHeights'][5]==28 and emp['generatedPassword'] and emp['scrollWidth']<=w and emp['branchTextOverflowStyle']=='ellipsis')
   results.append({'page':'employee','viewport':f'{w}x{h}','pass':emp_ok,'runtimeErrors':errors,**emp})
   if w==480: await page.screenshot(path='/mnt/data/pr455_work/PR455-RegisterEmployee-Mobile.png',full_page=True)
   await page.close()
  edit_row="{id:7,employee_id:'EMP0007',login_username:'EMP0007',account_active:true,last_login_at:'2026-12-10',role_codes:'PHARMACIST,ACCOUNTANT',branch_ids:'1,2',default_branch_id:1,first_name:'Test',last_name:'Employee',age:30,mobile:'9876543210'}"
  edit_html=emp_html.replace('await window.DLMEmployees.openRegistration();',f'await window.DLMEmployees.openRegistration({edit_row});')
  page=await browser.new_page(viewport={'width':1366,'height':768}); errors=[]; page.on('pageerror',lambda e: errors.append(str(e)))
  await page.set_content(edit_html,wait_until='domcontentloaded'); await page.wait_for_timeout(300)
  edit_metrics=await page.evaluate("""() => ({title:document.querySelector('h1')?.textContent,accessRows:document.querySelectorAll('.employee-access-grid-row-two').length,metaRow:!!document.querySelector('.employee-access-account-meta'),firstRowColumns:getComputedStyle(document.querySelector('.employee-access-grid')).gridTemplateColumns,role:document.querySelector('#employeeRoleSummary')?.textContent,branch:document.querySelector('#employeeBranchSummary')?.textContent,defaultBranch:document.querySelector('#employeeDefaultBranch')?.value,passwordActions:document.querySelector('.employee-password-actions')?.textContent||document.querySelector('.employee-password-action-note')?.textContent,generatedPasswordField:!!document.querySelector('#employeeTemporaryPassword')})""")
  edit_ok=(not errors and edit_metrics['title']=='Edit Employee' and edit_metrics['accessRows']==2 and edit_metrics['metaRow'] and edit_metrics['defaultBranch']=='1' and not edit_metrics['generatedPasswordField'] and 'Manage from Employee List' in edit_metrics['passwordActions'])
  results.append({'page':'employeeEdit','viewport':'1366x768','pass':edit_ok,'runtimeErrors':errors,'checks':edit_metrics})
  await page.close()
  for w,h in [(1796,829),(1366,768),(1024,768),(768,1024),(480,900),(480,600)]:
   page=await browser.new_page(viewport={'width':w,'height':h})
   errors=[]; page.on('pageerror',lambda e: errors.append(str(e)))
   await page.set_content(prod_html,wait_until='domcontentloaded'); await page.wait_for_timeout(300)
   metrics=await page.evaluate('''() => {const q=s=>document.querySelector(s),r=e=>{const b=e.getBoundingClientRect();return {x:+b.x.toFixed(1),y:+b.y.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1),right:+b.right.toFixed(1),bottom:+b.bottom.toFixed(1)}};const page=q('.ap-page'),scroll=q('.ap-scroll'),actions=q('.ap-actions'),cancel=q('#mmCancel'),save=q('button[type=submit][form=mmForm]'),footer=q('.application-footer');return {pageRect:r(page),scroll:r(scroll),scrollHeight:scroll.scrollHeight,clientHeight:scroll.clientHeight,actions:r(actions),cancel:r(cancel),save:r(save),footer:r(footer),documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth}}''')
   ok=metrics['cancel']['bottom']<=metrics['footer']['y']+0.5 and metrics['save']['bottom']<=metrics['footer']['y']+0.5 and metrics['actions']['y']>=metrics['scroll']['y']+metrics['scroll']['h']-0.5 and metrics['documentWidth']<=w and not errors
   results.append({'page':'addProduct','viewport':f'{w}x{h}','pass':ok,'runtimeErrors':errors,**metrics})
   if (w,h)==(1796,829): await page.screenshot(path='/mnt/data/pr455_work/PR455-AddProduct-Desktop.png',full_page=True)
   if (w,h)==(480,600): await page.screenshot(path='/mnt/data/pr455_work/PR455-AddProduct-Mobile.png',full_page=True)
   await page.close()
  await browser.close()
 Path('/mnt/data/pr455_work/source/qa/pr455/PR455-browser-results.json').write_text(json.dumps(results,indent=2))
 print(json.dumps(results,indent=2))
asyncio.run(main())
