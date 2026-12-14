"""PR369 regression: medicine specification controls never disappear by product type."""
from pathlib import Path
from urllib.parse import urlparse
import json, mimetypes
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / 'backend/src/main/resources/static'
HTML = (STATIC / 'index.html').read_text()
EDITOR = (STATIC / 'AddProduct.js').read_text()

# Source-level guard: all four controls are rendered unconditionally in section 2.
for token in [
    "select('Dosage Form','dosageForm',forms)",
    "field('Strength','strength','e.g. 500 mg')",
    "field('Concentration','concentration','e.g. 100 mg per 5 mL')",
    "select('Route of Administration','routeOfAdministration',routes)",
]:
    assert token in EDITOR, f'Missing always-available specification control: {token}'
assert 'ap-specification-note' in EDITOR

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def static(route):
        rel = urlparse(route.request.url).path.lstrip('/')
        file = STATIC / rel
        if file.is_file():
            route.fulfill(status=200, content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream', body=file.read_bytes())
        else:
            route.fulfill(status=404, body='Missing static asset: ' + rel)

    def api(route):
        path = urlparse(route.request.url).path.split('/api/v1/pharmacy')[-1]
        if path == '/categories': data = [{'id': 1, 'name': 'Analgesic'}]
        elif path == '/manufacturers': data = []
        elif path == '/suppliers': data = []
        elif path == '/medicines': data = []
        else: data = []
        route.fulfill(status=200, content_type='application/json', body=json.dumps(data))

    page.route('http://app.local/**', static)
    page.route('http://app.local/api/v1/pharmacy/**', api)
    page.set_content('<base href="http://app.local/">' + HTML, wait_until='networkidle')
    page.locator('[data-pharmacy-page="medicines"]').click()
    page.locator('#mmAddProduct').wait_for()
    page.locator('#mmAddProduct').click()
    page.locator('#mmForm').wait_for()

    controls = {
        'Dosage Form': page.locator('[name="dosageForm"]'),
        'Strength': page.locator('[name="strength"]'),
        'Concentration': page.locator('[name="concentration"]'),
        'Route of Administration': page.locator('[name="routeOfAdministration"]'),
    }
    for label, control in controls.items():
        assert control.count() == 1, f'{label} control missing or duplicated'
        assert control.is_visible(), f'{label} is not visible'
        assert control.is_enabled(), f'{label} is not editable'

    controls['Dosage Form'].select_option(label='Tablet')
    controls['Strength'].fill('500 mg')
    controls['Concentration'].fill('')
    controls['Route of Administration'].select_option(label='Oral')
    for category in ['Medicine', 'Medical Device', 'Consumable', 'Other']:
        page.locator('[name="productCategory"]').select_option(label=category)
        for label, control in controls.items():
            assert control.is_visible() and control.is_enabled(), f'{label} changed visibility/editability for {category}'
        assert controls['Strength'].input_value() == '500 mg', f'Strength was cleared for {category}'
        assert controls['Dosage Form'].input_value() == 'Tablet'
        assert controls['Route of Administration'].input_value() == 'Oral'

    note = page.locator('.ap-specification-note')
    assert note.is_visible() and 'always available' in note.inner_text().lower()
    assert not errors, errors
    print('PASS: Dosage Form, Strength, Concentration and Route of Administration stay visible and editable across product categories.')
    print('PASS: Changing product category does not clear entered specification values.')
    print('PASS: No browser page errors.')
    browser.close()
