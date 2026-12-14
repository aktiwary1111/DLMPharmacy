from pathlib import Path
from urllib.parse import urlparse
import json,mimetypes,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];STATIC=ROOT/'backend/src/main/resources/static';html=(STATIC/'index.html').read_text()
sql=(ROOT/'backend/src/main/resources/db/migrations/PR386_INVOICE_MEDICINE_MASTER_CATALOGUE.sql').read_text()
block=sql.split(') AS (VALUES',1)[1].split('\n)\nINSERT INTO pharmacy_medicines',1)[0]
names=re.findall(r"^ \('([^']+)'",block,re.M)
products=[]
for i,name in enumerate(names,1):
    products.append({'id':i,'sku':f'DLM-MED-{i:06d}','medicine_name':name,'generic_name':None,'brand_name':name,'manufacturer':None,'marketer':None,'product_category':'Medicine','product_type':'Allopathic','therapeutic_category':None,'active_ingredient_details':None,'dosage_form':'Tablet','strength':None,'route_of_administration':'Oral','hsn_code':None,'pack_size':None,'gst_rate':5,'active':True})
# Known compositions surfaced in the new list column.
for p in products:
    if p['medicine_name']=='ALKEMVIT CEE TAB 20*15': p.update(manufacturer='Alkem Laboratories Ltd.',marketer='Alkem Laboratories Ltd.',dosage_form='Chewable Tablet',strength='Vitamin C + Sodium Ascorbate + Zinc',active_ingredient_details='Ascorbic Acid + Sodium Ascorbate + Zinc',therapeutic_category='Nutritional Supplement',hsn_code='30049099')
    if p['medicine_name']=='GABAVILE 100 TAB': p.update(manufacturer='Dr. Reddy’s Laboratories Ltd.',generic_name='Gabapentin',strength='100 mg',active_ingredient_details='Gabapentin 100 mg',therapeutic_category='Neurology',hsn_code='30049099')
    if p['medicine_name']=='PREDNIKEM-4MG 1*10': p.update(manufacturer='Alkem Laboratories Ltd.',generic_name='Methylprednisolone',strength='4 mg',active_ingredient_details='Methylprednisolone 4 mg',therapeutic_category='Anti-inflammatory',hsn_code='30049099')
    if p['medicine_name']=='ARTIFLEX-MR TAB': p.update(manufacturer='Glenmark Pharmaceuticals Ltd.',strength='100 mg + 325 mg + 250 mg',active_ingredient_details='Aceclofenac 100 mg + Paracetamol 325 mg + Chlorzoxazone 250 mg',therapeutic_category='Pain & Inflammation',hsn_code='30049069')
    if p['medicine_name']=='ETORIS-90': p.update(generic_name='Etoricoxib',strength='90 mg',active_ingredient_details='Etoricoxib 90 mg',therapeutic_category='Pain & Inflammation')
    if p['medicine_name']=='P 40 DSR CAP': p.update(manufacturer='Alkem Laboratories Ltd.',dosage_form='Capsule',strength='Pantoprazole 40 mg + Domperidone 30 mg',active_ingredient_details='Pantoprazole 40 mg + Domperidone 30 mg',therapeutic_category='Gastroenterology',hsn_code='30049039')
    if p['medicine_name']=='SITASURE-M50': p.update(manufacturer='Alkem Laboratories Ltd.',strength='Sitagliptin 50 mg + Metformin 500 mg',active_ingredient_details='Sitagliptin 50 mg + Metformin Hydrochloride 500 mg',therapeutic_category='Diabetes Care',hsn_code='30049099')
    if p['medicine_name']=='PANTAPOINT-DSR CAP': p.update(manufacturer='Mankind Pharma Pvt. Ltd.',dosage_form='Capsule',strength='Pantoprazole 40 mg + Domperidone 30 mg',active_ingredient_details='Pantoprazole 40 mg + Domperidone 30 mg',therapeutic_category='Gastroenterology',hsn_code='30049099')
    if p['medicine_name']=='MULTIVOTOL TOTAL 200ML': p.update(dosage_form='Syrup')
    if p['medicine_name']=='CYPOLACTIN SYP': p.update(dosage_form='Syrup',hsn_code='21069099')
    if p['medicine_name']=='DR EXCEL D3 NANO SHOT': p.update(dosage_form='Oral liquid shot',hsn_code='30049099')
    if p['medicine_name']=='KOFCLEAR LS SYP': p.update(active_ingredient_details='Levosalbutamol 1 mg + Ambroxol 30 mg + Guaifenesin 50 mg per 5 mL',dosage_form='Syrup',strength='1 mg + 30 mg + 50 mg / 5 mL',hsn_code='30042019')
    if p['medicine_name']=='LINEZO-ACTION TAB': p.update(active_ingredient_details='Linezolid 600 mg',generic_name='Linezolid',strength='600 mg',hsn_code='30049099')
    if p['medicine_name']=='PANTAPOINT-40 TAB': p.update(active_ingredient_details='Pantoprazole 40 mg',generic_name='Pantoprazole',strength='40 mg',hsn_code='30049099')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def static(route):
        f=STATIC/urlparse(route.request.url).path.lstrip('/')
        route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'text/plain',body=f.read_bytes()) if f.is_file() else route.fulfill(status=404,body='missing')
    def api(route):
        path=urlparse(route.request.url).path.split('/api/v1/pharmacy')[-1]
        data=products if path.startswith('/medicines') else {'pharmacy_name':'DLM Pharmacy'} if path=='/profile' else []
        route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
    page.route('http://app.local/**',static);page.route('http://app.local/api/v1/pharmacy/**',api)
    page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
    page.evaluate("window.go('medicines')");page.locator('#mmTableBody').wait_for()
    assert page.locator('.mm-grid-row:not(.mm-empty-fill)').count()==10
    assert '20 records' in page.locator('.mm-list-title').inner_text()
    page.screenshot(path=str(ROOT/'qa/evidence/pr386/medicine-master-catalogue.png'),full_page=True)
    # Composition / route / HSN columns are present and aligned in the first view.
    keys=page.locator('#mmTableHead .mm-sort').evaluate_all('(els)=>els.map(e=>e.dataset.sort)')
    assert 'active_ingredient_details' in keys and 'route_of_administration' in keys and 'hsn_code' in keys
    # Navigate both pages and confirm all invoice names are reachable in the catalogue.
    first_names=page.locator('.mm-grid-row:not(.mm-empty-fill) .mm-cell').evaluate_all("els=>els.map(e=>e.innerText)")
    page.locator('#mmNext').click()
    assert page.locator('.mm-grid-row:not(.mm-empty-fill)').count()==10
    second_names=page.locator('.mm-grid-row:not(.mm-empty-fill) .mm-cell').evaluate_all("els=>els.map(e=>e.innerText)")
    combined=' '.join(first_names+second_names)
    for expected in names: assert expected in combined,expected
    assert not errors,errors
    browser.close()
print('PASS PR386 browser: 20-product catalogue fixture, 10-row pagination, product details columns and second-page report items rendered without browser errors.')
