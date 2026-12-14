from pathlib import Path
import base64, subprocess, json
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path(__file__).resolve().parents[1]
src=(root/'frontend/Billing/Billing.js').read_text()
start=src.index('  function billDocumentCss(){')
end=src.index('  async function downloadBillFormat',start)
code=src[start:end]
config={"clinicName":"Daroga Tiwari & Lalmuni Devi Memorial Bonchic Orthopedic Clinic","address":"Maker Sasan Near Kanjil Petrol Pump, Saran Bihar","mobile":"9955152701","email":"krishnanand3777@gmail.com","tagline":"आपका स्वास्थ्य, हमारी प्राथमिकता","showContact":True,"showTagline":True,"showSignature":False,"signatureDataUrl":"","signatureLabel":"Authorized Signature","fields":[{"key":"patientName","label":"Patient Name","visible":True},{"key":"billNumber","label":"Bill Number","visible":True},{"key":"patientId","label":"Patient ID / MRN","visible":True},{"key":"billDate","label":"Bill Date","visible":True},{"key":"genderAge","label":"Gender / Age","visible":True},{"key":"doctor","label":"Doctor","visible":True},{"key":"mobile","label":"Mobile","visible":True},{"key":"paymentMode","label":"Payment Mode","visible":True},{"key":"address","label":"Address","visible":True},{"key":"billingCategory","label":"Billing Category","visible":True}]}
helpers="""
const DEFAULT_CLINIC_BILL_CONFIG=CONFIG_PLACEHOLDER;
const getClinicBillConfiguration=async()=>DEFAULT_CLINIC_BILL_CONFIG;
const billFieldValues=b=>({patientName:'Abhishekkkkkk Kumar Tiwary',billNumber:b.bill_number||'BILL00000024',patientId:'PT00000013',billDate:'9 Oct 2026, 7:06 pm',genderAge:'Female / 34 Years',doctor:'Dr. Abhishek Tiwary',mobile:'9119221601',paymentMode:'Cash',address:'01, BALESHWAR, Odisha, 756035',billingCategory:'Normal Consultation Bill'});
const billItemTaxPercent=item=>Number(item.tax_percent||0);
const billItemFinancials=item=>{const qty=Number(item.quantity??1)||1,rate=Number(item.unit_amount??item.unitAmount??item.rate??0)||0,amount=Number(item.line_amount??item.lineAmount??item.amount??qty*rate)||0,discount=Number(item.discount_amount??0)||0,taxRate=Number(item.tax_percent||0),tax=Number(item.tax_amount||0),taxable=Number(item.taxable_amount??Math.max(0,amount-discount-tax));return {qty,rate,amount,discount,taxable,cgst:Number(item.cgst_amount??tax/2)||0,cgstRate:Number(item.cgst_rate??taxRate/2)||0,sgst:Number(item.sgst_amount??tax/2)||0,sgstRate:Number(item.sgst_rate??taxRate/2)||0};};
const billTotal=b=>Number(b.gross_amount??(b.items||[]).reduce((s,x)=>s+Number(x.line_amount||0),0));
const billPaidAmount=b=>Number(b.amount_received??billTotal(b));const billBalanceAmount=b=>Math.max(0,billTotal(b)-billPaidAmount(b));
const billAmountInWords=n=>'Rupees Four Thousand One Hundred Fifty Only';
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const ME={displayName:'admin',username:'admin'};
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
""".replace('CONFIG_PLACEHOLDER',json.dumps(config,ensure_ascii=False))
bill={"bill_number":"BILL00000022","gross_amount":4150,"net_amount":4150,"amount_received":4150,"amount_payable":4150,"items":[{"description":"Consultation Fee","quantity":1,"unit_amount":200,"line_amount":200},{"description":"Minor Procedure","service_code":"PROC-001","quantity":1,"unit_amount":1200,"line_amount":1200},{"description":"Physiotherapy Session","service_code":"SRV-PHYSIO","quantity":1,"unit_amount":750,"line_amount":750},{"description":"Complete Blood Count (CBC)","service_code":"INV-CBC","quantity":1,"unit_amount":300,"line_amount":300},{"description":"Radiology Service","service_code":"SRV-RADIOLOGY","quantity":1,"unit_amount":750,"line_amount":750},{"description":"X-Ray / Radiology Imaging","service_code":"SRV-XRAY","quantity":1,"unit_amount":850,"line_amount":850},{"description":"Medicine Dispensing Fee","service_code":"PHARM-DISP","quantity":1,"unit_amount":100,"line_amount":100}]}
script=helpers+'\n'+code+'\n'+"""window.makePdf=async(bill=BILLJSON)=>{const file=await billPdfFile(bill,DEFAULT_CLINIC_BILL_CONFIG);const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return {name:file.name,type:file.type,size:file.size,base64:btoa(binary)}};window.makeMultiPdf=async()=>{const b={...BILLJSON,bill_number:'BILL-MULTI-40',items:Array.from({length:40},(_,i)=>({description:'Service line '+String(i+1).padStart(2,'0'),service_code:'CODE-'+(i+1),quantity:1,unit_amount:100+i,line_amount:100+i}))};return makePdf(b)};""".replace('BILLJSON',json.dumps(bill,ensure_ascii=False))
html='<!doctype html><html><head><meta charset="utf-8"></head><body><script>'+script+'</script></body></html>'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1365,'height':900})
 page.set_content(html)
 result=page.evaluate('makePdf()')
 print('actual browser PDF result:',{k:v for k,v in result.items() if k!='base64'})
 import tempfile
 out=Path(tempfile.gettempdir())/'pr179-actual-generated.pdf';out.write_bytes(base64.b64decode(result['base64']))
 multi=page.evaluate('makeMultiPdf()'); multi_out=Path(tempfile.gettempdir())/'pr182-multipage.pdf'; multi_out.write_bytes(base64.b64decode(multi['base64'])); print('multi-page browser PDF bytes',multi['size']); b.close()
