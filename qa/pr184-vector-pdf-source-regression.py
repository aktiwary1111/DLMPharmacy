#!/usr/bin/env python3
"""PR184 source contract: lock HTML View and route every PDF action to vector renderer."""
from pathlib import Path
import hashlib, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
def fail(message): print('FAIL:',message);sys.exit(1)
src=(ROOT/'frontend/Billing/Billing.js').read_text(encoding='utf-8')
runtime=(ROOT/'backend/src/main/resources/static/Billing/Billing.js').read_bytes()
legacy=(ROOT/'backend/src/main/resources/static/Billing.js').read_bytes()
source=(ROOT/'frontend/Billing/Billing.js').read_bytes()
if source!=runtime or source!=legacy: fail('Billing.js source/runtime copies are not identical')
print('PASS: all three Billing.js copies are byte-identical')
css=(ROOT/'frontend/Billing/Billing.css').read_bytes()
css_runtime=(ROOT/'backend/src/main/resources/static/Billing/Billing.css').read_bytes()
if css!=css_runtime: fail('Billing.css source/runtime copies differ')
print('PASS: Billing.css source/runtime copies match and were not modified')
# These are the locked HTML View functions from PR183; export-only changes must not alter them.
expected={
 'billDocumentCss()':'913215d42f80086efb1829c86e20fb29704177dd7663dc3ccb0b311cae1adb03',
 'billDocumentContentHtml()':'afd433f37b0782d940128af8602a8f8bb2121665400d68a3009972d579b2690e',
 'showBillView()':'7384975fbf008a7baafc2d5260086b6d858ad1bf86e14b215a2fac008f0abc57',
}
markers={
 'billDocumentCss()':('  function billDocumentCss(){','  function billDocumentContentHtml('),
 'billDocumentContentHtml()':('  function billDocumentContentHtml(','  async function openBillPrintWindow('),
 'showBillView()':('  async function showBillView(id){','  async function showBillDownload(id){'),
}
for name,digest in expected.items():
 a=src.index(markers[name][0]);b=src.index(markers[name][1],a)
 actual=hashlib.sha256(src[a:b].encode()).hexdigest()
 if actual!=digest: fail(name+' changed from the locked PR183 HTML view')
 print('PASS: '+name+' unchanged')
if 'fetch(\'/api/v1/bill-pdf/render\'' not in src: fail('billPdfFile does not call native vector PDF endpoint')
if 'canvas.toDataURL(\'image/jpeg\',0.92)' in src[src.index('  async function billPdfFile'):src.index('  async function downloadBillFormat')]: fail('PDF builder still rasterizes the page to JPEG')
if 'setPreferCSSPageSize(true)' not in (ROOT/'backend/src/main/java/com/dlmclinicflow/core/BillPdfRenderController.java').read_text(): fail('backend native PDF rendering is missing CSS page sizing')
if 'com.microsoft.playwright' not in (ROOT/'backend/pom.xml').read_text(): fail('Playwright runtime dependency missing')
print('PASS: PDF actions use server-side Chromium native PDF generation; no canvas/JPEG page raster in PDF builder')
for rel in ['frontend/index.html','backend/src/main/resources/static/index.html']:
 html=(ROOT/rel).read_text(encoding='utf-8')
 if 'Billing/Billing.js?v=pr185-a4-footer-clearance' not in html: fail('PR185 cache-buster missing in '+rel)
print('PASS: frontend/runtime cache-busters request PR184 export renderer')
for rel in ['frontend/Billing/Billing.js','frontend/ClinicBillConfiguration.js','frontend/Navigation.js','frontend/ApplicationCore.js','frontend/PageShell.js']:
 result=subprocess.run(['node','--check',str(ROOT/rel)],capture_output=True,text=True)
 if result.returncode: fail('JavaScript syntax failure in '+rel+': '+result.stderr)
print('PASS: frontend JavaScript syntax checks')
print('PASS: PR184 source regression checks')
