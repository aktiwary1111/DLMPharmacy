"""PR346: Customer and Doctor action rows follow their final content sections with an 8px gap."""
import asyncio, json, mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

PROJECT = Path(__file__).resolve().parents[1]
ROOT = PROJECT / 'backend/src/main/resources/static'
for module in ('Customers', 'Doctors'):
    assert (PROJECT / 'frontend' / module / f'{module}.css').read_bytes() == (ROOT / module / f'{module}.css').read_bytes(), f'{module} CSS frontend/backend mismatch'
legacy_pharmacy_css = (ROOT / 'Pharmacy.css').read_text()
assert '.pharmacy-customer-page .patient-registration-main' not in legacy_pharmacy_css, 'Legacy Pharmacy-wide Customer flex-grow rule remains'
VIEWPORTS = [(1815, 830), (1918, 883), (1534, 706), (1280, 588)]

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
            await page.wait_for_timeout(80)

            async def inspect(label, expected_sections):
                result = await page.evaluate('''() => {
                  const sections = [...document.querySelectorAll('.patient-registration-form > .patient-section')];
                  const form = document.querySelector('.patient-registration-form');
                  const main = document.querySelector('.patient-registration-main');
                  const actions = document.querySelector('.patient-registration-actions');
                  const last = sections.at(-1);
                  const lastField = [...last.querySelectorAll('input,select,textarea')].filter(e => e.offsetParent !== null).slice(-1)[0];
                  const rect = e => { const r=e.getBoundingClientRect(); return {top:r.top,bottom:r.bottom,height:r.height}; };
                  return {
                    count: sections.length,
                    gaps: sections.slice(1).map((s,i)=>Math.round((s.getBoundingClientRect().top-sections[i].getBoundingClientRect().bottom)*10)/10),
                    form: rect(form), main: rect(main), last: rect(last), lastField: lastField ? rect(lastField) : null,
                    mainScroll: main.scrollHeight, mainClient: main.clientHeight,
                    horizontalOverflow: Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>innerWidth+1,
                    actionTop: actions.getBoundingClientRect().top,
                    actionBottom: actions.getBoundingClientRect().bottom,
                    viewportBottom: innerHeight,
                    pageScroll: document.querySelector('.patient-registration-page').scrollHeight,
                    pageClient: document.querySelector('.patient-registration-page').clientHeight
                  };
                }''')
                assert result['count'] == expected_sections, f'{label}: wrong section count: {result}'
                assert all(0 <= gap <= 9 for gap in result['gaps']), f'{label}: section spacing is not natural 8px flow: {result}'
                assert abs(result['form']['bottom'] - result['last']['bottom']) <= 1, f'{label}: form extends beyond content-sized final section: {result}'
                assert result['lastField'] and 0 <= result['last']['bottom'] - result['lastField']['bottom'] <= 18, f'{label}: final section is stretched beyond its content: {result}'
                assert not result['horizontalOverflow'], f'{label}: horizontal overflow: {result}'
                action_gap = result['actionTop'] - result['last']['bottom']
                assert 0 <= action_gap <= 9, f'{label}: action row is not immediately after final section: {result}'
                assert result['mainScroll'] <= result['mainClient'] + 1, f'{label}: main area should remain content-sized: {result}'
                # On shorter viewports the page itself may scroll; the action row stays in natural flow.
                print(f'PASS {label} {width}x{height}: section gaps={result["gaps"]}, last-section-to-actions={action_gap:.1f}px, page scroll={result["pageScroll"]}/{result["pageClient"]}')

            await page.locator('.dlm-pharmacy-admin > summary').click()
            await page.locator('[data-pharmacy-page="doctors"]').click()
            await page.locator('#phMasterAdd').click()
            await page.locator('#doctorData').wait_for()
            await inspect('Register Doctor', 3)
            if width == 1815: await page.screenshot(path='/mnt/data/pr346-doctor-registration.png', full_page=True)

            await page.locator('[data-pharmacy-page="customers"]').click()
            await page.locator('#masterAdd').click()
            await page.locator('#pharmacyCustomerForm').wait_for()
            await inspect('Register Customer', 2)
            if width == 1815: await page.screenshot(path='/mnt/data/pr346-customer-registration.png', full_page=True)

            assert not errors, f'Browser errors at {width}x{height}: {errors}'
            await page.close()
        await browser.close()

asyncio.run(main())
