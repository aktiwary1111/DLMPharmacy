"""Full-shell Chromium regression for Patients pagination/row fitting.

The real runtime index, CSS, and JavaScript are loaded inline from the project
static resources. API calls are mocked with deterministic patient records so the
suite exercises the application shell and actual Patients page code without a DB.
Zoom-equivalent contexts use CSS viewport dimensions and matching DPR to model
desktop zoom's reduced CSS viewport; these are not native Chrome UI zoom controls.
Requires Python Playwright and Chromium.
"""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import json, sys, re
from playwright.sync_api import sync_playwright

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "backend/src/main/resources/static"
OUTPUT = Path(__file__).with_name("full-shell-regression-report.json")

def make_html():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    def inline_css(match):
        href = re.search(r'href=["\']([^"\']+)', match.group(0)).group(1).split("?")[0].lstrip("/")
        path = ROOT / href
        return f"<style>/* {href} */\n{path.read_text(encoding='utf-8') if path.exists() else ''}\n</style>"
    html = re.sub(r'<link\b(?=[^>]*rel=["\']stylesheet["\'])[^>]*>', inline_css, html, flags=re.I)
    mock = r'''<script>(()=>{const patients=[];for(let i=1;i<=43;i++)patients.push({id:i,first_name:'Patient'+i,last_name:'Test',mrn:'MRN'+String(i).padStart(4,'0'),mobile:'900000'+String(i).padStart(4,'0'),email:'p'+i+'@example.test',gender:i%2?'Female':'Male',date_of_birth:'1990-01-01',age_years:36,blood_group:'O+',registration_date:'2026-01-01',last_visit_date:'2026-10-01',active:true});window.fetch=async function(url){url=String(url);let d={};if(url.includes('/api/v1/auth/me'))d={username:'admin',displayName:'Admin User',roles:['ADMIN']};else if(url.includes('/api/v1/context/branches'))d=[{id:1,name:'Test Branch'}];else if(url.includes('/api/v1/context'))d={activeBranch:{id:1,name:'Test Branch'},branches:[{id:1,name:'Test Branch'}]};else if(url.includes('/api/v1/security/effective-access'))d={pages:{}};else if(url.includes('/api/v1/settings'))d={};else if(url.includes('/api/v1/patients')){const u=new URL(url,'http://test/'),p=Number(u.searchParams.get('page')||0),s=Number(u.searchParams.get('size')||10);d={items:patients.slice(p*s,(p+1)*s),total:patients.length,page:p,size:s,totalPages:Math.ceil(patients.length/s)}}return new Response(JSON.stringify(d),{status:200,headers:{'Content-Type':'application/json'}})}})();</script>'''
    first = re.search(r'<script\b', html, re.I)
    html = html[:first.start()] + mock + html[first.start():]
    def inline_js(match):
        src = re.search(r'src=["\']([^"\']+)', match.group(0)).group(1).split("?")[0].lstrip("/")
        path = ROOT / src
        if not path.exists():
            return f'<script>console.warn("missing runtime asset: {src}")</script>'
        js = path.read_text(encoding="utf-8").replace("</script", "<\\/script")
        return f"<script>/* {src} */\n{js}\n</script>"
    return re.sub(r'<script\b[^>]*\bsrc=["\'][^"\']+["\'][^>]*>\s*</script>', inline_js, html, flags=re.I|re.S)

