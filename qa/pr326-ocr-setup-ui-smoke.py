from pathlib import Path
root=Path(__file__).resolve().parents[1]
js=(root/'backend/src/main/resources/static/Pharmacy.js').read_text(encoding='utf-8')
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInvoiceOcrController.java').read_text(encoding='utf-8')
assert '(required before posting)' not in js
assert 'OCR setup / processing detail:' in js
assert "body.ocrStatus==='ENGINE_ERROR'" in js
assert 'result.put("ocrMessage",diagnostic' in controller
assert 'resolvePython()' in controller and '.venv-ocr' in controller
assert (root/'backend/ocr/setup-ocr.ps1').exists()
print('PR326 OCR setup/UI smoke checks passed')
