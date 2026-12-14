"""PR341 desktop fit regression: Customer and Doctor forms must fit without a vertical scrollbar at 100% zoom."""
import asyncio, json, mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1] / 'backend/src/main/resources/static'
VIEWPORTS = [(1918, 883), (1534, 706), (1280, 588)]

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
                data = []
                if path == '/profile': data = {'name': 'admin'}
                elif path == '/customer-categories': data = [{'category_code': 'RETAIL', 'min_discount_pct': 0, 'max_discount_pct': 100}]
                await route.fulfill(status=200, content_type='application/json', body=json.dumps(data))

            await page.route('http://app.local/**', static)
            await page.route('http://app.local/api/v1/pharmacy/**', api)
            await page.set_content('<base href="http://app.local/">' + (ROOT / 'index.html').read_text(), wait_until='networkidle')
            await page.wait_for_timeout(80)

            async def assert_fit(label):
                result = await page.evaluate('''() => {
                  const main = document.querySelector('.patient-registration-main');
                  const form = document.querySelector('.patient-registration-form');
                  const app = document.querySelector('#app');
                  return {
                    mainScroll: main.scrollHeight,
                    mainClient: main.clientHeight,
                    formBottom: form.getBoundingClientRect().bottom,
                    mainBottom: main.getBoundingClientRect().bottom,
                    horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth + 1,
                    lastFieldBottom: [...form.querySelectorAll('input,select')].filter(e => e.offsetParent !== null).slice(-1)[0]?.getBoundingClientRect().bottom ?? 0,
                    lastSectionBottom: form.querySelector('.patient-section:last-child')?.getBoundingClientRect().bottom ?? 0
                  };
                }''')
                assert result['mainScroll'] <= result['mainClient'] + 1, f'{label} vertical overflow at {width}x{height}: {result}'
                assert result['formBottom'] <= result['mainBottom'] + 1, f'{label} form extends beyond workspace at {width}x{height}: {result}'
                assert not result['horizontalOverflow'], f'{label} horizontal overflow at {width}x{height}: {result}'
                assert result['lastFieldBottom'] <= result['mainBottom'] + 1, f'{label} last field clipped at {width}x{height}: {result}'
                assert result['lastSectionBottom'] <= result['mainBottom'] + 1, f'{label} final section extends beyond workspace at {width}x{height}: {result}'
                print(f'PASS {label} {width}x{height}: main {result["mainScroll"]}/{result["mainClient"]}, no vertical/horizontal overflow; form remains within workspace; remaining space stays outside sections')

            await page.locator('.dlm-pharmacy-admin > summary').click()
            await page.locator('[data-pharmacy-page="doctors"]').click()
            await page.locator('#phMasterAdd').click()
            await page.locator('#doctorData').wait_for()
            await assert_fit('Register Doctor')

            await page.locator('[data-pharmacy-page="customers"]').click()
            await page.locator('#masterAdd').click()
            await page.locator('#pharmacyCustomerForm').wait_for()
            await assert_fit('Register Customer')

            assert not errors, f'Browser errors at {width}x{height}: {errors}'
            await page.close()
        await browser.close()

asyncio.run(main())
