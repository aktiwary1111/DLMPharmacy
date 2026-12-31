#!/usr/bin/env python3
"""Real PaddleOCR smoke/accuracy acceptance using a generated, known invoice image."""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RUNNER = ROOT / "backend" / "ocr" / "paddle_invoice_ocr.py"
SPEC = importlib.util.spec_from_file_location("dlm_invoice_ocr", RUNNER)
OCR_MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(OCR_MODULE)

# Deterministic parser regression: the batch token is the first token after
# the medicine description and must not be skipped by the parser boundary.
fixture_row = {
    "text": "Paracetamol 500mg BATCH123 12/2028 10 2 1.50 20.00 0 5 15.75",
    "confidence": 0.99,
}
parsed = OCR_MODULE.parse_invoice_rows([fixture_row])
assert parsed, "Parser did not return the known medicine line"
assert parsed[0]["medicineName"] == "Paracetamol 500mg", parsed[0]
assert parsed[0]["batchNumber"] == "BATCH123", parsed[0]
assert parsed[0]["expiryDate"] == "2028-12-31", parsed[0]
assert parsed[0]["quantity"] == 10.0 and parsed[0]["freeQuantity"] == 2.0, parsed[0]

# PaddleOCR often emits each invoice column as a separate text box. The row
# assembler must combine boxes sharing a visual baseline before parsing.
split_row = [
    {"text": "Paracetamol 500mg", "confidence": 0.99, "y": 500.0, "page": 0},
    {"text": "BATCH123", "confidence": 0.99, "y": 501.0, "page": 0},
    {"text": "12/2028", "confidence": 0.99, "y": 499.0, "page": 0},
    {"text": "10 2", "confidence": 0.99, "y": 502.0, "page": 0},
    {"text": "1.50 20.00 0 5 15.75", "confidence": 0.99, "y": 500.0, "page": 0},
]
split_parsed = OCR_MODULE.parse_invoice_rows(split_row)
assert split_parsed, "Split OCR columns were not assembled into a medicine candidate"
assert split_parsed[0]["medicineName"] == "Paracetamol 500mg", split_parsed[0]
assert split_parsed[0]["batchNumber"] == "BATCH123", split_parsed[0]
assert split_parsed[0]["quantity"] == 10.0 and split_parsed[0]["freeQuantity"] == 2.0, split_parsed[0]

# Real supplier sample layout regression (two pages, HSN + MRP + Rate + Dis +
# SGST + CGST + Amount; no free-quantity column).
supplier_page1 = OCR_MODULE.parse_invoice_rows([{
    "text": "1 12 200ML CYPOLACTIN SYP KL26D1039 3/28 21069099 123.00 28.00 4.76 2.50 2.50 336.00",
    "confidence": 0.96,
}])
assert len(supplier_page1) == 1, supplier_page1
row1 = supplier_page1[0]
assert row1["medicineName"] == "CYPOLACTIN SYP", row1
assert row1["batchNumber"] == "KL26D1039" and row1["expiryDate"] == "2028-03-31", row1
assert row1["hsnCode"] == "21069099" and row1["quantity"] == 12.0, row1
assert row1["freeQuantity"] is None, row1
assert row1["mrp"] == 123.0 and row1["purchaseRate"] == 28.0, row1
assert row1["discountValue"] == 4.76 and row1["discountPct"] is None, row1
assert row1["sgstRate"] == 2.5 and row1["cgstRate"] == 2.5 and row1["gstRate"] == 5.0, row1
assert row1["amount"] == 336.0 and row1["needsReview"] is True, row1

supplier_page2 = OCR_MODULE.parse_invoice_rows([{
    "text": "16 20 10*1*1 LINEZO-ACTION TAB AHZDFG007 7/28 30049099 374.99 75.00 4.76 2.50 2.50 1500.00",
    "confidence": 0.94,
}])
assert len(supplier_page2) == 1, supplier_page2
row2 = supplier_page2[0]
assert row2["medicineName"] == "LINEZO-ACTION TAB", row2
assert row2["batchNumber"] == "AHZDFG007" and row2["expiryDate"] == "2028-07-31", row2
assert row2["hsnCode"] == "30049099" and row2["quantity"] == 20.0, row2
assert row2["mrp"] == 374.99 and row2["purchaseRate"] == 75.0, row2
assert row2["amount"] == 1500.0 and row2["gstRate"] == 5.0, row2

supplier_blank_batch = OCR_MODULE.parse_invoice_rows([{
    "text": "17 20 20*15T PANTAPOINT-40 TAB 30049099 163.08 22.00 4.76 2.50 2.50 440.00",
    "confidence": 0.91,
}])
assert len(supplier_blank_batch) == 1, supplier_blank_batch
row3 = supplier_blank_batch[0]
assert row3["medicineName"] == "PANTAPOINT-40 TAB", row3
assert row3["batchNumber"] is None and row3["expiryDate"] is None, row3
assert row3["hsnCode"] == "30049099" and row3["quantity"] == 20.0, row3
assert row3["mrp"] == 163.08 and row3["purchaseRate"] == 22.0, row3
assert row3["amount"] == 440.0 and row3["gstRate"] == 5.0, row3
print("PASS: actual supplier sample layout regression covers a row with blank batch and expiry (7 assertions)")
print("PASS: real supplier table-layout parser regression, page 1 and page 2 (22 assertions)")

