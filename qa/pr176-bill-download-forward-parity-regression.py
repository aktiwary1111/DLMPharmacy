#!/usr/bin/env python3
"""PR-176 regressions for print/download/forward bill layout parity."""
from pathlib import Path
import subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
def fail(msg):
    print("FAIL:",msg);sys.exit(1)
source=ROOT/"frontend/Billing/Billing.js"
runtime=ROOT/"backend/src/main/resources/static/Billing/Billing.js"
s=source.read_text(encoding="utf-8")
if source.read_bytes()!=runtime.read_bytes(): fail("Billing.js frontend/runtime copies differ")
print("PASS: source/runtime Billing.js byte-identical")
checks={
  "Bill View restores semantic HTML while exports retain canonical canvas": "function billDocumentContentHtml(b,config)" in s and "billDocumentContentHtml(b,config)" in s[s.index("  async function showBillView(id)"):s.index("  async function showBillDownload(id)")] and "const pages=await billCanvasPages(b,configOverride)" in s,
  "PDF summary amount values share the Total-column start": "const totalValueX=colEdges[10]+5" in s and "text(money(value),totalValueX,y,11,'bold','left')" in s,
  "HTML summary values share the Total-column start": ".bill-totals col:first-child{width:calc(55mm - var(--bill-total-col))}" in s and ".bill-totals col:last-child{width:var(--bill-total-col)}" in s and '<col style="width:calc(55mm - var(--bill-total-col))"><col style="width:var(--bill-total-col)">' in s,
  "canvas Total heading and row values left-aligned": "text(headings[j],colEdges[j]+5,tableTop+3,10,'bold','left')" in s and "text(cells[j],cellX,y,10.5,j===10?'bold':'normal','left')" in s,
  "summary values share the Total-column value origin": "const totalValueX=colEdges[10]+5" in s and "text(money(value),totalValueX,y,11,'bold','left')" in s,
  "seven rows fit with corrected summary-tail estimate": "7*(14.5+shortBillSpaceBoost/4)" in s and "7*(15.5+shortBillSpaceBoost/4)" not in s,
  "PDF uses standard A4 landscape page boxes": "pageHeightA4=595.2756" in s and "/MediaBox [0 0 ${pageWidth} ${pageHeightA4}]" in s,
  "PDF keeps image aspect ratio and top-aligns page content": "${imageHeight} 0 ${imageYOffset} cm" in s,
}
for label,passed in checks.items():
    if not passed: fail(label)
    print("PASS:",label)
for rel in ["frontend/index.html","backend/src/main/resources/static/index.html"]:
    html=(ROOT/rel).read_text(encoding="utf-8")
    if "Billing/Billing.js?v=pr180-pdf-delivery-reliability" not in html: fail("PR-178 cache buster missing from "+rel)
print("PASS: PR-179 cache busting is synchronized")
for rel in ["frontend/Billing/Billing.js","frontend/ClinicBillConfiguration.js","frontend/Navigation.js","frontend/ApplicationCore.js","frontend/PageShell.js"]:
    proc=subprocess.run(["node","--check",str(ROOT/rel)],capture_output=True,text=True)
    if proc.returncode: fail("JavaScript syntax error in "+rel+": "+proc.stderr.strip())
print("PASS: relevant frontend JavaScript syntax checks")
