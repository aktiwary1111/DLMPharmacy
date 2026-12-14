#!/usr/bin/env python3
"""Focused PR327 regressions: OCR image adapter, MM/YY expiry and purchase GST calculation."""
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
runner = ROOT / "backend" / "ocr" / "paddle_invoice_ocr.py"
spec = importlib.util.spec_from_file_location("dlm_ocr_runner", runner)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

rows = module.parse_invoice_rows([{
    "text": "Paracetamol 500mg BATCH123 12/27 10 0 15.00 25.00 5 12 150.00",
    "confidence": 0.96,
}])
assert len(rows) == 1, rows
assert rows[0]["batchNumber"] == "BATCH123", rows[0]
assert rows[0]["expiryDate"] == "2027-12-31", rows[0]
assert rows[0]["needsReview"] is True

java = (ROOT / "backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java").read_text()
assert "scheme_amount" in java and "taxable_value" in java
assert "cgst_amount" in java and "sgst_amount" in java and "igst_amount" in java
assert "Allowed GST rates: 0, 5, 12, 18, 28 or 40" in java
assert "isInterstate(id)" in java

ocr_source = runner.read_text()
assert "np.asarray(page_image.convert('RGB'))" in ocr_source
print("PR327 OCR/GST focused regressions: PASS")
