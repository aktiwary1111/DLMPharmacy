import importlib.util
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'backend/ocr/paddle_invoice_ocr.py'
spec=importlib.util.spec_from_file_location('invoice_ocr',p)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
rows=mod.parse_invoice_rows([
 {'text':'1 Paracetamol 500mg TAB BATCH PCT2401 12/12/2027 10 2 5.50 12.00 0 12 55.00','confidence':0.98},
 {'text':'GRAND TOTAL 55.00','confidence':0.99},
 {'text':'Terms and conditions apply','confidence':0.96},
])
assert len(rows)==1, rows
r=rows[0]
assert 'Paracetamol' in r['medicineName'], r
assert r['batchNumber']=='PCT2401', r
assert r['expiryDate']=='2027-12-12', r
assert r['needsReview'] is True and r['confidence']<=0.65, r
assert r['quantity']==10 and r['freeQuantity']==2, r
print('PASS conservative medicine-line candidate extraction')
print('PASS batch and expiry candidate extraction')
print('PASS human-review flag and capped confidence')