HTML = make_html()
ZOOMS = [
    ("90%", 2133, 1200, 0.90),
    ("100%", 1920, 1080, 1.00),
    ("105%", 1829, 1029, 1.05),
    ("110%", 1745, 982, 1.10),
    ("120%", 1600, 900, 1.20),
    ("125%", 1536, 864, 1.25),
    ("135%", 1422, 800, 1.35),
    ("150%", 1280, 720, 1.50),
    ("175%", 1097, 617, 1.75),
    ("200%", 960, 540, 2.00),
    ("250%", 768, 432, 2.50),
]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage"])
    results, errors = [], []
    for zoom, width, height, dpr in ZOOMS:
        context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=dpr)
        page = context.new_page()
        console_errors, page_errors = [], []
        page.on("console", lambda msg, out=console_errors: out.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda exc, out=page_errors: out.append(str(exc)))
        page.set_content(HTML, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_selector(".v091-patient-page", timeout=20000)
        page.wait_for_function("document.querySelectorAll('#v091PatientListBody .v091-table-row').length > 0", timeout=20000)
        page.wait_for_timeout(300)
        for size in (10, 15, 20):
            page.select_option("#v091PageSize", str(size))
            page.wait_for_timeout(200)
            metric = page.evaluate('''([zoom,width,height,dpr])=>{const q=s=>document.querySelector(s),area=q('.v091-table-area'),scroll=q('.v091-table-scroll'),body=q('#v091PatientListBody'),pager=q('.v091-pager'),rows=[...body.querySelectorAll('.v091-table-row')];return {zoom,width,height,dpr:window.devicePixelRatio,innerWidth,innerHeight,size:Number(q('#v091PageSize').value),rowCount:rows.length,fit:body.classList.contains('v091-page-fit'),overflow:body.scrollHeight>body.clientHeight+1,areaClient:area.clientHeight,areaScroll:area.scrollHeight,areaOverflowY:getComputedStyle(area).overflowY,bodyClient:body.clientHeight,bodyScroll:body.scrollHeight,bodyOverflowY:getComputedStyle(body).overflowY,scrollClient:scroll.clientHeight,scrollHeight:scroll.scrollHeight,documentScrollWidth:document.documentElement.scrollWidth,documentClientWidth:document.documentElement.clientWidth,documentScrollHeight:document.documentElement.scrollHeight,documentClientHeight:document.documentElement.clientHeight,pagerTop:pager.getBoundingClientRect().top,rowHeight:rows[0]?.getBoundingClientRect().height,unequalRowHeights:rows.length?Math.max(...rows.map(r=>r.getBoundingClientRect().height))-Math.min(...rows.map(r=>r.getBoundingClientRect().height)):0,lastRowBottom:rows.length?rows[rows.length-1].getBoundingClientRect().bottom:null,horizontal:document.documentElement.scrollWidth>document.documentElement.clientWidth,summary:q('#v091PatientSummary')?.textContent}}''', [zoom, width, height, dpr])
            results.append(metric)
            if metric["unequalRowHeights"] > 1:
                errors.append({"test":"uniform-row-height", "case":metric})
            if metric["horizontal"]:
                errors.append({"test":"no-horizontal-scroll", "case":metric})
            if metric["lastRowBottom"] is not None and metric["fit"] and metric["lastRowBottom"] > metric["pagerTop"] + 1:
                errors.append({"test":"pager-does-not-overlap-fitted-rows", "case":metric})
            if zoom in ("90%", "100%", "105%", "110%", "120%", "125%") and metric["documentScrollHeight"] > metric["documentClientHeight"] + 1:
                errors.append({"test":"no-document-vertical-scroll-through-125", "case":metric})
        # Last page has 3 records at size 20 (43 total). It must keep the same
        # row slot as a full page, and fit at standard workspace height.
        page.select_option("#v091PageSize", "20")
        page.evaluate("v091LoadPatients(2)")
        page.wait_for_timeout(300)
        partial = page.evaluate('''()=>{const b=document.querySelector('#v091PatientListBody'),rows=[...b.querySelectorAll('.v091-table-row')];return {size:Number(document.querySelector('#v091PageSize').value),rows:rows.length,rowHeight:rows[0]?.getBoundingClientRect().height,fit:b.classList.contains('v091-page-fit'),summary:document.querySelector('#v091PatientSummary').textContent}}''')
        if zoom in ("90%", "100%", "105%", "110%", "120%", "125%") and not partial["fit"]:
            errors.append({"test":"partial-final-page-fits", "zoom":zoom, "result":partial})
        full_page20 = next((m for m in results if m.get("zoom")==zoom and m.get("size")==20), None)
        if full_page20 and partial["rowHeight"] is not None and abs(full_page20["rowHeight"]-partial["rowHeight"]) > 1:
            errors.append({"test":"partial-page-keeps-selected-size-row-slot", "zoom":zoom, "fullPageRowHeight":full_page20["rowHeight"], "partialPage":partial})
        results.append({"zoom":zoom,"partialFinalPage":partial,"consoleErrors":console_errors,"pageErrors":page_errors})
        context.close()
    # Force a genuinely tight workspace above 125% and verify natural scroll fallback.
    context = browser.new_context(viewport={"width":1280,"height":400}, device_scale_factor=1.50)
    page = context.new_page()
    page.set_content(HTML, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_selector(".v091-patient-page", timeout=20000)
    page.wait_for_function("document.querySelectorAll('#v091PatientListBody .v091-table-row').length > 0", timeout=20000)
    page.select_option("#v091PageSize", "20")
    page.wait_for_timeout(300)
    tight = page.evaluate('''()=>{const a=document.querySelector('.v091-table-area'),b=document.querySelector('#v091PatientListBody');return {fit:b.classList.contains('v091-page-fit'),overflow:b.scrollHeight>b.clientHeight+1,overflowY:getComputedStyle(b).overflowY,bodyClient:b.clientHeight,bodyScroll:b.scrollHeight,areaClient:a.clientHeight,areaScroll:a.scrollHeight,horizontal:document.documentElement.scrollWidth>document.documentElement.clientWidth}}''')
    if not tight["overflow"] or tight["overflowY"] != "auto" or tight["horizontal"]:
        errors.append({"test":"natural-scroll-fallback-above-125", "result":tight})
    context.close(); browser.close()

report={"suite":"PR-300 Patients full-shell pagination/scroll regression","status":"PASS" if not errors else "FAIL","cases":len(results),"failures":errors,"zoomSimulation":"CSS viewport + matching devicePixelRatio; not native browser UI zoom","results":results,"tightWorkspaceAbove125":tight,"note":"Application-shell console/page errors are recorded per zoom for baseline comparison; mocked API data is used and no database is required."}
OUTPUT.write_text(json.dumps(report,indent=2),encoding="utf-8")
print(json.dumps({"status":report["status"],"cases":report["cases"],"failures":len(errors),"report":str(OUTPUT),"tightWorkspaceAbove125":tight},indent=2))
if errors: raise SystemExit(1)
