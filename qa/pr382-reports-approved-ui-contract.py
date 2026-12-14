from pathlib import Path
root=Path(__file__).resolve().parents[1]
front=root/'frontend'; back=root/'backend/src/main/resources/static'
js=(front/'Reports/Reports.js').read_text(); css=(front/'Reports/Reports.css').read_text()
checks={
 'GSTR-1 Sales Summary is the default report': "let activeGroup='gst',activeReport='gstr1'" in js and "activeReport='gstr1'" in js[js.index('function openLanding'):],
 'GSTR-1 uses the existing sales API': "if(activeReport==='gstr1'){await loadGstr1Summary(host);return;}" in js and "get('/sales')" in js,
 'Summary derives four tax KPI totals from returned records': all(x in js for x in ["sum('taxable_total')","sum('cgst_total')","sum('sgst_total')","sum('igst_total')"]),
 'Status defaults to Posted and supports All': '<option value="POSTED">Posted</option><option value="ALL">All</option>' in js,
 'Date/tax/status/amount/search filters are applied': all(x in js for x in ["el('g1From').value","el('g1To').value","el('g1Tax').value","el('g1Status').value","el('g1Min').value","el('g1Max').value","el('g1Search').value"]),
 'CSV export uses filtered rows': "csv('DLM-GSTR1-Sales-Summary',cols,shown.map" in js,
 'No-records empty state is implemented': 'No records found for the selected filters' in js and '.dlm-gstr1-empty' in css,
 'Approved two-column desktop layout is implemented': 'grid-template-columns:minmax(280px,320px) minmax(0,1fr)' in css,
 'Reports catalogue avoids global fixed aside styling': '<div class="dlm-report-sidebar"' in js and '<aside class="dlm-report-sidebar"' not in js,
 'Report workspace avoids global main margin styling': '<section class="dlm-report-main"' in js and '<main class="dlm-report-main"' not in js,
 'Sidebar has vertical-only scrolling and no horizontal overflow': 'overflow-y:auto;overflow-x:hidden' in css,
 'Responsive stacked layout is implemented': '@media(max-width:900px){.dlm-report-layout{grid-template-columns:minmax(0,1fr)}' in css,
 'Inline advanced filters do not create a covering drawer': '.dlm-gstr1-advanced{flex:1 0 100%' in css,
 'Frontend/backend Reports JS parity': (front/'Reports/Reports.js').read_bytes()==(back/'Reports/Reports.js').read_bytes(),
 'Frontend/backend Reports CSS parity': (front/'Reports/Reports.css').read_bytes()==(back/'Reports/Reports.css').read_bytes(),
 'Frontend/backend shell parity': (front/'index.html').read_bytes()==(back/'index.html').read_bytes(),
}
for label,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+label)
print(f'RESULT: {sum(checks.values())}/{len(checks)} checks passed')
raise SystemExit(0 if all(checks.values()) else 1)
