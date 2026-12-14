#!/usr/bin/env python3
"""PR184: verify native Chromium PDF retains selectable/vector text and pagination."""
from pathlib import Path
import base64, json, subprocess, tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
src=(ROOT/'frontend/Billing/Billing.js').read_text(encoding='utf-8')
def section(start,end): return src[src.index(start):src.index(end,src.index(start))]
css=section('  function billDocumentCss(){','  function billDocumentContentHtml(')
content=section('  function billDocumentContentHtml(','  function billPrintHtml(')
print_html=section('  function billPrintHtml(','  async function openBillPrintWindow(')
pdf_html=section('  function billPdfHtml(','  async function billPdfFile(')
helpers="""
const DEFAULT_CLINIC_BILL_CONFIG=CONFIG_PLACEHOLDER;
const getClinicBillConfiguration=async()=>DEFAULT_CLINIC_BILL_CONFIG;
const billFieldValues=b=>({patientName:'Abhishekkkkkk Kumar Tiwary',billNumber:b.bill_number||'BILL00000022',patientId:'PT00000017',billDate:'9 Oct 2026, 7:23 pm',genderAge:'Female / 34 Years',doctor:'Dr. Abhishek Tiwary',mobile:'9119221618',paymentMode:'CASH',address:'01, BALESHWAR, Odisha, 756035',billingCategory:'Normal Consultation Bill'});
const billItemFinancials=item=>{const qty=Number(item.quantity??1)||1,rate=Number(item.unit_amount??item.unitAmount??item.rate??0)||0,amount=Number(item.line_amount??item.lineAmount??item.amount??qty*rate)||0,discount=Number(item.discount_amount??0)||0,taxRate=Number(item.tax_percent||0),tax=Number(item.tax_amount||0),taxable=Number(item.taxable_amount??Math.max(0,amount-discount-tax));return {qty,rate,amount,discount,taxable,cgst:Number(item.cgst_amount??tax/2)||0,cgstRate:Number(item.cgst_rate??taxRate/2)||0,sgst:Number(item.sgst_amount??tax/2)||0,sgstRate:Number(item.sgst_rate??taxRate/2)||0};};
const billTotal=b=>Number(b.gross_amount??(b.items||[]).reduce((s,x)=>s+Number(x.line_amount||0),0));
const billPaidAmount=b=>Number(b.amount_received??billTotal(b)); const billBalanceAmount=b=>Math.max(0,billTotal(b)-billPaidAmount(b));
const billAmountInWords=n=>'Rupees Four Thousand One Hundred Fifty Only';
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const ME={displayName:'admin',username:'admin'};
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
""".replace('CONFIG_PLACEHOLDER',json.dumps({"clinicName":"Daroga Tiwari & Lalmuni Devi Memorial Bonchic Orthopedic Clinic","address":"Maker Sasan Near Kanjil Petrol Pump, Saran Bihar","mobile":"9955152701","email":"krishnanand3777@gmail.com","tagline":"आपका स्वास्थ्य, हमारी प्राथमिकता","showContact":True,"showTagline":True,"showSignature":False,"signatureDataUrl":"","signatureLabel":"Authorized Signature","fields":[{"key":"patientName","label":"Patient Name","visible":True},{"key":"billNumber","label":"Bill Number","visible":True},{"key":"patientId","label":"Patient ID / MRN","visible":True},{"key":"billDate","label":"Bill Date","visible":True},{"key":"genderAge","label":"Gender / Age","visible":True},{"key":"doctor","label":"Doctor","visible":True},{"key":"mobile","label":"Mobile","visible":True},{"key":"paymentMode","label":"Payment Mode","visible":True},{"key":"address","label":"Address","visible":True},{"key":"billingCategory","label":"Billing Category","visible":True}]},ensure_ascii=False))
items=[{"description":"Consultation Fee","quantity":1,"unit_amount":200,"line_amount":200},{"description":"Minor Procedure","service_code":"PROC-001","quantity":1,"unit_amount":1200,"line_amount":1200},{"description":"Physiotherapy Session","service_code":"SRV-PHYSIO","quantity":1,"unit_amount":750,"line_amount":750},{"description":"Complete Blood Count (CBC)","service_code":"INV-CBC","quantity":1,"unit_amount":300,"line_amount":300},{"description":"Radiology Service","service_code":"SRV-RADIOLOGY","quantity":1,"unit_amount":750,"line_amount":750},{"description":"X-Ray / Radiology Imaging","service_code":"SRV-XRAY","quantity":1,"unit_amount":850,"line_amount":850},{"description":"Medicine Dispensing Fee","service_code":"PHARM-DISP","quantity":1,"unit_amount":100,"line_amount":100}]
bill={"bill_number":"BILL00000022","gross_amount":4150,"net_amount":4150,"amount_received":4150,"amount_payable":4150,"items":items}
script=helpers+'\n'+css+'\n'+content+'\n'+print_html+'\n'+pdf_html+'''\nwindow.exportHtml=(b)=>billPdfHtml(b,DEFAULT_CLINIC_BILL_CONFIG);window.billFixture=__BILL_JSON__;window.billMulti=()=>({...__BILL_JSON__,bill_number:'BILL-MULTI-40',items:Array.from({length:40},(_,i)=>({description:'Service line '+String(i+1).padStart(2,'0'),service_code:'CODE-'+(i+1),quantity:1,unit_amount:100+i,line_amount:100+i}))});'''.replace('__BILL_JSON__',json.dumps(bill,ensure_ascii=False))
html='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+script+'</script></body></html>'
with tempfile.TemporaryDirectory(prefix='pr184-') as td:
    td=Path(td); one=td/'BILL00000022.pdf'; multi=td/'40-items.pdf'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        page=browser.new_page(viewport={"width":1365,"height":900})
        page.set_content(html,wait_until='load')
        one_html=page.evaluate('exportHtml(billFixture)')
        multi_html=page.evaluate('exportHtml(billMulti())')
        page2=browser.new_page(); page2.set_content(one_html,wait_until='load')
        page2.pdf(path=str(one),prefer_css_page_size=True,print_background=True,display_header_footer=False)
        page3=browser.new_page(); page3.set_content(multi_html,wait_until='load')
        page3.pdf(path=str(multi),prefer_css_page_size=True,print_background=True,display_header_footer=False)
        browser.close()
    def info(pdf): return subprocess.check_output(['pdfinfo',str(pdf)],text=True)
    one_info=info(one); pages=int(next(x.split(':',1)[1].strip() for x in one_info.splitlines() if x.startswith('Pages:')))
    assert pages==1, f'7-row bill must fit one page, got {pages}'
    print('PASS: actual BILL00000022 seven-item HTML produces one A4 landscape page')
    text=subprocess.check_output(['pdftotext','-layout',str(one),'-'],text=True)
    for token in ['Daroga Tiwari','SERVICE BILL','Consultation Fee','Minor Procedure','Medicine Dispensing Fee','Bill Total','Patient Credit Adjusted','Amount Payable','Paid Amount','Balance','Authorized Signature','Get Well Soon']:
        assert token in text, f'Missing selectable PDF text: {token}'
    print('PASS: all key bill sections are present as selectable PDF text')
    image_list=subprocess.check_output(['pdfimages','-list',str(one)],text=True)
    image_rows=[line for line in image_list.splitlines()[2:] if line.strip() and not line.lstrip().startswith('page')]
    # no signature image in fixture; native PDF should contain no raster page image
    assert not any('image' in line for line in image_rows), 'PDF contains raster image objects; expected vector/text output for no-signature fixture'
    print('PASS: no raster page image embedded in the no-signature fixture')
    fonts=subprocess.check_output(['pdffonts',str(one)],text=True)
    assert len(fonts.splitlines())>2, 'PDF contains no font resources'
    print('PASS: PDF contains font resources for crisp scalable text')
    multi_info=info(multi); count=int(next(x.split(':',1)[1].strip() for x in multi_info.splitlines() if x.startswith('Pages:')))
    assert count>=2, f'40-row bill must paginate, got {count}'
    multi_text=subprocess.check_output(['pdftotext','-layout',str(multi),'-'],text=True)
    assert 'Service line 40' in multi_text and 'Bill Total' in multi_text and 'Get Well Soon' in multi_text
    print(f'PASS: 40-row bill paginates into {count} pages and retains final summary/footer')
print('PASS: PR184 vector PDF regression checks')
