#!/usr/bin/env python3
"""Dependency-free static checks for PR-174 clinic/bill configuration."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
PAIRS = [
    ("frontend/Billing/Billing.js", "backend/src/main/resources/static/Billing/Billing.js"),
    ("frontend/ClinicBillConfiguration.js", "backend/src/main/resources/static/ClinicBillConfiguration.js"),
    ("frontend/ClinicBillConfiguration.css", "backend/src/main/resources/static/ClinicBillConfiguration.css"),
    ("frontend/Navigation.js", "backend/src/main/resources/static/Navigation.js"),
    ("frontend/ApplicationCore.js", "backend/src/main/resources/static/ApplicationCore.js"),
    ("frontend/PageShell.js", "backend/src/main/resources/static/PageShell.js"),
    ("frontend/index.html", "backend/src/main/resources/static/index.html"),
]
KEYS = ["patientName", "billNumber", "patientId", "billDate", "genderAge", "doctor", "mobile", "paymentMode", "address", "billingCategory"]

def fail(msg):
    print(f"FAIL: {msg}")
    sys.exit(1)

for src, runtime in PAIRS:
    a, b = (ROOT / src), (ROOT / runtime)
    if not a.is_file() or not b.is_file():
        fail(f"required source/runtime file missing: {src} or {runtime}")
    if a.read_bytes() != b.read_bytes():
        fail(f"frontend/runtime mismatch: {src} != {runtime}")
print(f"PASS: {len(PAIRS)} frontend/runtime source pairs are byte-identical")

config_js = (ROOT / "frontend/ClinicBillConfiguration.js").read_text(encoding="utf-8")
billing_js = (ROOT / "frontend/Billing/Billing.js").read_text(encoding="utf-8")
controller = (ROOT / "backend/src/main/java/com/dlmclinicflow/core/ClinicBillConfigurationController.java").read_text(encoding="utf-8")
nav = (ROOT / "frontend/Navigation.js").read_text(encoding="utf-8")
schema = (ROOT / "backend/src/main/resources/db/schema.sql").read_text(encoding="utf-8")

for key in KEYS:
    if key not in config_js or key not in billing_js or key not in controller:
        fail(f"bill field config key missing from UI, renderer, or controller: {key}")
print("PASS: all 10 configurable patient/bill field keys exist in UI, renderer and backend")

checks = {
    "Administration navigation": "Clinic & Bill Configuration" in nav and "clinicBillConfiguration" in nav,
    "field reorder controls": 'data-cbc-move="up"' in config_js and 'data-cbc-move="down"' in config_js,
    "field visibility and label controls": "data-cbc-visible" in config_js and "data-cbc-label" in config_js,
    "JPG/JPEG file input": 'accept=".jpg,.jpeg,image/jpeg"' in config_js,
    "1 MB browser upload limit": "file.size>1024*1024" in config_js,
    "JPEG server-side validation": "validateJpegDataUrl" in controller and "MAX_JPEG_BYTES" in controller,
    "branch-scoped JSONB table": "clinic_bill_configuration" in schema and "configuration_json JSONB" in schema,
    "configured clinic data feeds HTML View and canonical PDF/JPG": "const config=await getClinicBillConfiguration()" in billing_js and "billDocumentContentHtml(b,config)" in billing_js and "async function billCanvasPages(b,configOverride)" in billing_js and "billPdfFile(sample,config||DEFAULT_CLINIC_BILL_CONFIG)" in billing_js,
    "Total column heading, item values and summary values share a left starting point": "text(headings[j],colEdges[j]+5,tableTop+3,10,'bold','left')" in billing_js and "text(cells[j],cellX,y,10.5,j===10?'bold':'normal','left')" in billing_js and "const totalValueX=colEdges[10]+5" in billing_js,
}
for label, ok in checks.items():
    if not ok:
        fail(label)
    print(f"PASS: {label}")

if "<script src=\"/ClinicBillConfiguration.js?v=pr174-config-fields-signature\"></script>" not in (ROOT / "frontend/index.html").read_text(encoding="utf-8"):
    fail("Clinic Bill Configuration script not included in frontend index")
print("PASS: configuration page script is included in frontend index")
print("PASS: PR-174 static regression checks completed")
