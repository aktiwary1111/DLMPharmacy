from pathlib import Path
root=Path(__file__).resolve().parents[1]
front=root/'frontend'; back=root/'backend/src/main/resources/static'
checks=[]
def check(name,ok):
    checks.append((name,bool(ok)))
js=(front/'Reports/Reports.js').read_text()
css=(front/'Reports/Reports.css').read_text()
router=(front/'core/ApplicationRouter.js').read_text()
html=(front/'index.html').read_text()
check('Reports page owns a dedicated JavaScript file',(front/'Reports/Reports.js').is_file())
check('Reports page owns a dedicated CSS file',(front/'Reports/Reports.css').is_file())
check('Reports module exposes only its own landing entry point','window.DLMReports={openLanding}' in js)
check('Reports module does not call other page modules',not any(x in js for x in ['DLMInventory','DLMPurchases','DLMPharmacyBillsRegister','DLMStockAlerts','DLMPurchaseReturns']))
check('Reports module accesses APIs directly and independently',"const API='/api/v1/pharmacy'" in js and 'fetch(API+' in js)
check('Reports route is registered in application router','reports:()=>{const page=window.DLMReports' in router)
check('Reports navigation item is visible','[\'reports\',\'▤\',\'Reports\']' in router)
check('Reports assets are loaded by application shell','/Reports/Reports.js' in html and '/Reports/Reports.css' in html)
check('GST filing outputs are not falsely enabled',"['gstr1json','GSTR-1 JSON Export'" in js and "'planned'" in js and 'No filing output available' in js)
check('P&L report is marked for implementation','[\'pnl\',\'Profit & Loss\'' in js and "'planned'" in js)
for rel in ['Reports/Reports.js','Reports/Reports.css','index.html','core/ApplicationRouter.js']:
    check(f'Frontend/backend static parity: {rel}',(front/rel).read_bytes()==(back/rel).read_bytes())
for name,ok in checks: print(('PASS' if ok else 'FAIL')+' '+name)
print(f'RESULT: {sum(ok for _,ok in checks)}/{len(checks)} checks passed')
raise SystemExit(0 if all(ok for _,ok in checks) else 1)
