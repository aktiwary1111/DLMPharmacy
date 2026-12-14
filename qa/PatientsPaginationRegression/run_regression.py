"""Patients pagination/row-fit regression harness for PR-296.

Uses the exact fitPatientRows() function from frontend/Patients.js and the
actual Patients.css, rendered in Chromium with a minimal version of the Patients
page shell. Viewport sizes approximate zoom-related workspace reductions; they
are not a substitute for checking browser zoom in the full running application.
Requires Python Playwright and /usr/bin/chromium.
"""
from pathlib import Path
import json
import sys
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
JS = (ROOT / "frontend/Patients.js").read_text(encoding="utf-8")
CSS = (ROOT / "frontend/Patients.css").read_text(encoding="utf-8")
START = JS.index("function fitPatientRows(){")
END = JS.index("  function schedulePatientRowFit(){", START)
FIT_FUNCTION = JS[START:END]

HTML = f'''<!doctype html><html><head><meta charset="utf-8"><style>
{CSS}
html,body{{margin:0;width:100%;height:100%;overflow:hidden}}
body.v091{{height:100vh;--dlm-page-header:6vh;--dlm-page-inset:0;--dlm-pagination-row:3vh}}
#app{{height:100vh}}
.v091-patient-page.patients-page{{height:100%!important}}
.v091-patient-frame.dlm-standard-landing-page{{height:100%!important}}
.patient-page-header{{height:6vh}}
.v091-patient-record{{height:100%!important;min-height:0!important}}
.v091-list-head{{height:30px}}
.v091-table-area{{height:100%!important;min-height:0}}
.v091-pager{{height:30px!important;min-height:30px!important}}
.v091-table-head{{height:26px!important;min-height:26px!important}}
.v091-table-body{{height:100%!important;min-height:0!important}}
.v091-table-row{{min-height:32px!important}}
</style></head><body class="v091"><div id="app"><div class="page v091-patient-page patients-page"><div class="v091-patient-frame patients-frame dlm-standard-landing-page"><section class="patient-page-header"></section><section class="v091-patient-record"><section class="v091-list-head"></section><section class="v091-table-area"><div class="v091-table-scroll"><div id="v091PatientTableHead" class="v091-table-head"></div><div id="v091PatientListBody" class="v091-table-body"></div></div></section><section class="v091-pager"></section></section></div></div></div><script>
window.v091PatientState={{size:10}};let patientFitFrame=0;
{FIT_FUNCTION}
function runCase(size,count){{
  window.v091PatientState.size=size;
  const body=document.getElementById('v091PatientListBody');body.innerHTML='';
  for(let i=0;i<count;i++){{const row=document.createElement('div');row.className='v091-table-row';row.innerHTML='<div class="v091-table-cell">Patient '+i+'</div>';body.appendChild(row)}}
  fitPatientRows();
  return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{{
    const area=document.querySelector('.v091-table-area'),scroll=document.querySelector('.v091-table-scroll'),pager=document.querySelector('.v091-pager');
    const rows=[...body.children];
    resolve({{size,count,areaClient:area.clientHeight,areaScroll:area.scrollHeight,scrollClient:scroll.clientHeight,scrollHeight:scroll.scrollHeight,bodyClient:body.clientHeight,bodyScroll:body.scrollHeight,fit:body.classList.contains('v091-page-fit'),overflow:area.classList.contains('v091-fit-overflow'),lastRowBottom:rows.length?rows[rows.length-1].getBoundingClientRect().bottom:0,pagerTop:pager.getBoundingClientRect().top,rowHeights:rows.map(r=>Math.round(r.getBoundingClientRect().height*100)/100),horizontal:document.documentElement.scrollWidth>document.documentElement.clientWidth}});
  }})));
}}
</script></body></html>'''

def main():
    results=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path="/usr/bin/chromium",args=["--no-sandbox","--disable-dev-shm-usage"])
        page=browser.new_page(viewport={"width":1819,"height":830})
        page.set_content(HTML)
        viewports=[(1819,830,"100%-workspace-proxy"),(1654,755,"110%-workspace-proxy"),(1455,664,"125%-workspace-proxy"),(1455,560,"tight-workspace"),(1455,400,"very-tight-workspace")]
        for width,height,label in viewports:
            page.set_viewport_size({"width":width,"height":height})
            for size in (10,15,20):
                for count in sorted(set((size,min(size,7)))):
                    item=page.evaluate("([s,n])=>runCase(s,n)",[size,count])
                    item.update({"viewport":label,"viewportSize":[width,height]})
                    item["pagerOverlap"]=item["fit"] and item["lastRowBottom"]>item["pagerTop"]+1
                    results.append(item)
        browser.close()

    failures=[]
    # For a fixed selected page size/workspace, partial pages must keep the same
    # row-slot height as full pages; row count must not become the divisor.
    for label in {r["viewport"] for r in results}:
        for size in (10,15,20):
            pair=[r for r in results if r["viewport"]==label and r["size"]==size]
            heights={r["count"]:r["rowHeights"][0] for r in pair if r["rowHeights"]}
            if size in heights and min(size,7) in heights and abs(heights[size]-heights[min(size,7)])>1:
                failures.append({"test":"partial-page-row-fit","viewport":label,"size":size,"heights":heights})
    for r in results:
        if r["horizontal"]: failures.append({"test":"horizontal-overflow","case":r})
        if r["pagerOverlap"]: failures.append({"test":"pager-overlap","case":r})
        if r["rowHeights"] and max(r["rowHeights"])-min(r["rowHeights"])>1:
            failures.append({"test":"unequal-row-heights","case":r})
    tight=[r for r in results if r["viewport"]=="very-tight-workspace" and r["size"]==20 and r["count"]==20]
    if not any(r["overflow"] for r in tight): failures.append({"test":"natural-overflow-fallback-not-triggered","cases":tight})

    report={"suite":"Patients pagination/row-fit regression","cases":len(results),"failures":failures,"status":"PASS" if not failures else "FAIL","note":"Viewport-size proxies validate geometry only; full-application browser zoom and Maven build remain separate checks.","results":results}
    output=Path(__file__).with_name("regression-report.json")
    output.write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps({"status":report["status"],"cases":len(results),"failures":len(failures),"report":str(output)},indent=2))
    if failures: raise SystemExit(1)

if __name__=="__main__":
    main()