print('PDF saved',out,'bytes',out.stat().st_size)
base_info=subprocess.check_output(['pdfinfo',str(out)],text=True)
base_pages=int(next(line.split(':',1)[1].strip() for line in base_info.splitlines() if line.startswith('Pages:')))
assert base_pages==1, f'BILL00000022 seven-row fixture must fit on one page, got {base_pages}'
print('PASS: BILL00000022 seven-row/service-code fixture fits on exactly one A4 landscape page')
info=subprocess.check_output(['pdfinfo',str(multi_out)],text=True)
page_count=int(next(line.split(':',1)[1].strip() for line in info.splitlines() if line.startswith('Pages:')))
assert page_count>=2, f'40-row bill should paginate to multiple A4 pages, got {page_count}'
print(f'PASS: 40-row bill paginated into {page_count} A4 pages without renderer truncation')
last_png='/tmp/pr182-multi-last.png'
subprocess.run(['pdftoppm','-png','-f',str(page_count),'-singlefile','-r','100',str(multi_out),'/tmp/pr182-multi-last'],check=True)
last_img=Image.open(last_png).convert('RGB'); last_pixels=last_img.load(); last_ys=[]
for yy in range(last_img.height):
    for xx in range(last_img.width):
        if max(last_pixels[xx,yy])<220: last_ys.append(yy)
assert last_ys and max(last_ys)>last_img.height*0.70, 'Final multipage PDF page is missing its summary/footer region'
print('PASS: final multipage PDF page includes visible lower summary/footer content')
subprocess.run(['pdftoppm','-png','-f','1','-singlefile','-r','100',str(out),'/tmp/pr179-actual-generated'],check=True)
img=Image.open('/tmp/pr179-actual-generated.png').convert('RGB')
assert img.width > img.height, 'PDF page was not rendered in landscape orientation'
pixels=img.load(); xs=[]; ys=[]
for yy in range(img.height):
    for xx in range(img.width):
        if max(pixels[xx,yy]) < 220: xs.append(xx); ys.append(yy)
assert xs and ys, 'Rendered PDF page contains no visible bill content'
assert min(xs)>0 and max(xs)<img.width-1 and min(ys)>0 and max(ys)<img.height-1, 'Rendered PDF content touches/crops at page edges'
assert max(ys)>img.height*0.70, 'Rendered PDF is missing the lower bill summary/footer region'
print(f'PASS: actual Chromium canvas PDF renders with content inside page bounds ({img.width}x{img.height}px); summary/footer visible.')
out.unlink(missing_ok=True);multi_out.unlink(missing_ok=True);Path('/tmp/pr179-actual-generated.png').unlink(missing_ok=True);Path('/tmp/pr182-multi-last.png').unlink(missing_ok=True)
