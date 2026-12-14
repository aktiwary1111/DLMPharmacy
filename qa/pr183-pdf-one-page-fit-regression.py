#!/usr/bin/env python3
"""PR-183 acceptance guard: export renderer changed; working HTML View stays locked."""
from pathlib import Path
import hashlib, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'frontend/Billing/Billing.js'; runtime=ROOT/'backend/src/main/resources/static/Billing/Billing.js'; legacy=ROOT/'backend/src/main/resources/static/Billing.js'
s=src.read_text(encoding='utf-8')
def fail(msg): print('FAIL:',msg);sys.exit(1)
def function_hash(source,start_marker,end_marker):
    a=source.index(start_marker);b=source.index(end_marker,a);return hashlib.sha256(source[a:b].encode()).hexdigest()
locked={
 'billDocumentCss()':'913215d42f80086efb1829c86e20fb29704177dd7663dc3ccb0b311cae1adb03',
 'billDocumentContentHtml()':'afd433f37b0782d940128af8602a8f8bb2121665400d68a3009972d579b2690e',
 'showBillView()':'7384975fbf008a7baafc2d5260086b6d858ad1bf86e14b215a2fac008f0abc57',
}
markers={
 'billDocumentCss()':('  function billDocumentCss(){','  function billDocumentContentHtml('),
 'billDocumentContentHtml()':('  function billDocumentContentHtml(','  async function openBillPrintWindow('),
 'showBillView()':('  async function showBillView(id){','  async function showBillDownload(id){'),
}
for name,expected in locked.items():
    actual=function_hash(s,*markers[name])
    if actual!=expected:fail(f'{name} changed; the working HTML View/template is locked in PR-182')
    print('PASS: '+name+' unchanged from PR-181')
if src.read_bytes()!=runtime.read_bytes() or src.read_bytes()!=legacy.read_bytes():fail('Billing.js runtime copies differ')
print('PASS: all three Billing.js copies are identical')
css=ROOT/'frontend/Billing/Billing.css';css_runtime=ROOT/'backend/src/main/resources/static/Billing/Billing.css'
if css.read_bytes()!=css_runtime.read_bytes():fail('Billing.css source/runtime mismatch')
if hashlib.sha256(css.read_bytes()).hexdigest()!='4c1ab1f40e090ed55c301edde32b7f6b99438a4915fecb390b1a4f373e4431ed':fail('Billing.css differs from locked PR-181 CSS')
print('PASS: Billing.css unchanged from PR-181')
renderer=s[s.index('  async function billCanvasPages(b,configOverride){'):s.index('  async function billJpgFile',s.index('  async function billCanvasPages(b,configOverride){'))]
for token in ['billDocumentContentHtml(b,cfg)','billDocumentCss()','getBoundingClientRect()','createTreeWalker','RASTER=2','MIN_SINGLE_PAGE_SCALE=0.86','height<=CONTENT_H/MIN_SINGLE_PAGE_SCALE','min-height:0!important;height:auto!important']:
    if token not in renderer:fail('HTML-to-PDF renderer is missing '+token)
print('PASS: PDF raster uses the production HTML/CSS and browser DOM geometry')
for rel in ['frontend/index.html','backend/src/main/resources/static/index.html']:
    html=(ROOT/rel).read_text(encoding='utf-8')
    if 'Billing/Billing.js?v=pr183-pdf-natural-height-fit' not in html:fail('PR-183 cache-buster missing from '+rel)
print('PASS: runtime cache-busters request PR-183 Billing.js')
for rel in ['frontend/Billing/Billing.js','frontend/ClinicBillConfiguration.js','frontend/Navigation.js','frontend/ApplicationCore.js','frontend/PageShell.js']:
    result=subprocess.run(['node','--check',str(ROOT/rel)],capture_output=True,text=True)
    if result.returncode:fail(f'Node syntax error in {rel}: {result.stderr}')
print('PASS: frontend JavaScript syntax checks')
print('PASS: PR-183 one-page PDF fit source acceptance checks')
