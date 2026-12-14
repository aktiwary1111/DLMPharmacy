import asyncio, json
from playwright.async_api import async_playwright

async def main():
    results=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
        page=await browser.new_page(viewport={'width':1819,'height':830})
        html=open('/mnt/data/pr105/regression_harness.html').read()
        html=html.replace('<link rel="stylesheet" href="http://127.0.0.1:8765/DLMClinicFlow/frontend/LandingPageShell.css">','<style>'+open('/mnt/data/pr105/DLMClinicFlow/frontend/LandingPageShell.css').read()+'</style>')
        html=html.replace('<link rel="stylesheet" href="file:///mnt/data/pr105/DLMClinicFlow/frontend/VisitRecord/VisitRecord.css">','<style>'+open('/mnt/data/pr105/DLMClinicFlow/frontend/VisitRecord/VisitRecord.css').read()+'</style>')
        await page.set_content(html)
        cases=[('100%',1819,830),('110%',1654,755),('125%',1455,664),('125%-tight',1455,560)]
        baseline_cols=None
        for zoom,w,h in cases:
            await page.set_viewport_size({'width':w,'height':h})
            for n in (10,15,20):
                r=await page.evaluate('(n)=>window.runCase(n)',n)
                r['zoom']=zoom; r['viewport']=[w,h]
                r['pagerOverlap']=r['last']['bottom'] > r['pager']['top']+1
                r['pagerFooterOverlap']=r['pager']['bottom'] > r['footer']['top']+1
                r['equalHeight']=max(r['rowHeights'])-min(r['rowHeights'])<=1
                r['visibleScrollbar']=r['recordOverflow'] in ('auto','scroll') and r['recordScroll']
                results.append(r)
                if zoom=='100%':
                    if baseline_cols is None: baseline_cols=r['colWidths']
                    r['columnGeometryStable']=all(abs(a-b)<=1 for a,b in zip(r['colWidths'],baseline_cols))
        print(json.dumps(results,indent=2))
        failures=[]
        for r in results:
            if r['pagerOverlap'] or r['pagerFooterOverlap']:
                failures.append(('pager_geometry',r))
            if not r['equalHeight']:
                failures.append(('equal_rows',r))
            if r['zoom']=='100%' and r['visibleScrollbar']:
                failures.append(('100_scroll',r))
            if r['zoom']=='100%' and not r['columnGeometryStable']:
                failures.append(('column_geometry',r))
        # The tight 125% case is specifically expected to permit the record/main scrollbar.
        tight=[r for r in results if r['zoom']=='125%-tight']
        if not any(r['visibleScrollbar'] for r in tight):
            failures.append(('high_zoom_scroll_missing',tight))
        if failures:
            print('REGRESSION_FAIL',len(failures))
            for f,r in failures[:20]: print('FAIL',f,r.get('zoom'),r.get('n'))
            raise SystemExit(2)
        print('REGRESSION_PASS')
        # save machine-readable report
        open('/mnt/data/pr105/visit_record_regression_report.json','w').write(json.dumps(results,indent=2))

asyncio.run(main())
