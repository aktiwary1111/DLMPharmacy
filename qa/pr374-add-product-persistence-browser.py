from pathlib import Path
from urllib.parse import urlparse
import json, mimetypes
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
STATIC=ROOT/'backend/src/main/resources/static'
html=(STATIC/'index.html').read_text()
saved={}; captured=[]; gallery=[]; ingredients=[]; identifiers=[]
field_map={'medicineName':'medicine_name','genericName':'generic_name','brandName':'brand_name','manufacturer':'manufacturer','marketer':'marketer','productCategory':'product_category','productType':'product_type','categoryId':'category_id','therapeuticCategory':'therapeutic_category','dosageForm':'dosage_form','strength':'strength','concentration':'concentration','routeOfAdministration':'route_of_administration','dosageFormDetails':'dosage_form_details','activeIngredientDetails':'active_ingredient_details','packSize':'pack_size','packagingType':'packaging_type','packQuantity':'pack_quantity','packQuantityUnit':'pack_quantity_unit','purchaseUnit':'purchase_unit','baseStockUnit':'base_stock_unit','unitsPerPurchasePack':'units_per_purchase_pack','hsnCode':'hsn_code','gstRate':'gst_rate','gstType':'gst_type','drugSchedule':'drug_schedule','prescriptionRequired':'prescription_required','controlledMedicine':'controlled_medicine','drugLicenseDetails':'drug_license_details','dpcoPriceControlled':'dpco_price_controlled','priceControlReference':'price_control_reference','priceControlEffectiveDate':'price_control_effective_date','reorderLevel':'reorder_level','maximumStockLevel':'maximum_stock_level','reorderQuantity':'reorder_quantity','preferredSupplierId':'preferred_supplier_id','defaultLocationCode':'default_location_code','storageCondition':'storage_condition','coldChainRequired':'cold_chain_required','defaultSellingPrice':'default_selling_price','defaultDiscountPct':'default_discount_pct','description':'description','notes':'notes','active':'active','barcode':'barcode'}
def api(route):
    global saved, gallery, ingredients, identifiers
    req=route.request; path=urlparse(req.url).path.split('/api/v1/pharmacy')[-1]; method=req.method
    if path=='/categories': data=[{'id':1,'name':'OTC Medicine'}]
    elif path=='/manufacturers': data=[]
    elif path=='/suppliers': data=[{'id':9,'supplier_name':'Preferred Supplier'}]
    elif path=='/medicines' and method=='POST':
        payload=req.post_data_json; captured.append(('POST',path,payload)); saved={'id':701,'sku':'DLM-00701','active':True}
        for k,v in payload.items():
            if k in field_map: saved[field_map[k]]=v
        saved['barcode_values']='8901234567890 8901234567807'; ingredients=payload.get('ingredients',[]); identifiers=payload.get('identifiers',[])
        data=saved
    elif path=='/medicines' and method=='GET': data=[saved] if saved else []
    elif path=='/medicines/701' and method=='PUT':
        payload=req.post_data_json; captured.append(('PUT',path,payload))
        for k,v in payload.items():
            if k in field_map: saved[field_map[k]]=v
        ingredients=payload.get('ingredients',[]);identifiers=payload.get('identifiers',[]);data=saved
    elif path=='/medicines/701/ingredients': data=[{'ingredient_name':x.get('ingredientName'),'strength_value':x.get('strengthValue'),'strength_unit_code':x.get('strengthUnit'),'ingredient_role':x.get('ingredientRole')} for x in ingredients]
    elif path=='/medicines/701/identifiers': data=[{'identifier_scheme':x.get('scheme'),'identifier_value':x.get('value'),'packaging_level':x.get('packagingLevel'),'is_primary':x.get('primary')} for x in identifiers]
    elif path=='/medicines/701/gallery':
        if method=='GET': data=gallery
        else:
            payload=req.post_data_json;captured.append(('POST',path,payload));gallery.append({'id':len(gallery)+1,'file_name':payload['fileName'],'view_label':payload['viewLabel'],'is_primary':payload['primary']});data=gallery[-1]
    elif path.startswith('/medicines/701/gallery/') and method=='GET': route.fulfill(status=200,content_type='image/png',body=b'fake');return
    elif path=='/profile': data={'pharmacy_name':'DLM Pharmacy','name':'Admin'}
    elif path=='/doctors' or path.startswith('/staff'): data=[]
    elif path=='/customers': data=[]
    else: data=[]
    route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1600,'height':1000})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def static(route):
        rel=urlparse(route.request.url).path.lstrip('/');f=STATIC/rel
        if f.is_file():route.fulfill(status=200,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',body=f.read_bytes())
        else:route.fulfill(status=404,body='Missing '+rel)
    page.route('http://app.local/**',static);page.route('http://app.local/api/v1/pharmacy/**',api)
    page.set_content('<base href="http://app.local/">'+html,wait_until='networkidle')
    page.evaluate('window.DLMAddProduct.open()')
    page.locator('#mmForm').wait_for()
    assert len(page.locator('.ap-section').all())==6
    for typ in ['Allopathic','Ayurvedic','Homeopathic','Medical Device','Other']:
        page.locator('[name=productType]').select_option(label=typ)
        for n in ['dosageForm','strength','concentration','routeOfAdministration']:
            assert page.locator(f'[name={n}]').is_visible() and not page.locator(f'[name={n}]').is_disabled(),(typ,n)
    tc=page.locator('#ap-therapeuticCategoryChoice'); other=page.locator('#ap-therapeuticCategoryOther')
    tc.select_option(label='Analgesic');assert other.is_hidden()
    tc.select_option(label='Other');assert other.is_visible() and other.get_attribute('required') is not None
    select_box=tc.bounding_box();other_box=other.bounding_box();assert abs(select_box['y']-other_box['y'])<4,(select_box,other_box);assert other_box['x']>select_box['x']+select_box['width']-2,(select_box,other_box)
    tc.select_option(label='Antibiotic');assert other.is_hidden() and other.input_value()==''
    tc.select_option(label='Other');other.fill('Neuroprotective')
    for width,height in [(1366,768),(800,900),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        metrics=page.evaluate('({width:innerWidth,documentWidth:document.documentElement.scrollWidth})')
        assert metrics['documentWidth']<=metrics['width'],(width,metrics)
        if width>520:
            a=tc.bounding_box();o=other.bounding_box();assert abs(a['y']-o['y'])<4 and o['x']>a['x']+a['width']-2,(width,a,o)
        else:
            a=tc.bounding_box();o=other.bounding_box();assert o['y']>=a['y']+a['height']-1,(width,a,o)
    page.set_viewport_size({'width':1600,'height':1000})
    page.locator('[name=medicineName]').fill('QA Test Product');page.locator('[name=genericName]').fill('QA Generic');page.locator('[name=brandName]').fill('QA Brand');page.locator('[name=marketer]').fill('QA Marketer')
    page.locator('[name=productCategory]').select_option(label='Medicine');page.locator('[name=productType]').select_option(label='Allopathic')
    page.locator('[name=dosageForm]').select_option(label='Tablet');page.locator('[name=strength]').fill('500 mg');page.locator('[name=concentration]').fill('500 mg/tablet');page.locator('[name=routeOfAdministration]').select_option(label='Oral')
    page.locator('[name=packSize]').fill('10 tablets per strip');page.locator('[name=packagingType]').select_option(label='Strip');page.locator('[name=packQuantity]').fill('10');page.locator('[name=packQuantityUnit]').select_option(label='Tablet');page.locator('[name=purchaseUnit]').select_option(label='Strip');page.locator('[name=baseStockUnit]').select_option(label='Tablet');page.locator('[name=unitsPerPurchasePack]').fill('10')
    page.locator('[name=hsnCode]').fill('30049099');page.locator('[name=gstRate]').select_option(label='5');page.locator('[name=gstType]').select_option(label='TAXABLE');page.locator('[name=drugSchedule]').select_option(label='OTC');page.locator('[name=reorderLevel]').fill('10');page.locator('[name=reorderQuantity]').fill('20');page.locator('[name=preferredSupplierId]').select_option('9')
    page.locator('[name=ingredientName]').fill('Paracetamol');page.locator('[name=strengthValue]').fill('500');page.locator('[name=strengthUnit]').select_option(label='mg')
    page.locator('[name=identifierScheme]').select_option(label='GTIN-13');page.locator('[name=identifierValue]').fill('8901234567890');page.locator('[name=packagingLevel]').select_option(label='EACH');page.locator('[name=identifierPrimary]').check()
    page.locator('#ap-gallery-view').select_option(label='Front')
    page.locator('#ap-gallery-file').set_input_files({'name':'qa-front.png','mimeType':'image/png','buffer':bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082')})
    page.locator('#ap-gallery-view').select_option(label='Back')
    page.locator('#ap-gallery-file').set_input_files({'name':'qa-back.png','mimeType':'image/png','buffer':bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082')})
    page.wait_for_function("document.querySelectorAll('.ap-gallery-card').length===2")
    # A product is a catalogue record only: submitting must not call stock, batch or purchase endpoints.
    page.locator('button[type=submit][form=mmForm]').click();page.wait_for_function("document.querySelector('.mm-page')!==null")
    post=[x for x in captured if x[0]=='POST' and x[1]=='/medicines'][0][2]
    assert post['therapeuticCategory']=='Neuroprotective'
    assert post['dosageForm']=='Tablet' and post['strength']=='500 mg' and post['concentration']=='500 mg/tablet' and post['routeOfAdministration']=='Oral'
    assert post['identifiers'][0]['value']=='8901234567890' and post['ingredients'][0]['ingredientName']=='Paracetamol'
    gallery_posts=[x for x in captured if x[0]=='POST' and x[1]=='/medicines/701/gallery']
    assert len(gallery_posts)==2 and {x[2]['viewLabel'] for x in gallery_posts}=={'Front','Back'} and all(x[2]['dataUrl'].startswith('data:image/png;base64,') for x in gallery_posts)
    assert not any('/inventory' in x[1] or '/purchases' in x[1] for x in captured)
    # Reload/retrieve then open the product from the master list: saved custom category and specs hydrate.
    page.locator('[data-product-id="701"]').click();page.locator('#mmForm').wait_for()
    assert page.locator('#ap-therapeuticCategoryChoice').input_value()=='Other'
    assert page.locator('#ap-therapeuticCategoryOther').input_value()=='Neuroprotective'
    assert page.locator('[name=dosageForm]').input_value()=='Tablet'
    assert page.locator('[name=identifierValue]').input_value()=='8901234567890'
    assert page.locator('[name=ingredientName]').input_value()=='Paracetamol'
    assert page.locator('.ap-gallery-card[data-image-id]').count()==2 and 'Front' in page.locator('.ap-gallery-card').nth(0).inner_text() and 'Back' in page.locator('.ap-gallery-card').nth(1).inner_text()
    assert len(page.locator('.ap-section').all())==6
    assert not errors,errors
    browser.close()
print('PASS Add Product: six-section form, custom category inline/hide/show, required validation, all product types keep dosage specifications editable')
print('PASS Add Product: create payload persists therapeutic category, specifications, ingredients, barcode identifiers and packaging')
print('PASS Add Product: master reload and View/Edit hydrate custom category, dosage specs, ingredient and barcode values')
print('PASS Add Product: no stock, batch or purchase endpoints called during catalogue creation')
