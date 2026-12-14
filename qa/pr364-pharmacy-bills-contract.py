from pathlib import Path
root=Path(__file__).resolve().parents[1]
static=root/'backend/src/main/resources/static'
front=root/'frontend'
checks={
 'Pharmacy.js':('window.DLMPharmacyLegacyRoutes={dashboard,newBill}', 'request(\'/sales\'', 'No eligible in-stock batch'),
 'Billing/PharmacyBillsApi.js':("BASE='/api/v1/pharmacy/sales'", 'detail(id)', 'create(body)'),
 'Billing/PharmacyBillsRegister.js':('Pharmacy Bills Register', 'api().list(params)', 'api().detail(id)', 'Print Invoice'),
 'core/ApplicationRouter.js':('billing:()=>window.DLMPharmacyBillsRegister.open()', 'newBill:legacy().newBill'),
 'index.html':('PharmacyBillsApi.js', 'PharmacyBillsRegister.js', 'PharmacyBillsRegister.css'),
}
for name,needles in checks.items():
    a=(static/name).read_text()
    b=(front/name).read_text()
    assert a==b, f'frontend/backend mismatch: {name}'
    for needle in needles: assert needle in a, f'{name} missing {needle}'
controller=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyOperationsController.java').read_text()
assert '@PostMapping("/sales")' in controller and '@Transactional' in controller
assert '@GetMapping("/sales")' in controller and '@GetMapping("/sales/{saleId}")' in controller
assert 'pharmacy_sale_lines' in controller and 'pharmacy_sale_payments' in controller and 'pharmacy_stock_ledger' in controller
assert 'ORDER BY expiry_date,id FOR UPDATE' in controller
assert '/api/v1/bills' not in (static/'Billing/PharmacyBillsApi.js').read_text()
schema=(root/'backend/src/main/resources/db/schema.sql').read_text()
for col in ['billing_for','fulfilment','salesperson_id','dispensed_by_id','doctor_id','payment_mode','notes']:
    assert col in schema
print('PR364 pharmacy bills contract: PASS')
