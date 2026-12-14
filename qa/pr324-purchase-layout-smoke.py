from pathlib import Path
root=Path(__file__).resolve().parents[1]
css=(root/'backend/src/main/resources/static/Purchases/Purchases.css').read_text(encoding='utf-8')
js=(root/'backend/src/main/resources/static/Purchases/Purchases.js').read_text(encoding='utf-8')
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java').read_text(encoding='utf-8')
assert '.pharmacy-purchase-form .purchase-line{display:grid;' in css
assert 'min-width:1450px' in css
assert '.pharmacy-purchase-form #purchaseLines{overflow-x:auto}' in css
assert '@media(max-width:520px)' in css
for tip in ['Enter batch number from the package you received.','Enter expiry date in MM/YY format.','Discount given by Distributor in % (enter 5 for 5%).','GST percentage should be 0, 5, 12, 18, 28 or 40.']:
 assert tip in js,tip
assert 'purchase-line' in js and 'runInvoiceOcr' in js and 'savePurchase' in js
assert (root/'frontend/Purchases/Purchases.js').read_bytes()==(root/'backend/src/main/resources/static/Purchases/Purchases.js').read_bytes()
assert (root/'frontend/Purchases/Purchases.css').read_bytes()==(root/'backend/src/main/resources/static/Purchases/Purchases.css').read_bytes()
print('PR324 purchase layout static smoke checks passed against the independent Purchases module.')
