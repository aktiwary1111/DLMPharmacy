from pathlib import Path
root=Path(__file__).resolve().parents[1]
js=(root/'frontend/Reports/Reports.js').read_text()
ctrl=(root/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyOperationsController.java').read_text()
checks={
 'GST Sales Register is first landing report':"activeReport='gstSalesRegister'" in js,
 'Sales and Sales Return report types are present':'value="SALES"' in js and 'value="RETURNS"' in js,
 'Month selector and Go action are present':'type="month"' in js and "el('gstGo').onclick=load" in js,
 'Payment mode filter uses supported modes':'value="CREDIT_CARD"' in js and 'value="DEBIT_CARD"' in js and 'value="BANK_TRANSFER"' in js,
 'Advanced tax and status filters are present':"id=\"gstTax\"" in js and "id=\"gstStatus\"" in js,
 'Amount range filters are present':"id=\"gstMin\"" in js and "id=\"gstMax\"" in js,
 'Search includes invoice and customer fields':'gstSearch' in js and 'customer_phone' in js,
 'Pagination uses only 10, 15 and 20':'<option>10</option><option>15</option><option>20</option>' in js,
 'Print and Excel/CSV exports are present':"el('gstPrint').onclick" in js and "el('gstExcel').onclick" in js and "el('gstCsv').onclick" in js,
 'Sales response exposes customer mobile additively':'c.phone customer_phone' in ctrl,
 'Reports page remains isolated':'window.DLMReports={openLanding}' in js and 'DLMInventory' not in js,
 'Frontend/backend Reports JS parity':(root/'frontend/Reports/Reports.js').read_bytes()==(root/'backend/src/main/resources/static/Reports/Reports.js').read_bytes(),
 'Frontend/backend Reports CSS parity':(root/'frontend/Reports/Reports.css').read_bytes()==(root/'backend/src/main/resources/static/Reports/Reports.css').read_bytes(),
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+name)
print(f'RESULT: {sum(checks.values())}/{len(checks)} checks passed')
raise SystemExit(0 if all(checks.values()) else 1)
