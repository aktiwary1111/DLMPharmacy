"""PR371 Add Product UI regression: labels, field help, class separation and gallery."""
from pathlib import Path
from urllib.parse import urlparse
import json, mimetypes
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
STATIC=ROOT/'backend/src/main/resources/static'
EDITOR=(STATIC/'AddProduct.js').read_text()
CSS=(STATIC/'AddProduct.css').read_text()
assert "field('Generic Name','genericName'" in EDITOR
assert "Generic Name / Salt" not in EDITOR
assert "Product Class" in EDITOR and "Medicine / Product Sub-category" not in EDITOR
assert "Product Identifiers &amp; Packaging" in EDITOR
assert "Barcodes / GTINs" not in EDITOR
assert "multiple" in EDITOR and "Product Image Gallery" in EDITOR
assert 'ap-info:hover::after' in CSS and 'ap-info:focus::after' in CSS
assert 'font-size:14px;font-weight:600' in CSS
for name in ['medicineName','genericName','brandName','manufacturer','marketer','productCategory','productType','categoryId','therapeuticCategory','dosageForm','strength','concentration','routeOfAdministration','dosageFormDetails','packSize','purchaseUnit','baseStockUnit','unitsPerPurchasePack','hsnCode','gstRate','gstType','drugSchedule','reorderLevel','maximumStockLevel','reorderQuantity','storageCondition','defaultLocationCode','description','notes']:
    assert f"{name}:" in EDITOR, f'Missing tooltip copy for {name}'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def static(route):
        rel=urlparse(route.request.url).path.lstrip('/'); f=STATIC/rel
        if f.is_file():route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
        else:route.fulfill(status=404,body='missing '+rel)
    def api(route):
        path=urlparse(route.request.url).path.split('/api/v1/pharmacy')[-1]
        data={'/categories':[{'id':1,'name':'OTC Medicine'},{'id':2,'name':'Prescription Medicine'},{'id':3,'name':'Medical Device'},{'id':4,'name':'Surgical Supply'},{'id':5,'name':'Consumable'},{'id':6,'name':'Personal Care'},{'id':7,'name':'Baby Care'},{'id':8,'name':'Cosmetic'},{'id':9,'name':'Health Supplement'},{'id':10,'name':'General Retail'},{'id':11,'name':'Other'}],'/manufacturers':[],'/suppliers':[],'/medicines':[]}.get(path,[])
        route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
    page.route('http://app.local/**',static);page.route('http://app.local/api/v1/pharmacy/**',api)
    html=(STATIC/'index.html').read_text();page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
    page.locator('[data-pharmacy-page="medicines"]').click();page.locator('#mmAddProduct').wait_for();page.locator('#mmAddProduct').click();page.locator('#mmForm').wait_for()
    assert page.locator('[name="genericName"]').count()==1
    assert page.locator('#ap-categoryId option').count()>=10
    assert page.locator('#ap-barcodes').count()==1
    assert page.locator('#ap-gallery-file').get_attribute('multiple') is not None
    assert page.locator('.ap-info').count()>=25
    page.locator('.ap-info').first.hover();assert page.locator('.ap-info').first.evaluate("e=>getComputedStyle(e,'::after').content")!='none'
    assert not errors,errors
    print('PASS: revised Add Product UI loads without browser errors.')
    print('PASS: Product Class and barcode sections are separated; Generic Name label corrected.')
    print('PASS: field tooltips render and are keyboard-focusable.')
    print('PASS: Product Image Gallery supports multiple uploads.')
    browser.close()
