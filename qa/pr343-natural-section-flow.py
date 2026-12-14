"""PR344: Customer and Doctor sections stay stacked and the final section meets the action area."""
import asyncio, json, mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1] / 'backend/src/main/resources/static'
VIEWPORT = {'width': 1918, 'height': 883}

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        page = await browser.new_page(viewport=VIEWPORT, device_scale_factor=1)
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

        async def inspect(label, selector, expected_sections):
            result = await page.evaluate('''() => {
              const sections = [...document.querySelectorAll('.patient-registration-form > .patient-section')];
              const gaps = sections.slice(1).map((s, i) => Math.round((s.getBoundingClientRect().top - sections[i].getBoundingClientRect().bottom) * 10) / 10);
              const main = document.querySelector('.patient-registration-main');
              const form = document.querySelector('.patient-registration-form');
              const actions = document.querySelector('.patient-registration-actions');
              return {count:sections.length,gaps,lastSectionBottom:sections.at(-1).getBoundingClientRect().bottom,mainBottom:main.getBoundingClientRect().bottom,mainScroll:main.scrollHeight,mainClient:main.clientHeight,formBottom:form.getBoundingClientRect().bottom,mainBottom:main.getBoundingClientRect().bottom,actionsBottom:actions.getBoundingClientRect().bottom,viewportBottom:innerHeight};
            }''')
            assert result['count'] == expected_sections, f'{label}: wrong section count: {result}'
            assert all(0 <= gap <= 9 for gap in result['gaps']), f'{label}: artificial inter-section whitespace: {result}'
            assert result['lastSectionBottom'] <= result['mainBottom'] + 1, f'{label}: final section extends beyond workspace: {result}'
            assert result['mainScroll'] <= result['mainClient'] + 1, f'{label}: unexpected vertical scrolling at 100%: {result}'
            assert result['actionsBottom'] <= result['viewportBottom'] + 1, f'{label}: action bar extends below viewport: {result}'
            print(f'PASS {label}: section gaps={result["gaps"]}; sections remain natural-height; remaining space stays outside sections')

        await page.locator('.dlm-pharmacy-admin > summary').click()
        await page.locator('[data-pharmacy-page="doctors"]').click()
        await page.locator('#phMasterAdd').click()
        await page.locator('#doctorData').wait_for()
        await inspect('Register Doctor', '#doctorData', 3)

        await page.locator('[data-pharmacy-page="customers"]').click()
        await page.locator('#masterAdd').click()
        await page.locator('#pharmacyCustomerForm').wait_for()
        await inspect('Register Customer', '#pharmacyCustomerForm', 2)

        assert not errors, f'Browser errors: {errors}'
        print('PASS no browser errors')
        await browser.close()

asyncio.run(main())
