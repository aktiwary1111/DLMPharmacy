from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path('/mnt/data/pr450_work/source')
base=['frontend/ApplicationCore.css','frontend/Pharmacy.css']
fixtures={
 '/api/v1/pharmacy/opening-stock':[
  {'id':1,'entry_number':'OS-001','opening_date':'2026-12-01','line_count':2,'total_units':120,'status':'DRAFT'},
  {'id':2,'entry_number':'OS-002','opening_date':'2026-12-02','line_count':1,'total_units':50,'status':'POSTED'},
  {'id':3,'entry_number':'OS-003','opening_date':'2026-12-03','line_count':3,'total_units':200,'status':'POSTED'}],
 '/api/v1/pharmacy/medicines':[{'id':10,'medicine_name':'Paracetamol','sku':'SKU-001'}],
 '/api/v1/pharmacy/blocked-stock':[
  {'id':11,'block_number':'BS-001','medicine_name':'Paracetamol','batch_number':'B-101','quantity_blocked':20,'quantity_released':5,'quantity_disposed':0,'remaining_quantity':15,'reason':'Quality Hold','status':'PARTIALLY_RELEASED'},
  {'id':12,'block_number':'BS-002','medicine_name':'Amoxicillin','batch_number':'B-202','quantity_blocked':10,'quantity_released':0,'quantity_disposed':0,'remaining_quantity':10,'reason':'Damaged Packaging','status':'OPEN'}],
 '/api/v1/pharmacy/inventory/available-batches':[{'batch_id':99,'medicine_name':'Paracetamol','batch_number':'B-101','saleable_quantity':100}]
}
for module,cls,kind in [('OpeningStock','pharmacy-opening-stock','os'),('BlockedStock','pharmacy-blocked-stock','bs')]:
 css='\n'.join((root/p).read_text() for p in base)+ (root/f'frontend/{module}/{module}.css').read_text()
 js=(root/f'frontend/{module}/{module}.js').read_text()
 html=f'''<!doctype html><html><head><meta charset="utf-8"><style>html,body{{margin:0;width:100%;height:100%;font-family:Arial,sans-serif}}#app{{height:100vh;min-height:0}}</style><style>{css}</style></head><body><div id="app"></div><script>
window.toast=(m)=>{{window.__toast=m}};window.DLMApplicationRouter={{canOperate:()=>true}};
const fixtures={fixtures!r};window.fetch=async(url,opts={{}})=>{{const data=fixtures[url]??(url.includes('/opening-stock/')?{{id:1,lines:[]}}:[]);return {{status:200,ok:true,text:async()=>JSON.stringify(data)}}}};
</script><script>{js}</script></body></html>'''
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,executable_path="/usr/bin/chromium",args=["--no-sandbox"])
  results=[]
  for w,h in [(1774,889),(1366,768),(1024,768),(768,1024),(480,900)]:
   page=browser.new_page(viewport={'width':w,'height':h})
   page.set_content(html,wait_until='load')
   page.evaluate('window.DLMOpeningStock?.openLanding() || window.DLMBlockedStock?.openLanding()')
   page.wait_for_timeout(100)
   assert page.locator('.inventory-kpi').count()==4,(module,w,'kpi')
   assert page.locator('.inventory-table').count()==1,(module,w,'table')
   assert page.locator(f'#{kind}Search').count()==1
   # Search and clear
   page.locator(f'#{kind}Search').fill('no-match')
   assert page.locator('.inventory-table tbody .empty').count()==1
   page.locator(f'#{kind}Clear').click()
   # Column filtering, sorting and clear controls
   first_filter=page.locator(f'[data-{kind}-filter]').first
   first_filter.click()
   page.locator('.inventory-filter-pop input').fill('OS-001' if module=='OpeningStock' else 'BS-001')
   page.locator('.inventory-filter-pop [data-apply]').click()
   assert page.locator('.inventory-table tbody tr').count()==1
   page.locator(f'#{kind}Clear').click()
   page.locator(f'[data-{kind}-sort]').first.click()
   # Column menu is functional and does not remove every column.
   page.locator(f'#{kind}ColumnsButton').click()
   assert page.locator(f'#{kind}ColumnsMenu input').count()>=4
   page.locator(f'#{kind}ColumnsMenu input').first.uncheck()
   assert page.locator('.inventory-table th').count()>=3
   # Preserve form workflow.
   if module=='OpeningStock':
    page.locator('#newOS').click(); assert page.locator('#osLines').count()==1 and page.locator('#save').count()==1
   else:
    page.locator('[data-close][data-kind]').first.evaluate('(el)=>el.click()'); assert page.locator('#ioModalConfirm').count()==1
    page.locator('#ioModalCancel').click()
    page.locator('#newBlock').click(); assert page.locator('#saveBlock').count()==1
   # landing screenshot
   page.evaluate('window.DLMOpeningStock?.openLanding() || window.DLMBlockedStock?.openLanding()')
   page.wait_for_timeout(80)
   if w==1774: page.screenshot(path=f'/mnt/data/pr450_work/{module}-PR450.png',full_page=True)
   results.append({'module':module,'viewport':f'{w}x{h}','cards':4,'table':True,'search_clear_sort_columns':True,'form_preserved':True})
   page.close()
  browser.close()
 print(results)
