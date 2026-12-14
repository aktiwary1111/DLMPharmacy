"""PR349: registration forms fill the available workspace and anchor actions above footer."""
import asyncio, json, mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT / 'backend/src/main/resources/static'
for module in ('Customers', 'Doctors'):
    assert (PROJECT / 'frontend' / module / f'{module}.css').read_bytes() == (ROOT / module / f'{module}.css').read_bytes(), f'{module} CSS frontend/backend mismatch'
VIEWPORTS = [(1815, 830), (1452, 664), (1918, 883), (1534, 706), (1280, 588)]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        for width, height in VIEWPORTS:
            page = await browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))

            async def static(route):
                file_path = ROOT / urlparse(route.request.url).path.lstrip('/')
                if file_path.is_file():
                    await route.fulfill(status=200, content_type=mimetypes.guess_type(str(file_path))[0] or 'application/octet-stream', body=file_path.read_bytes())
                else:
                    await route.fulfill(status=404, body='missing ' + str(file_path))

            async def api(route):
                path = urlparse(route.request.url).path.split('/api/v1/pharmacy')[-1]
                data = {'name': 'admin'} if path == '/profile' else ([{'category_code':'RETAIL','min_discount_pct':0,'max_discount_pct':100}] if path == '/customer-categories' else [])
                await route.fulfill(status=200, content_type='application/json', body=json.dumps(data))

            await page.route('http://app.local/**', static)
            await page.route('http://app.local/api/v1/pharmacy/**', api)
            await page.set_content('<base href="http://app.local/">' + (ROOT / 'index.html').read_text(), wait_until='networkidle')

            async def inspect(label, expected_sections):
                result = await page.evaluate('''() => {
                  const pageRoot=document.querySelector('.patient-registration-page');
                  const main=document.querySelector('.patient-registration-main');
                  const form=document.querySelector('.patient-registration-form');
                  const actions=document.querySelector('.patient-registration-actions');
                  const sections=[...form.querySelectorAll(':scope > .patient-section')];
                  const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}};
                  const controls=[...form.querySelectorAll('input:not([type=checkbox]),select')].filter(e=>e.offsetParent!==null);
                  const footer=document.querySelector('.application-footer');
                  return {page:rect(pageRoot),main:rect(main),form:rect(form),actions:rect(actions),footer:footer?rect(footer):null,
                    sections:sections.map(rect),sectionCount:sections.length,
                    sectionGaps:sections.slice(1).map((s,i)=>s.getBoundingClientRect().top-sections[i].getBoundingClientRect().bottom),
                    controlHeights:controls.map(e=>e.getBoundingClientRect().height),
                    fieldFit:[...form.querySelectorAll('.patient-field')].filter(f=>f.querySelector('label')&&f.querySelector('input,select')&&f.offsetParent!==null).map(f=>{const l=f.querySelector('label').getBoundingClientRect(),c=f.querySelector('input,select').getBoundingClientRect(),s=f.closest('.patient-section').getBoundingClientRect();return {label:{top:l.top,bottom:l.bottom,left:l.left,right:l.right},control:{top:c.top,bottom:c.bottom,left:c.left,right:c.right},section:{top:s.top,bottom:s.bottom}}}),
                    mainScroll:main.scrollHeight,mainClient:main.clientHeight,
                    horizontalOverflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1,
                    documentScroll:Math.max(document.documentElement.scrollHeight,document.body.scrollHeight),
                    viewportHeight:innerHeight};
                }''')
                assert result['sectionCount'] == expected_sections, f'{label}: wrong section count {result}'
                assert abs(result['form']['height'] - result['main']['height']) <= 1, f'{label}: form is not filling workspace {result}'
                assert abs(result['actions']['top'] - result['main']['bottom']) <= 1, f'{label}: action bar is not anchored to workspace bottom {result}'
                assert abs(result['actions']['bottom'] - result['page']['bottom']) <= 1, f'{label}: action bar is not at registration page bottom {result}'
                assert result['footer'] and abs(result['actions']['bottom'] - result['footer']['top']) <= 1, f'{label}: action bar is not directly above footer {result}'
                assert all(0 <= gap <= 9 for gap in result['sectionGaps']), f'{label}: section spacing issue {result}'
                assert min(result['controlHeights']) >= 34, f'{label}: form controls did not expand {result}'
                assert all(x['label']['bottom'] <= x['control']['top'] + 1 and x['control']['top'] >= x['section']['top'] - 1 and x['control']['bottom'] <= x['section']['bottom'] + 1 for x in result['fieldFit']), f'{label}: a field label/control is clipped or overlaps {result["fieldFit"]}'
                for i, a in enumerate(result['fieldFit']):
                    for b in result['fieldFit'][i+1:]:
                        field_label, control = a['label'], b['control']
                        intersects = field_label['left'] < control['right'] and field_label['right'] > control['left'] and field_label['top'] < control['bottom'] and field_label['bottom'] > control['top']
                        assert not intersects, f'{label}: field labels overlap another control {a} {b}'
                assert result['mainScroll'] <= result['mainClient'] + 1, f'{label}: desktop main area scrolls {result}'
                assert result['documentScroll'] <= result['viewportHeight'] + 1, f'{label}: desktop page scrolls vertically {result}'
                assert not result['horizontalOverflow'], f'{label}: horizontal overflow {result}'
                print(f"PASS {label} {width}x{height}: form fills {result['main']['height']:.1f}px workspace; action bar at bottom; controls {min(result['controlHeights']):.1f}-{max(result['controlHeights']):.1f}px; section gaps {[round(x,1) for x in result['sectionGaps']]}")

            await page.locator('.dlm-pharmacy-admin > summary').click()
            await page.locator('[data-pharmacy-page="doctors"]').click()
            await page.locator('#phMasterAdd').click()
            await page.locator('#doctorData').wait_for()
            await inspect('Register Doctor', 3)
            if width == 1815: await page.screenshot(path='/mnt/data/pr349-doctor-registration.png', full_page=True)
            if width == 1452: await page.screenshot(path='/mnt/data/pr349-doctor-registration-125pct.png', full_page=True)

            await page.locator('[data-pharmacy-page="customers"]').click()
            await page.locator('#masterAdd').click()
            await page.locator('#pharmacyCustomerForm').wait_for()
            await inspect('Register Customer', 2)
            if width == 1815: await page.screenshot(path='/mnt/data/pr349-customer-registration.png', full_page=True)
            if width == 1452: await page.screenshot(path='/mnt/data/pr349-customer-registration-125pct.png', full_page=True)

            assert not errors, f'Browser errors at {width}x{height}: {errors}'
            await page.close()
        await browser.close()

asyncio.run(main())
