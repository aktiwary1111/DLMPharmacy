#!/usr/bin/env python3
"""PR-177 regressions: Print / Download / Email / WhatsApp use the canonical bill PDF."""
from pathlib import Path
import subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
def fail(msg):
    print("FAIL:",msg); sys.exit(1)
source=ROOT/"frontend/Billing/Billing.js"
runtime=ROOT/"backend/src/main/resources/static/Billing/Billing.js"
s=source.read_text(encoding="utf-8")
if source.read_bytes()!=runtime.read_bytes(): fail("Billing.js frontend/runtime copies differ")
print("PASS: source/runtime Billing.js byte-identical")

start=s.index("  async function openBillPrintWindow(b,mode='a4',preopenedWindow=null){")
end=s.index("  async function billCanvasPages(b,configOverride){", start)
print_fn=s[start:end]
checks={
  "Print A4 path creates the canonical PDF": "const file=await billPdfFile(b)" in print_fn,
  "Print A4 path opens the canonical PDF blob": "URL.createObjectURL(file)" in print_fn and "w.location.replace(objectUrl)" in print_fn,
  "Print A4 path no longer launches a separate HTML print render": "billPrintHtml(" not in print_fn and "w.print()" not in print_fn,
  "download PDF uses the canonical builder": "normalized==='PDF') downloadFile(await assertValidBillPdf(await billPdfFile(b)))" in s,
  "email PDF uses the canonical builder": "format==='PDF'?await assertValidBillPdf(await billPdfFile(b)):await billJpgFile(b)" in s,
  "WhatsApp file share uses the canonical builder": "const file=format==='PDF'?await assertValidBillPdf(await billPdfFile(b)):await billJpgFile(b)" in s,
  "Total column heading and item values are left-aligned in the HTML template": ".bill-items th:last-child,.dlm-service-bill .bill-items td:last-child{text-align:left" in s,
  "Summary amounts start at the Total-column value origin": ".bill-totals col:first-child{width:calc(55mm - var(--bill-total-col))}" in s and ".bill-totals col:last-child{width:var(--bill-total-col)}" in s,
  "PDF print renderer requests A4 landscape": "@page{size:A4 landscape;margin:5mm}" in s and "function billPdfHtml(b,config)" in s,
  "View renders the production semantic HTML template": "billDocumentContentHtml(b,config)" in s and "const pages=await billCanvasPages(b,config)" not in s[s.index("  async function showBillView(id)"):s.index("  async function showBillDownload(id)")],
  "HTML renderer is limited to View; Print remains canonical PDF": "function billDocumentCss()" in s and "function billDocumentContentHtml(b,config)" in s and "const file=await billPdfFile(b)" in print_fn and "w.print()" not in print_fn,
  "configured bill preview uses canonical PDF generator": "billPdfFile(sample,config||DEFAULT_CLINIC_BILL_CONFIG)" in s,
  "PDF is the default format for Email and WhatsApp": 'value="PDF" checked' in s and 'value="TEXT" ${channel===\'SMS\'?\'checked\':\'\'}' in s,
  "Send UI explains Text is compact while PDF preserves layout": "PDF is selected by default to preserve the approved A4 Service Bill layout. Text is a compact message." in s,
}
for label,passed in checks.items():
    if not passed: fail(label)
    print("PASS:",label)
for rel in ["frontend/index.html","backend/src/main/resources/static/index.html"]:
    html=(ROOT/rel).read_text(encoding="utf-8")
    if "Billing/Billing.js?v=pr235-bill-html-borders-footer-pinned-actions" not in html:
        fail("PR-179 cache-buster missing from "+rel)
print("PASS: PR-179 cache-busting is synchronized")
for rel in ["frontend/Billing/Billing.js","frontend/ClinicBillConfiguration.js","frontend/Navigation.js","frontend/ApplicationCore.js","frontend/PageShell.js"]:
    proc=subprocess.run(["node","--check",str(ROOT/rel)],capture_output=True,text=True)
    if proc.returncode: fail("JavaScript syntax error in "+rel+": "+proc.stderr.strip())
print("PASS: relevant frontend JavaScript syntax checks")
probe=ROOT/"qa/pr177-print-window-runtime.js"
if not probe.exists(): fail("runtime helper probe was not generated")
proc=subprocess.run(["node",str(probe),str(source)],capture_output=True,text=True)
if proc.returncode: fail("print-window runtime probe failed: "+proc.stdout+proc.stderr)
print(proc.stdout.strip())
print("PASS: PR-177 parity regressions")