# F-219: scheme extraction is conservative and requires explicit labels.
scheme = OCR_MODULE.parse_scheme_metadata(
    "Scheme Code: DIST-FREE-10\\nScheme Type: Buy X Get Y"
)
assert scheme["schemeCode"] == "DIST-FREE-10", scheme
assert scheme["schemeType"] == "BUY_X_GET_Y", scheme
percent_scheme = OCR_MODULE.parse_scheme_metadata(
    "Offer Code: MFR-APR-05; Offer Type: Percentage Discount"
)
assert percent_scheme["schemeCode"] == "MFR-APR-05", percent_scheme
assert percent_scheme["schemeType"] == "PERCENT_DISCOUNT", percent_scheme
fixed_scheme = OCR_MODULE.parse_scheme_metadata("Scheme Type: Fixed Discount")
assert fixed_scheme["schemeType"] == "FIXED_DISCOUNT", fixed_scheme
unknown_scheme = OCR_MODULE.parse_scheme_metadata("Discount: 5%")
assert unknown_scheme == {"schemeCode": None, "schemeType": None}, unknown_scheme
print("PASS: explicit scheme code/type extraction and fail-closed unknown handling (5 assertions)")

try:
    from PIL import Image, ImageDraw, ImageFont
except Exception as exc:
    raise SystemExit("Pillow unavailable after OCR dependency installation: " + str(exc))

font_candidates = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
]
font_path = next((p for p in font_candidates if Path(p).exists()), None)
font = ImageFont.truetype(font_path, 42) if font_path else ImageFont.load_default()
image = Image.new("RGB", (2400, 1350), "white")
draw = ImageDraw.Draw(image)
lines = [
    "SAMPLE MEDICAL DISTRIBUTORS",
    "TAX INVOICE",
    "Invoice No: TEST-INV-2026-001",
    "Invoice Date: 31/12/2026",
    "GSTIN: 29ABCDE1234F1Z5",
    "Medicine                 Batch       Expiry    Qty  Free  Rate    MRP   Disc GST Amount",
    "Paracetamol 500mg         BATCH123    12/2028   10   2     1.50   20.00 0    5   15.75",
    "Grand Total: 15.75",
]
y = 100
for line in lines:
    draw.text((100, y), line, fill="black", font=font)
    y += 135

with tempfile.TemporaryDirectory(prefix="dlm-ocr-acceptance-") as tmp:
    fixture = Path(tmp) / "known-invoice.png"
    image.save(fixture, format="PNG", dpi=(300, 300))
    env = os.environ.copy()
    env.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
    result = subprocess.run(
        [sys.executable, str(RUNNER), str(fixture)],
        capture_output=True, text=True, timeout=300, env=env,
    )
    combined = (result.stdout or "") + "\n" + (result.stderr or "")
    if result.returncode != 0:
        raise SystemExit("PaddleOCR runner failed (exit " + str(result.returncode) + "):\n" + combined[-5000:])
    start, end = result.stdout.find("{"), result.stdout.rfind("}")
    if start < 0 or end <= start:
        raise SystemExit("PaddleOCR did not emit JSON. Output:\n" + combined[-5000:])
    payload = json.loads(result.stdout[start:end + 1])
    extracted = payload.get("extracted") or {}
    checks = {
        "invoice number": extracted.get("supplierInvoiceNumber") == "TEST-INV-2026-001",
        "invoice date": extracted.get("invoiceDate") == "31/12/2026",
        "GSTIN": extracted.get("supplierGstin") == "29ABCDE1234F1Z5",
        "grand total": extracted.get("grandTotal") == "15.75",
    }
    candidates = extracted.get("lines") or []
    candidate = next((x for x in candidates if "paracetamol" in (x.get("medicineName") or "").lower()), None)
    checks["medicine candidate"] = candidate is not None
    if candidate:
        checks["batch number"] = candidate.get("batchNumber") == "BATCH123"
        checks["expiry date"] = candidate.get("expiryDate") == "2028-12-31"
        checks["quantity"] = candidate.get("quantity") == 10.0
        checks["free quantity"] = candidate.get("freeQuantity") == 2.0
        checks["purchase rate"] = candidate.get("purchaseRate") == 1.5
        checks["MRP"] = candidate.get("mrp") == 20.0
        checks["discount percentage stays unknown when OCR merges zero with MRP"] = candidate.get("discountPct") is None
        checks["GST rate"] = candidate.get("gstRate") == 5.0
        checks["line amount"] = candidate.get("amount") == 15.75
        checks["human review flag"] = candidate.get("needsReview") is True
    failed = [name for name, passed in checks.items() if not passed]
    for name, passed in checks.items():
        print(("PASS: " if passed else "FAIL: ") + "real PaddleOCR " + name)
    if failed:
        print("OCR text lines:", json.dumps(extracted.get("textLines", []), ensure_ascii=False))
        print("OCR candidates:", json.dumps(candidates, ensure_ascii=False))
        raise SystemExit("Real OCR acceptance failed: " + ", ".join(failed))
    print("Real PaddleOCR generated-invoice acceptance passed: " + str(len(checks)) + " assertions.")
