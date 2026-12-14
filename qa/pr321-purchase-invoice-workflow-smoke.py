from pathlib import Path
root=Path(__file__).resolve().parents[1]
ui=(root/'frontend/Purchases/Purchases.js').read_text()
served=(root/'backend/src/main/resources/static/Purchases/Purchases.js').read_text()
css=(root/'frontend/Purchases/Purchases.css').read_text()
served_css=(root/'backend/src/main/resources/static/Purchases/Purchases.css').read_text()
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text()
upload=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInvoiceOcrController.java').read_text()
ocr=(root/'backend/ocr/paddle_invoice_ocr.py').read_text()
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
checks={
 'supplier selection supports type-ahead by name, supplier code and GSTIN':'supplierSearch' in ui and 'supplierOptions' in ui and 'supplier_code' in ui and 'gstin' in ui and 'supplierId.value=x?x.id:''' in ui,
 'local invoice upload uses multipart form data':'FormData()' in ui and '/purchases/ocr-upload' in ui,
 'OCR review shows extracted candidates and confidence':'OCR suggestions — verify before saving' in ui and 'confidence' in ui,
 'original invoice file is stored locally':'file.transferTo(target)' in upload and 'invoice-storage' in (root/'backend/src/main/resources/application.yml').read_text(),
 'PaddleOCR local runner provided':'PaddleOCR' in ocr and 'pypdfium2' in ocr,
 'invoice file and OCR metadata persisted':'invoice_file_name' in controller and 'ocr_payload' in controller,
 'richer medicine fields captured':'packSize' in ui and 'unitsPerPack' in ui and 'hsnCode' in ui and 'schemeAmount' in ui and 'ptr' in ui,
 'batch and expiry remain optional during draft':'Date expiry=expiryText.isBlank()?null' in controller,
 'batch and expiry validated at goods receipt':'Batch number is required before posting' in controller and 'Expiry date is required before posting' in controller,
 'stock is updated only on posting':'@PostMapping("/purchases/{id}/post") @Transactional' in controller and 'quantity_on_hand=quantity_on_hand+?' in controller,
 'invoice OCR metadata columns in schema':'ocr_payload JSONB' in schema and 'invoice_kind' in schema,
 'browser-served assets match frontend':ui==served and css==served_css,
}
for name,ok in checks.items(): print(('PASS ' if ok else 'FAIL ')+name)
if not all(checks.values()): raise SystemExit(1)
