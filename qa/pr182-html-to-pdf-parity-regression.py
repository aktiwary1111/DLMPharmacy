#!/usr/bin/env python3
"""Current acceptance checks for HTML-derived Service Bill rendering (updated PR-235)."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'frontend/Billing/Billing.js'; runtime=ROOT/'backend/src/main/resources/static/Billing/Billing.js'; legacy=ROOT/'backend/src/main/resources/static/Billing.js'
s=src.read_text(encoding='utf-8')
def fail(msg): print('FAIL:',msg);sys.exit(1)
for token,label in [
 ('.dlm-service-bill .bill-clinic-header{display:block!important','bill clinic header reset'),
 ('.dlm-service-bill .bill-items thead th{font-weight:800;border-top:0!important;','single top rule above table headers'),
 ('.dlm-service-bill .bill-items tbody tr:last-child>td{border-bottom:0!important;}','no border below final service row'),
 ('.dlm-service-bill .bill-bottom-brand{margin-top:auto;padding:0 0 8mm;text-align:center;color:#000;flex:0 0 auto;}','footer bottom reserve'),
 ('function billDocumentContentHtml(b,config)','production HTML bill template'),
 ('function billPdfHtml(b,config)','PDF HTML renderer'),
 ('const file=await billPdfFile(b)','canonical PDF print/download path'),
]:
 if token not in s:fail('Missing '+label)
 print('PASS:',label)
for rel in ['Billing/Billing.js','Billing/Billing.css']:
 if (ROOT/'frontend'/rel).read_bytes()!=(ROOT/'backend/src/main/resources/static'/rel).read_bytes():fail('frontend/runtime mismatch: '+rel)
if src.read_bytes()!=legacy.read_bytes():fail('Legacy root static Billing.js is not synchronized')
print('PASS: active and legacy Billing.js runtime copies are synchronized')
for rel in ['frontend/index.html','backend/src/main/resources/static/index.html']:
 html=(ROOT/rel).read_text(encoding='utf-8')
 if 'pr235-bill-html-borders-footer-pinned-actions' not in html:fail('PR-235 cache-buster missing: '+rel)
print('PASS: active cache-busters request PR-235 assets')
for rel in ['frontend/Billing/Billing.js']:
 r=subprocess.run(['node','--check',str(ROOT/rel)],capture_output=True,text=True)
 if r.returncode:fail('JavaScript syntax error: '+r.stderr)
print('PASS: JavaScript syntax')
