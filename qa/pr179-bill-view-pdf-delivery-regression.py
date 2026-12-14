#!/usr/bin/env python3
"""PR-179 regression checks for restored HTML View and canonical PDF delivery paths."""
from pathlib import Path
import subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
def fail(msg):
    print('FAIL:', msg); sys.exit(1)
src=ROOT/'frontend/Billing/Billing.js'
runtime=ROOT/'backend/src/main/resources/static/Billing/Billing.js'
css_src=ROOT/'frontend/Billing/Billing.css'
css_runtime=ROOT/'backend/src/main/resources/static/Billing/Billing.css'
s=src.read_text(encoding='utf-8'); css=css_src.read_text(encoding='utf-8')
if src.read_bytes()!=runtime.read_bytes(): fail('Billing.js source/runtime mismatch')
if css_src.read_bytes()!=css_runtime.read_bytes(): fail('Billing.css source/runtime mismatch')
print('PASS: Billing JS/CSS source and Spring Boot runtime copies are byte-identical')
legacy_runtime=ROOT/'backend/src/main/resources/static/Billing.js'
if src.read_bytes()!=legacy_runtime.read_bytes(): fail('Legacy root static Billing.js is not synchronized with canonical source')
print('PASS: legacy root static Billing.js synchronized')
checks={
 'Bill View renders semantic HTML': 'billDocumentContentHtml(b,config)' in s and 'dlm-bill-configured-preview' in s,
 'Bill View no longer renders canvas page images': 'const pages=await billCanvasPages(b,config)' not in s[s.index('  async function showBillView(id)'):s.index('  async function showBillDownload(id)')],
 'HTML view clinic heading has scoped wrapping rules': '.dlm-service-bill .bill-clinic-name' in s and 'white-space:normal' in s,
 'Total column HTML cells are left-aligned': '.bill-items th:last-child,.dlm-service-bill .bill-items td:last-child{text-align:left' in s,
 'Summary values are left-aligned': '.bill-totals td:last-child{text-align:left' in s,
 'Summary value column aligns to Total column origin': '.bill-totals col:first-child{width:calc(55mm - var(--bill-total-col))}' in s and '.bill-totals col:last-child{width:var(--bill-total-col)}' in s,
 'Print still uses canonical PDF builder': 'const file=await billPdfFile(b)' in s and 'w.location.replace(objectUrl)' in s,
 'Download PDF still uses canonical PDF builder': "normalized==='PDF') downloadFile(await assertValidBillPdf(await billPdfFile(b)))" in s,
 'Email PDF attachment still uses canonical PDF builder': "format==='PDF'?await assertValidBillPdf(await billPdfFile(b)):await billJpgFile(b)" in s,
 'WhatsApp PDF uses file sharing or explicit manual-attach fallback': 'navigator.canShare({files:[file]})' in s and 'attach ${file.name} from Downloads before sending.' in s,
 'WhatsApp uses a real browser URL and detects blocked popups': 'https://web.whatsapp.com/send?phone=' in s and "window.open(waUrl,'_blank')" in s and '{appProtocol:true}' not in s,
 'PDF signature line uses the approved HTML renderer CSS': '.bill-signature-line{position:absolute;left:4mm;right:4mm;top:-2.8mm' in s,
 'SMTP password is environment-configured, not a source placeholder': 'DLM_BILL_EMAIL_SMTP_PASSWORD' in (ROOT/'backend/src/main/resources/application.yml').read_text(encoding='utf-8') and 'xxxxxxxxxx' not in (ROOT/'backend/src/main/java/com/dlmclinicflow/core/BillEmailDeliveryService.java').read_text(encoding='utf-8'),
 'PDF export is painted from production HTML DOM': 'billDocumentContentHtml(b,cfg)' in s and 'getBoundingClientRect()' in s and 'ctx.fillText(g.text' in s,
 'PDF page renderer preserves HTML-derived row boundaries': "const originalRows=Array.from(rootArticle.querySelectorAll('.bill-items tbody tr'))" in s and 'Service row ${cursor+1} is taller' in s,
 'PDF raster uses high-resolution output': 'const PAGE_W=1120,PAGE_H=792,CONTENT_X=40,CONTENT_Y=25,CONTENT_W=1040,CONTENT_H=PAGE_H-CONTENT_Y*2,RASTER=2' in s,
 'Configured preview retains PDF output path': 'billPdfFile(sample,config||DEFAULT_CLINIC_BILL_CONFIG)' in s,
}
for label,ok in checks.items():
    if not ok: fail(label)
    print('PASS:', label)
for rel in ['frontend/index.html','backend/src/main/resources/static/index.html']:
    html=(ROOT/rel).read_text(encoding='utf-8')
    if 'Billing/Billing.js?v=pr235-bill-html-borders-footer-pinned-actions' not in html: fail('PR182 JS cache-buster missing from '+rel)
    if 'Billing/Billing.css?v=pr235-bill-html-borders-footer-pinned-actions' not in html: fail('Unexpected CSS cache-buster change in '+rel)
print('PASS: frontend/runtime cache-busters updated')
for rel in ['frontend/Billing/Billing.js','frontend/ClinicBillConfiguration.js','frontend/Navigation.js','frontend/ApplicationCore.js','frontend/PageShell.js']:
    proc=subprocess.run(['node','--check',str(ROOT/rel)],capture_output=True,text=True)
    if proc.returncode: fail('JS syntax error in '+rel+': '+proc.stderr.strip())
print('PASS: JS syntax checks')
for probe in ['qa/pr177-print-window-runtime.js','qa/pr179-whatsapp-target-runtime.js']:
    proc=subprocess.run(['node',str(ROOT/probe),str(ROOT/'frontend/Billing/Billing.js')],capture_output=True,text=True)
    if proc.returncode: fail(probe+' failed: '+proc.stdout+proc.stderr)
    print('PASS:', probe, '-', proc.stdout.strip().splitlines()[-1] if proc.stdout.strip() else 'ok')
print('PASS: PR-179 bill view/export/delivery source regressions')
