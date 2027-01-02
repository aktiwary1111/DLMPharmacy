#!/usr/bin/env python3
"""Real PaddleOCR smoke/accuracy acceptance using a generated, known invoice image."""
import importlib.util
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# OCR discount is a monetary amount, never a percentage. Keep the review UI
# field name aligned with the invoice API and retain legacy parser compatibility.
for ui_path in (
    ROOT / "frontend" / "ProcurementInvoices" / "ProcurementInvoices.js",
    ROOT / "backend" / "src" / "main" / "resources" / "static" / "ProcurementInvoices" / "ProcurementInvoices.js",
):
    ui = ui_path.read_text(encoding="utf-8")
    assert "['discountAmount','Discount Amount']" in ui, str(ui_path)
    assert "values[key]=el.value;" in ui, str(ui_path)
    assert "values[key==='discountValue'?'discountAmount':key]=el.value;" not in ui, str(ui_path)
    assert "(item.discountAmount??item.discountValue??'')" in ui, str(ui_path)
print("PASS: OCR discount amount maps explicitly to invoice discountAmount, not discountPct (both UI copies)")

# Exercise the actual ProcurementInvoices.js normalizer and matcher, not a copied Python
# implementation. Exact, OCR-near, ambiguous, duplicate and no-match cases
# must retain the explicit human-selection policy.
ui_source = (ROOT / "frontend" / "ProcurementInvoices" / "ProcurementInvoices.js").read_text(encoding="utf-8")
normalizer_start = ui_source.index("const normalizeMedicineName=")
normalizer_end = ui_source.index(";", normalizer_start) + 1
score_start = ui_source.index("const medicineMatchScore=", normalizer_end)
opening = ui_source.index("{", score_start)
depth = 0
score_end = None
for pos in range(opening, len(ui_source)):
    if ui_source[pos] == "{": depth += 1
    elif ui_source[pos] == "}":
        depth -= 1
        if depth == 0:
            score_end = pos + 2
            break
if score_end is None: raise SystemExit("Could not isolate Procurement medicine matcher")
matcher = ui_source[normalizer_start:normalizer_end] + ui_source[score_start:score_end]
js_test = matcher + """\nconst exact=medicineMatchScore("SITASURE-M50",{medicine_name:"SITASURE-M50",sku:"SIT-M50"});\nconst near=medicineMatchScore("SITASURE-MS0",{medicine_name:"SITASURE-M50",sku:"SIT-M50"});\nconst ambiguous=[{medicine_name:"PANTAPOINT-40 TAB",sku:"P40"},{medicine_name:"PANTAPOINT-DSR CAP",sku:"PDSR"}].map(m=>medicineMatchScore("PANTAPOINT",m));\nconst duplicates=[{medicine_name:"SITASURE-M50",sku:"A"},{medicine_name:"SITASURE-M50",sku:"B"}].map(m=>medicineMatchScore("SITASURE-M50",m));\nconst none=medicineMatchScore("ZZZ-UNKNOWN",{medicine_name:"SITASURE-M50",sku:"SIT-M50"});\nconsole.log(JSON.stringify({exact,near,ambiguous,duplicates,none}));\n"""
js_result = subprocess.run(["node", "-e", js_test], capture_output=True, text=True, timeout=30)
if js_result.returncode != 0: raise SystemExit("Procurement medicine matcher JS test failed: " + js_result.stderr)
match_results = json.loads(js_result.stdout.strip().splitlines()[-1])
assert match_results["exact"] == 100, match_results
assert match_results["near"] >= 85, match_results
assert len(set(match_results["ambiguous"])) == 1 and match_results["ambiguous"][0] > 0, match_results
assert match_results["duplicates"] == [100, 100], match_results
assert match_results["none"] == 0, match_results
assert "Suggestions only; no medicine is selected automatically" in ui_source and "tied.length>1" in ui_source, "UI must preserve human selection for ties"
assert "supplierGstinRawCandidate" in ui_source and "Raw GSTIN OCR:" in ui_source and "No correction was accepted." in ui_source and "GSTIN position + checksum validation" in ui_source, "UI must disclose raw GSTIN OCR and any checksum-validated correction"
assert "if(extracted.supplierGstin){" in ui_source and "f.elements.supplierGstin.value=extracted.supplierGstin" in ui_source, "UI may prefill only a structurally valid GSTIN candidate"
print("PASS: ProcurementInvoices.js medicine matching exact, OCR-near, ambiguous, duplicate and no-match cases (6 assertions)")
RUNNER = ROOT / "backend" / "ocr" / "paddle_invoice_ocr.py"
SPEC = importlib.util.spec_from_file_location("dlm_invoice_ocr", RUNNER)
OCR_MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(OCR_MODULE)

for raw, expected, valid in [("GSTINJ0AOAPXZI5OPIZH", "J0AOAPXZI5OPIZH", False), ("GSTIN10AQAPY7150P1ZH", "10AQAPY7150P1ZH", True)]:
    result = OCR_MODULE.extract_supplier_gstin_candidate([{"text": raw, "confidence": 0.8}])
    assert result["supplierGstinRawCandidate"] == expected and (result["supplierGstin"] == expected) is valid, result
    assert result["supplierGstinNeedsManualReview"] is True and result["supplierGstinConfidenceBasis"] == "PADDLEOCR_TEXT_BOX_SCORE_NOT_FIELD_CALIBRATED", result
print("PASS: GSTIN format validation preserves malformed raw OCR and only accepts structurally valid candidate (4 assertions)")

checksum_gstin = OCR_MODULE.extract_supplier_gstin_candidate([
    {"text": "GSTIN IOAOAPYTISOPIZH", "confidence": 0.8732, "x": 100, "y": 40, "page": 1}
])
assert checksum_gstin["supplierGstinRawCandidate"] == "IOAOAPYTISOPIZH", checksum_gstin
assert checksum_gstin["supplierGstin"] == "10AQAPY7150P1ZH", checksum_gstin
assert checksum_gstin["supplierGstinCorrectionApplied"] is True, checksum_gstin
assert checksum_gstin["supplierGstinCorrectionSource"] == "GSTIN_POSITION_AND_CHECKSUM_VALIDATION", checksum_gstin
assert checksum_gstin["supplierGstinNeedsManualReview"] is True, checksum_gstin
print("PASS: GSTIN unique OCR-confusion correction is constrained by GSTIN positions and checksum (5 assertions)")

# Regression: GSTIN label/value may be emitted as separate PaddleOCR boxes.
split_gstin = OCR_MODULE.extract_supplier_gstin_candidate([
    {"text": "GSTIN", "confidence": 0.99, "x": 100, "y": 40, "page": 0},
    {"text": "10AQAPY", "confidence": 0.96, "x": 180, "y": 41, "page": 0},
    {"text": "7150P1ZH", "confidence": 0.95, "x": 260, "y": 40, "page": 0},
])
assert split_gstin["supplierGstinRawCandidate"] == "10AQAPY7150P1ZH", split_gstin
assert split_gstin["supplierGstin"] == "10AQAPY7150P1ZH", split_gstin
assert split_gstin["supplierGstinConfidence"] == 0.95, split_gstin
wrong_row_gstin = OCR_MODULE.extract_supplier_gstin_candidate([
    {"text": "GSTIN", "confidence": 0.99, "x": 100, "y": 40, "page": 0},
    {"text": "10AQAPY7150P1ZH", "confidence": 0.95, "x": 180, "y": 65, "page": 0},
])
assert wrong_row_gstin["supplierGstinRawCandidate"] is None, wrong_row_gstin
conflicting_gstin = OCR_MODULE.extract_supplier_gstin_candidate([
    {"text": "GSTIN 10AQAPY7150P1ZH", "confidence": 0.95, "x": 100, "y": 40, "page": 0},
    {"text": "GSTIN 29ABCDE1234F1ZW", "confidence": 0.99, "x": 100, "y": 90, "page": 0},
])
assert conflicting_gstin["supplierGstinRawCandidate"] is None, conflicting_gstin
print("PASS: GSTIN split-box assembly, row isolation and conflicting-reading rejection (5 assertions)")


# The two original supplier photographs were independently OCR-read locally with
# Tesseract. Keep this explicitly diagnostic baseline separate from PaddleOCR
# acceptance; it locks the 20 visible product rows and two-page numbering.
photo_baseline = ROOT / "verification" / "pr472" / "fixtures" / "supplier-A001348-two-page-photo-tesseract-baseline.txt"
photo_text = photo_baseline.read_text(encoding="utf-8")
photo_expected = [
    "CYPOLACTIN SYP", "KOFCLEAR LS SYP", "P 40 DSR CAP", "CIPCAL HD12",
    "ALKEMVIT CEE TAB 20*15", "DR EXCEL D3 NANO SHOT", "GABAVILE 100 TAB",
    "PREDNIKEM-4MG", "SITASURE-M50", "ARTIFLEX SP FORT TAB",
    "ARTIFLEX-MR TAB", "ETORIS-90", "HEMOGLEN-XT TAB",
    "MULTIVOTOL TOTAL 200ML", "D3 GREAT 60K TAB", "LINEZO-ACTION TAB",
    "PANTAPOINT-40 TAB", "PANTAPOINT-DSR CAP", "GEMSOLIN-D3 MAX", "P40 MG",
]
photo_checks = {
    "two original photo pages represented": "[PAGE 1" in photo_text and "[PAGE 2" in photo_text,
    "invoice number retained": "Invoice number: A001348" in photo_text,
    "invoice date retained": "Invoice date: 13-11-2026" in photo_text,
}
for medicine in photo_expected:
    photo_checks["photo baseline medicine: " + medicine] = medicine in photo_text
for name, passed in photo_checks.items():
    print(("PASS: " if passed else "FAIL: ") + name)
if not all(photo_checks.values()):
    raise SystemExit("Two-page supplier photo baseline failed: " + ", ".join(k for k,v in photo_checks.items() if not v))
print("PASS: original two-page supplier photo Tesseract diagnostic baseline: 23 assertions (not PaddleOCR evidence).")

# Additional visual-review checks on the photographed invoice rows. These assert
# the diagnostic transcription only; they deliberately do not count as PaddleOCR
# recognition accuracy or supplier-field acceptance.
photo_row_checks = {
    "all 20 numbered medicine rows retained": sum(1 for line in photo_text.splitlines() if line.startswith(tuple(str(i) + " |" for i in range(1, 21)))) == 20,
    "page-one first quantity retained": "1 | Qty 12 | Pack 200ML | CYPOLACTIN SYP" in photo_text,
    "page-one last medicine retained": "15 | Qty 20 | Pack 10*1*1 | D3 GREAT 60K TAB" in photo_text,
    "page-two first medicine and rate retained": "16 | Qty 20 | Pack 10*1*1 | LINEZO-ACTION TAB" in photo_text and "MRP 374.99 | Rate 75.00" in photo_text,
    "blank batch and expiry remain blank rather than invented": "17 | Qty 20 | Pack 20*15T | PANTAPOINT-40 TAB | Batch blank | Exp blank" in photo_text,
    "truncated printed HSN remains explicitly marked": "HSN 300490 (printed truncated)" in photo_text and "HSN 3004 (printed truncated)" in photo_text,
    "tax summary values retained": "SGST 326.67 | CGST 326.67 | total GST 653.34" in photo_text,
}
for name, passed in photo_row_checks.items():
    print(("PASS: " if passed else "FAIL: ") + "photo diagnostic " + name)
if not all(photo_row_checks.values()):
    raise SystemExit("Photo diagnostic row checks failed: " + ", ".join(k for k,v in photo_row_checks.items() if not v))
print("PASS: visually reviewed two-page photo diagnostic baseline: " + str(len(photo_row_checks)) + " assertions (not PaddleOCR evidence).")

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
assert parsed[0]["sourcePage"] == 1, parsed[0]

# PaddleOCR often emits each invoice column as a separate text box. The row
# assembler must combine boxes sharing a visual baseline before parsing.
split_row = [
    # Deliberately reverse horizontal detection order and vary baselines slightly.
    {"text": "1.50 20.00 0 5 15.75", "confidence": 0.99, "x": 900.0, "y": 500.0, "page": 0},
    {"text": "10 2", "confidence": 0.99, "x": 700.0, "y": 502.0, "page": 0},
    {"text": "12/2028", "confidence": 0.99, "x": 600.0, "y": 499.0, "page": 0},
    {"text": "BATCH123", "confidence": 0.99, "x": 450.0, "y": 501.0, "page": 0},
    {"text": "Paracetamol 500mg", "confidence": 0.99, "x": 100.0, "y": 500.0, "page": 0},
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
assert row1["discountValue"] == 4.76, row1
assert row1["discountPct"] is None, row1
assert row1["sgstRate"] == 2.5 and row1["cgstRate"] == 2.5 and row1["gstRate"] == 5.0, row1
assert row1["amount"] == 336.0 and row1["needsReview"] is True, row1
assert row1["confidenceLevel"] in {"LOW","MEDIUM","HIGH"} and row1["confidenceBasis"] == "ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR", row1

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
assert row2["discountValue"] == 4.76 and row2["discountPct"] is None, row2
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

# Noisy real-photo diagnostic regression: a clean-looking HSN token must not
# be shifted into quantity when neighbouring OCR numeric columns are corrupt.
noisy_supplier_row = OCR_MODULE.parse_invoice_rows([{
    "text": '2o|10°1"1| LINEZO-ACTION TAB |AHZDFG007 | 7/28 | 30049099 374.99) 75.00| 4.76} 2.50} 2.50 1500.00}',
    "confidence": 0.80,
    "page": 1,
}])
assert noisy_supplier_row, "Noisy supplier medicine row should remain available for manual review"
noisy = noisy_supplier_row[0]
assert noisy["needsReview"] is True, noisy
assert noisy["quantity"] is None, noisy
assert noisy["purchaseRate"] is None, noisy
assert noisy["amount"] is None, noisy
assert noisy["confidenceLevel"] == "LOW", noisy
print("PASS: noisy supplier OCR does not shift HSN/tax tokens into quantity, rate or amount (4 assertions)")
print("PASS: actual supplier sample layout regression covers a row with blank batch and expiry (7 assertions)")
print("PASS: real supplier table-layout parser regression, page 1 and page 2 (22 assertions)")

# Fused quantity/pack tokens from the photographed supplier table must not be
# discarded as serial numbers; retain their quantity and pack components.
for raw, expected_name, expected_qty, expected_pack in [
    ("202010 P40DSRCAP PDC26047PK 12/27 30049039 164.05 18.25 4.76 2.50 2.50 365.00", "P40DSRCAP", 20.0, "20*10"),
    ("101010 GABAVILE 100 TAB DXL26004 2/28 30049099 131.41 25.00 4.76 2.50 2.50 250.00", "GABAVILE 100 TAB", 10.0, "10*10"),
    ("201011 D3 GREAT 60K TAB LXZAE004 6/28 30049099 396.55 49.00 4.76 2.50 2.50 980.00", "D3 GREAT 60K TAB", 20.0, "10*1*1"),
    ("12200ML CYPOLACTIN SYP KL26D1039 3/28 21069099 123.00 28.00 4.76 2.50 2.50 336.00", "CYPOLACTIN SYP", 12.0, "200ML"),
]:
    candidates = OCR_MODULE.parse_invoice_rows([{"text": raw, "confidence": 0.95}])
    assert len(candidates) == 1, candidates
    row = candidates[0]
    assert row["medicineName"] == expected_name and row["quantity"] == expected_qty and row["pack"] == expected_pack, row
print("PASS: fused photographed quantity/pack tokens are retained for P40 DSR, GABAVILE, D3 GREAT and CYPOLACTIN (12 assertions)")

# A 10 TAB pack must not be split into the false 1*0TAB representation, and
# a leading 30 quantity must not be parsed as quantity 3.
for raw, expected_name, expected_qty, expected_pack in [
    ("301010T GEMSOLIN-D3MAX 300490 428.00 53.00 4.76 2.50 2.50 1590.00", "GEMSOLIN-D3MAX", 30.0, "10*10T"),
    ("2010TAB P40MG PFT25005PK 6/27 3004 107.81 12.50 4.76 2.50 2.50 250.00", "P40MG", 20.0, "10TAB"),
]:
    candidates = OCR_MODULE.parse_invoice_rows([{"text": raw, "confidence": 0.95}])
    assert len(candidates) == 1, candidates
    row = candidates[0]
    assert row["medicineName"] == expected_name and row["quantity"] == expected_qty and row["pack"] == expected_pack, row
print("PASS: GEMSOLIN 30-unit quantity and P40 10 TAB pack parsing (6 assertions)")

# F-210: supplier drug-licence identifiers are extracted only when labelled.
licences = OCR_MODULE.parse_supplier_drug_licences(
    "Drug Licence No: KA-BNG-12345  Wholesale Licence No: KA-WH-67890  GSTIN: 29ABCDE1234F1ZW"
)
assert licences == ["KA-BNG-12345", "KA-WH-67890"], licences
assert OCR_MODULE.parse_supplier_drug_licences("GSTIN: 29ABCDE1234F1ZW Phone: 9876543210") is None
print("PASS: F-210 explicit supplier drug-licence extraction and fail-closed unlabeled handling (2 assertions)")
photo_licences = OCR_MODULE.parse_supplier_drug_licences(
    "\n".join(("GSTD.L.No.235/235", "DLNO.BR-PAT-182817/182818"))
)
assert set(photo_licences or []) == {"BR-PAT-182817/182818", "235/235"}, photo_licences
print("PASS: F-210 both explicitly labelled drug-licence values from the photographed supplier document (1 assertion)")

# F-219: scheme extraction is conservative and requires explicit labels.
scheme = OCR_MODULE.parse_scheme_metadata(
    "Scheme Code: DIST-FREE-10; Scheme Type: Buy X Get Y"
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
assert OCR_MODULE.normalize_invoice_date("31/12/2026") == "2026-12-31"
assert OCR_MODULE.normalize_invoice_date("2026-12-31") == "2026-12-31"
assert OCR_MODULE.normalize_invoice_date("31/02/2026") is None

# F-207 financial safety: only explicit payable/final-total labels may populate
# supplierDeclaredGrandTotal. Generic totals and conflicting final labels fail closed.
total_checks = {
    "explicit grand total": OCR_MODULE.extract_declared_grand_total("Grand Total: 1,500.00") == "1,500.00",
    "explicit net amount payable": OCR_MODULE.extract_declared_grand_total("Net Amount Payable: 240.00") == "240.00",
    "explicit net amount compatibility": OCR_MODULE.extract_declared_grand_total("Net Amount: 24.00") == "24.00",
    "generic total amount rejected": OCR_MODULE.extract_declared_grand_total("Total Amount: 13719.30") is None,
    "invoice value rejected without payable label": OCR_MODULE.extract_declared_grand_total("Invoice Value: 13720.00") is None,
    "conflicting final totals rejected": OCR_MODULE.extract_declared_grand_total("Grand Total: 100.00\\nNet Amount: 99.00") is None,
    "same repeated final total accepted": OCR_MODULE.extract_declared_grand_total("Grand Total: 100.00\\nGrand Total: 100.00") == "100.00",
    "grand-total label without following payable amount rejected": OCR_MODULE.extract_declared_grand_total("653.03 326.67 326.67 653.34 GRAND TOTAL") is None,
}
for name, passed in total_checks.items():
    print(("PASS: " if passed else "FAIL: ") + "declared-total safety " + name)
if not all(total_checks.values()):
    raise SystemExit("Declared invoice total safety failed: " + ", ".join(k for k,v in total_checks.items() if not v))
print("PASS: declared invoice total extraction fails closed on ambiguous labels/conflicts (" + str(len(total_checks)) + " assertions)")

generic_hsn = OCR_MODULE.parse_invoice_rows([{"text": "CYPOLACTIN SYP KL26D1039 3/28 21069099 123.00 28.00 4.76 2.50 2.50 336.00", "confidence": 0.9}])
assert len(generic_hsn) == 1 and generic_hsn[0]["hsnCode"] == "21069099", generic_hsn
assert generic_hsn[0]["purchaseRate"] == 28.0 and generic_hsn[0]["discountPct"] is None and generic_hsn[0]["discountValue"] == 4.76 and generic_hsn[0]["gstRate"] == 5.0, generic_hsn
# Additional supplier-layout regressions: alternate column order, explicit free quantity,
# and punctuation/noise around Indian GST values. Values remain candidates for
# manual review; the parser must not infer percentage discounts from amounts.
supplier_layouts = [
    ("1 10 10X10 TAB AMOXICILLIN 500MG BX9021 11/2028 30041010 85.00 42.50 0 6.00 510.00",
     "AMOXICILLIN 500MG", 10.0, 42.5, 6.0, 510.0),
    ("2 5 100ML COUGH SYRUP LOT77A 09/2027 30049099 120.00 70.00 2.00 5.00 350.00",
     "COUGH SYRUP", 5.0, 70.0, 5.0, 350.0),
    ("3 24 10*10 TABLET XYZ-PLUS TAB BATCH998 01/2029 30049099 55.00 31.25 0.00 12.00 750.00",
     "XYZ-PLUS TAB", 24.0, 31.25, 12.0, 750.0),
]
for raw, expected_name, qty, rate, gst, amount in supplier_layouts:
    candidates = OCR_MODULE.parse_invoice_rows([{"text": raw, "confidence": 0.92}])
    assert candidates, raw
    row = candidates[0]
    assert expected_name in row["medicineName"], row
    assert row["quantity"] == qty and row["purchaseRate"] == rate, row
    assert row["gstRate"] == gst and row["amount"] == amount, row
    assert row["needsReview"] is True and row["confidenceBasis"] == "ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR", row
print("PASS: three additional supplier table variants preserve medicine, quantity, rate, GST and amount (15 assertions)")

print("PASS: F-216/F-217/F-219/F-220 alternate layout extracts rate, discount, GST and HSN (4 assertions)")
igst_row = OCR_MODULE.parse_invoice_rows([{"text": "1 12 200ML CYPOLACTIN SYP KL26D1039 3/28 21069099 123.00 28.00 4.76 5.00 336.00", "confidence": 0.9}])
assert len(igst_row) == 1 and igst_row[0]["igstRate"] == 5.0 and igst_row[0]["gstRate"] == 5.0, igst_row
assert igst_row[0]["sgstRate"] == 0.0 and igst_row[0]["cgstRate"] == 0.0, igst_row
assert OCR_MODULE.detect_inter_state_invoice("Tax details: IGST 5%") is True and OCR_MODULE.detect_inter_state_invoice("CGST 2.5% SGST 2.5%") is False
assert OCR_MODULE.detect_inter_state_invoice("IGST: 326.67") is True
assert OCR_MODULE.detect_inter_state_invoice("IGST") is False
assert OCR_MODULE.detect_inter_state_invoice("Notes: IGST mentioned in supplier terms") is False
assert OCR_MODULE.detect_inter_state_invoice("CGST 2.5% SGST 2.5% IGSTIN reference") is False
print("PASS: F-219 IGST-only supplier invoice rows and invoice tax mode are extracted (3 assertions)")
raw_candidates = OCR_MODULE.parse_invoice_rows([{"text": "Paracetamol 500mg BATCH123 12/2028 10 2 1.50 20.00 0 5 15.75", "confidence": 0.9}])
header_scheme = OCR_MODULE.parse_scheme_metadata("Scheme Code: DIST-FREE-10; Scheme Type: Buy X Get Y")
propagated = OCR_MODULE.apply_document_scheme_metadata(raw_candidates, header_scheme)
assert propagated[0]["schemeCode"] == "DIST-FREE-10" and propagated[0]["schemeType"] == "BUY_X_GET_Y", propagated
print("PASS: F-218 document-level scheme metadata reaches each review candidate (2 assertions)")
print("PASS: F-218 explicit scheme code/type extraction and fail-closed unknown handling (5 assertions)")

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
    "GSTIN: 29ABCDE1234F1ZW",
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
        "F-207 invoice date is normalized to ISO": extracted.get("invoiceDate") == "2026-12-31",
        "GSTIN": extracted.get("supplierGstin") == "29ABCDE1234F1ZW",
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
        checks["row-level confidence is explicitly identified"] = candidate.get("confidenceLevel") in {"LOW","MEDIUM","HIGH"} and candidate.get("confidenceBasis") == "ROW_MINIMUM_OCR_SCORE_WITH_CONSERVATIVE_FACTOR"
        checks["every candidate still requires human review"] = candidate.get("needsReview") is True
    failed = [name for name, passed in checks.items() if not passed]
    for name, passed in checks.items():
        print(("PASS: " if passed else "FAIL: ") + "real PaddleOCR " + name)
    if failed:
        print("OCR text lines:", json.dumps(extracted.get("textLines", []), ensure_ascii=False))
        print("OCR candidates:", json.dumps(candidates, ensure_ascii=False))
        raise SystemExit("Real OCR acceptance failed: " + ", ".join(failed))
    print("PASS: F-212 real PaddleOCR generated-invoice acceptance passed: " + str(len(checks)) + " assertions.")

# Multi-page invoice acceptance: two pages are one PDF/one invoice. The first
# page carries the header and first medicine; the second carries more medicine
# lines and the final total. One runner invocation must return one JSON invoice.
with tempfile.TemporaryDirectory(prefix="dlm-ocr-multipage-") as tmp:
    page1 = Image.new("RGB", (2400, 1350), "white")
    page2 = Image.new("RGB", (2400, 1350), "white")
    d1, d2 = ImageDraw.Draw(page1), ImageDraw.Draw(page2)
    page1_lines = [
        "SAMPLE MEDICAL DISTRIBUTORS", "TAX INVOICE",
        "Invoice No: MULTI-2026-007", "Invoice Date: 31/12/2026",
        "GSTIN: 29ABCDE1234F1ZW",
        "Medicine Batch Expiry Qty Free Rate MRP Disc GST Amount",
        "Paracetamol 500mg BATCH123 12/2028 10 2 1.50 20.00 0 5 15.75",
    ]
    page2_lines = [
        "Invoice No: MULTI-2026-007 - Page 2",
        "Medicine Batch Expiry Qty Free Rate MRP Disc GST Amount",
        "Amoxicillin 250mg BATCH456 11/2028 5 0 4.00 30.00 0 5 21.00",
        "Grand Total: 36.75",
    ]
    for target, content in ((d1, page1_lines), (d2, page2_lines)):
        yy = 100
        for line in content:
            target.text((100, yy), line, fill="black", font=font)
            yy += 145
    pdf = Path(tmp) / "two-page-single-invoice.pdf"
    page1.save(pdf, "PDF", resolution=300, save_all=True, append_images=[page2])
    result = subprocess.run(
        [sys.executable, str(RUNNER), str(pdf)],
        capture_output=True, text=True, timeout=300, env=os.environ.copy(),
    )
    combined = (result.stdout or "") + "\n" + (result.stderr or "")
    if result.returncode != 0:
        raise SystemExit("Two-page PaddleOCR run failed:\n" + combined[-5000:])
    start, end = result.stdout.find("{"), result.stdout.rfind("}")
    if start < 0 or end <= start:
        raise SystemExit("Two-page PaddleOCR did not emit one JSON object:\n" + combined[-5000:])
    payload = json.loads(result.stdout[start:end + 1])
    extracted = payload.get("extracted") or {}
    text_lines = extracted.get("textLines") or []
    page_ids = {line.get("page") for line in text_lines}
    multi_checks = {
        "single invoice number across both pages": extracted.get("supplierInvoiceNumber") == "MULTI-2026-007",
        "both PDF pages were OCR processed": page_ids == {0, 1},
        "page-one medicine retained with source-page provenance": any("paracetamol" in (x.get("medicineName") or "").lower() and x.get("sourcePage") == 1 for x in extracted.get("lines", [])),
        "page-two medicine retained with source-page provenance": any("amoxicillin" in (x.get("medicineName") or "").lower() and x.get("sourcePage") == 2 for x in extracted.get("lines", [])),
        "one invoice payload returned": isinstance(payload.get("extracted"), dict) and len(payload) == 1,
        "human review remains mandatory": extracted.get("reviewRequired") is True,
    }
    for name, passed in multi_checks.items():
        print(("PASS: " if passed else "FAIL: ") + "multi-page invoice " + name)
    if not all(multi_checks.values()):
        print("Multi-page OCR lines:", json.dumps(text_lines, ensure_ascii=False))
        print("Multi-page OCR candidates:", json.dumps(extracted.get("lines", []), ensure_ascii=False))
        raise SystemExit("Two-page single-invoice acceptance failed: " + ", ".join(k for k,v in multi_checks.items() if not v))
    print("PASS: two physical pages were processed as one invoice (" + str(len(multi_checks)) + " assertions)")

# Alternate supplier layout acceptance: a separate single-page invoice with a
# different header and tabular layout must remain a separate invoice payload.
with tempfile.TemporaryDirectory(prefix="dlm-ocr-alternate-layout-") as tmp:
    alternate = Image.new("RGB", (2400, 1350), "white")
    draw_alt = ImageDraw.Draw(alternate)
    alternate_lines = [
        "CITY HEALTHCARE WHOLESALE", "INVOICE",
        "Bill No: CITY-INV-88", "Date: 30/12/2026",
        "GSTIN: 27PQRSX6789L1Z2",
        "Item Description Batch Expiry Qty Rate Amount",
        "Cetirizine 10mg CTZ881 10/2028 12 2.00 24.00",
        "Net Amount: 24.00",
    ]
    yy = 100
    for line in alternate_lines:
        draw_alt.text((100, yy), line, fill="black", font=font)
        yy += 145
    image_path = Path(tmp) / "alternate-supplier-invoice.png"
    alternate.save(image_path, format="PNG", dpi=(300, 300))
    result = subprocess.run(
        [sys.executable, str(RUNNER), str(image_path)],
        capture_output=True, text=True, timeout=300, env=os.environ.copy(),
    )
    combined = (result.stdout or "") + "\n" + (result.stderr or "")
    if result.returncode != 0:
        raise SystemExit("Alternate supplier PaddleOCR run failed:\n" + combined[-5000:])
    start, end = result.stdout.find("{"), result.stdout.rfind("}")
    if start < 0 or end <= start:
        raise SystemExit("Alternate supplier OCR did not emit JSON:\n" + combined[-5000:])
    alternate_payload = json.loads(result.stdout[start:end + 1])
    alternate_extracted = alternate_payload.get("extracted") or {}
    alternate_checks = {
        "different supplier invoice number": alternate_extracted.get("supplierInvoiceNumber") == "CITY-INV-88",
        "F-207 alternate invoice date normalized to ISO": alternate_extracted.get("invoiceDate") == "2026-12-30",
        "review flag retained": alternate_extracted.get("reviewRequired") is True,
    }
    for name, passed in alternate_checks.items():
        print(("PASS: " if passed else "FAIL: ") + "alternate-layout invoice " + name)
    if not all(alternate_checks.values()):
        print("Alternate-layout OCR lines:", json.dumps(alternate_extracted.get("textLines", []), ensure_ascii=False))
        raise SystemExit("Alternate supplier layout acceptance failed: " + ", ".join(k for k,v in alternate_checks.items() if not v))
    print("PASS: separate supplier invoice layout acceptance (" + str(len(alternate_checks)) + " assertions)")

# Actual photographed supplier invoice A001348: these are the two original
# repository images, not generated fixtures or a Tesseract transcription.
# Keep page order explicit and validate PaddleOCR output against visible rows.
with tempfile.TemporaryDirectory(prefix="dlm-a001348-photo-") as tmp:
    photo_dir = ROOT / "verification" / "pr472" / "fixtures"
    photo_paths = [
        photo_dir / "IMG-20261205-WA0028.jpg",  # visibly Page No. 1
        photo_dir / "IMG-20261205-WA0029.jpg",  # visibly Page No. 2
    ]
    missing = [str(p) for p in photo_paths if not p.is_file()]
    if missing:
        raise SystemExit("Original A001348 photo fixtures missing: " + ", ".join(missing))
    from PIL import Image
    photo_pdf = Path(tmp) / "supplier-A001348-original-two-page.pdf"
    with Image.open(photo_paths[0]) as first_page:
        first = first_page.convert("RGB")
        with Image.open(photo_paths[1]) as second_page:
            second = second_page.convert("RGB")
            first.save(photo_pdf, "PDF", resolution=150, save_all=True, append_images=[second])
    env = os.environ.copy()
    env.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
    result = subprocess.run(
        [sys.executable, str(RUNNER), str(photo_pdf)],
        capture_output=True, text=True, timeout=600, env=env,
    )
    for diagnostic_line in result.stderr.splitlines():
        if "BATCHCROP" in diagnostic_line:
            print(diagnostic_line)
    combined = (result.stdout or "") + "\\n" + (result.stderr or "")
    if result.returncode != 0:
        raise SystemExit("Original A001348 photographed-invoice PaddleOCR failed (exit " + str(result.returncode) + "):\\n" + combined[-8000:])
    start, end = result.stdout.find("{"), result.stdout.rfind("}")
    if start < 0 or end <= start:
        raise SystemExit("Original A001348 photo PaddleOCR emitted no JSON:\\n" + combined[-8000:])
    photo_payload = json.loads(result.stdout[start:end + 1])
    photo_extracted = photo_payload.get("extracted") or {}
    photo_lines = photo_extracted.get("lines") or []
    photo_text_lines = photo_extracted.get("textLines") or []
    # Emit a compact, machine-readable field audit for every real photographed row.
    # This is diagnostic evidence, not an assertion of correctness; the next
    # acceptance step compares populated fields with the visually reviewed source.
    print("A001348 photographed-row field audit:", json.dumps([
        {key: row.get(key) for key in ("sourcePage","medicineName","rawText","pack","quantity","freeQuantity","batchNumber","expiryDate","hsnCode","mrp","purchaseRate","discountValue","discountPct","sgstRate","cgstRate","igstRate","gstRate","amount","confidenceLevel","needsReview")}
        for row in photo_lines
    ], ensure_ascii=False, sort_keys=True))
    print("A001348 photographed OCR raw text lines:", json.dumps(photo_text_lines, ensure_ascii=False, sort_keys=True))
    expected_products = [
        "CYPOLACTIN", "KOFCLEAR", "P 40 DSR", "CIPCAL", "ALKEMVIT",
        "DR EXCEL", "GABAVILE", "PREDNIKEM", "SITASURE", "ARTIFLEX SP",
        "ARTIFLEX-MR", "ETORIS", "HEMOGLEN", "MULTIVOTOL", "D3 GREAT",
        "LINEZO-ACTION", "PANTAPOINT-40", "PANTAPOINT-DSR", "GEMSOLIN-D3", "P40 MG",
    ]
    normalized_names = ["".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) for x in photo_lines]

    # F-214: compare all 20 actual photographed OCR candidates with the
    # canonical 20-product A001348 catalogue rows from the PR386 migration.
    # Use the real ProcurementInvoices.js matcher; suggestions remain non-selecting.
    catalogue_sql = (ROOT / "backend" / "src" / "main" / "resources" / "db" / "migrations" / "PR386_INVOICE_MEDICINE_MASTER_CATALOGUE.sql").read_text(encoding="utf-8")
    catalogue_block = catalogue_sql.split(") AS (VALUES", 1)[1].split("\n)\nINSERT INTO pharmacy_medicines", 1)[0]
    catalogue_names = [m.group(1) for line in catalogue_block.splitlines() if (m := re.match(r"\s*\('([^']+)'", line))]
    if len(catalogue_names) != 20:
        raise SystemExit("F-214 expected 20 canonical A001348 catalogue products, found " + str(len(catalogue_names)))
    candidate_names = [str(row.get("medicineName") or "") for row in photo_lines]
    all_photo_matches_js = (
        matcher
        + "\nconst candidates=" + json.dumps(candidate_names)
        + ";\nconst catalogue=" + json.dumps(catalogue_names)
        + ";\nconst result=candidates.map(name=>{const scores=catalogue.map(medicine_name=>({medicine_name,score:medicineMatchScore(name,{medicine_name,sku:''})}));const max=Math.max(...scores.map(x=>x.score));const best=scores.filter(x=>x.score===max);return {name,max,ties:best.length,match:best[0]?.medicine_name};});"
        + "\nconsole.log(JSON.stringify(result));"
    )
    all_photo_matches = subprocess.run(["node", "-e", all_photo_matches_js], capture_output=True, text=True, timeout=30)
    if all_photo_matches.returncode != 0:
        raise SystemExit("F-214 all-photo catalogue matcher failed: " + all_photo_matches.stderr)
    photo_match_results = json.loads(all_photo_matches.stdout.strip().splitlines()[-1])
    if len(photo_match_results) != 20 or any(x["max"] < 85 or x["ties"] != 1 for x in photo_match_results):
        raise SystemExit("F-214 actual-photo catalogue matching failed: " + json.dumps(photo_match_results, ensure_ascii=False))
    print("PASS: F-214 all 20 photographed OCR medicine candidates have one unambiguous >=85% suggestion in the canonical A001348 medicine catalogue (20 assertions; operator selection remains mandatory)")

    photo_checks = {
        "supplier GSTIN matches the photographed source after unique position-and-checksum correction": photo_extracted.get("supplierGstin") == "10AQAPY7150P1ZH" and photo_extracted.get("supplierGstinRawCandidate") == "IOAOAPYTISOPIZH" and photo_extracted.get("supplierGstinCorrectionApplied") is True and photo_extracted.get("supplierGstinCorrectionSource") == "GSTIN_POSITION_AND_CHECKSUM_VALIDATION" and photo_extracted.get("supplierGstinNeedsManualReview") is True,
        "supplier GSTIN confidence is the dedicated crop text-box score and explicitly not field-calibrated": photo_extracted.get("supplierGstinConfidence") == 0.8855 and photo_extracted.get("supplierGstinConfidenceBasis") == "PADDLEOCR_TEXT_BOX_SCORE_NOT_FIELD_CALIBRATED",
        "both photographed supplier drug-licence values are extracted without truncation": set(photo_extracted.get("supplierDrugLicences") or []) == {"BR-PAT-182817/182818", "235/235"},
        "all 20 photographed MRP, purchase-rate and line-amount values match the visual baseline": len(photo_lines) == 20 and all(
            (row.get("mrp"), row.get("purchaseRate"), row.get("amount")) == expected
            for row, expected in zip(photo_lines, [
                (123.00,28.00,336.00),(129.35,29.50,177.00),(164.05,18.25,365.00),
                (148.00,29.34,586.80),(115.00,28.50,883.50),(271.40,75.00,1500.00),
                (131.41,25.00,250.00),(57.75,18.14,907.00),(1218.50,51.00,1020.00),
                (145.00,18.00,360.00),(117.19,20.00,800.00),(216.00,24.00,480.00),
                (206.00,28.00,560.00),(222.00,34.50,414.00),(396.55,49.00,980.00),
                (374.99,75.00,1500.00),(163.08,22.00,440.00),(252.13,32.00,320.00),
                (428.00,53.00,1590.00),(107.81,12.50,250.00)
            ])
        ),
        "all 20 photographed quantity, pack, HSN and expiry fields match the visual baseline": all(
            (row.get("quantity"), str(row.get("pack") or "").replace(" ", ""), row.get("hsnCode"), row.get("expiryDate")) == expected
            for row, expected in zip(photo_lines, [
                (12.0,"200ML","21069099","2028-03-31"), (6.0,"100ML","30042019","2027-12-31"),
                (20.0,"20*10","30049039","2027-12-31"), (20.0,"10*15T","30049021","2028-04-30"),
                (31.0,"20*15T","30049099","2028-06-30"), (20.0,"4*5ML","30049099","2027-09-30"),
                (10.0,"10*10","30049099","2028-02-29"), (50.0,"10*10T","30049099",None),
                (20.0,"10*15T","30049099","2028-07-31"), (20.0,"20*10T","30049069","2027-12-31"),
                (40.0,"20*10T","30049069","2028-03-31"), (20.0,"10*10T","300490","2027-02-28"),
                (20.0,"10*10T","30049099","2028-04-30"), (12.0,"70*200","30049069","2027-12-31"),
                (20.0,"10*1*1","30049099","2028-06-30"), (20.0,"10*1*1","30049099","2028-07-31"),
                (20.0,"20*15T","30049099",None), (10.0,"10*15C","30049099","2028-09-30"),
                (30.0,"10*10T","300490",None), (20.0,"10TAB","3004","2027-06-30"),
            ])
        ) and len(photo_lines) == 20,
        "all 20 photographed GST columns map to SGST 2.5, CGST 2.5 and total 5 percent": all(x.get("sgstRate") == 2.5 and x.get("cgstRate") == 2.5 and x.get("igstRate") == 0.0 and x.get("gstRate") == 5.0 for x in photo_lines),
        "all 20 photographed batch values match after enhanced row-crop OCR; original ambiguous candidate is retained for review": all(
            row.get("batchNumber") == expected for row, expected in zip(photo_lines, [
                "KL26D1039","KCLS26001S","PDC26047PK","AMQ02BPB","V261152003","AAB13AGB","DXL26004",None,
                "26S3GTB278","TGP-260263","TGP-261002","EFT-032505","GF015009","KLN26G1147","LXZAE004",
                "AHZDFG007",None,"FHYBY005",None,"PFT25005PK"
            ])
        ) and photo_lines[17].get("batchNumberRawCandidate") == "FHYBYOOS"
          and photo_lines[17].get("batchNumberCorrectionSource") == "UPSCALED_CONTRAST_NORMALIZED_ROW_CROP"
          and photo_lines[17].get("batchNumberEnhancedCropConfidence", 0) >= 0.85
          and photo_lines[17].get("needsReview") is True,
        "page-two five MRP and purchase-rate values match the photographed baseline": [(x.get("mrp"),x.get("purchaseRate")) for x in photo_lines[15:20]] == [(374.99,75.0),(163.08,22.0),(252.13,32.0),(428.0,53.0),(107.81,12.5)],
        "no manufacturer or distributor scheme is inferred from discount or zero scheme summary": all(x.get("schemeCode") is None and x.get("schemeType") is None for x in photo_lines) and photo_extracted.get("schemeCode") is None and photo_extracted.get("schemeType") is None,
        "P40 DSR photographed quantity and pack": any("P40DSRCAP" in "".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) and x.get("quantity") == 20.0 and x.get("pack") == "20*10" for x in photo_lines),
        "GABAVILE photographed quantity and pack": any("GABAVILE100TAB" in "".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) and x.get("quantity") == 10.0 and x.get("pack") == "10*10" for x in photo_lines),
        "D3 GREAT photographed quantity and pack": any("D3GREAT60KTAB" in "".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) and x.get("quantity") == 20.0 and x.get("pack") == "10*1*1" for x in photo_lines),
        "CYPOLACTIN photographed 200ML pack": any("CYPOLACTINSYP" in "".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) and x.get("pack") == "200ML" for x in photo_lines),
        "GEMSOLIN photographed quantity and pack": any("GEMSOLIND3MAX" in "".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) and x.get("quantity") == 30.0 and x.get("pack") == "10*10T" for x in photo_lines),
        "P40 MG photographed 10 TAB pack": any("P40MG" in "".join(ch for ch in str(x.get("medicineName") or "").upper() if ch.isalnum()) and x.get("quantity") == 20.0 and x.get("pack") == "10TAB" for x in photo_lines),
        "printed discount reconciles as 4.76 percent, not a 4.76 currency amount": all(x.get("discountPct") == 4.76 and x.get("discountValue") is None and x.get("discountBasis") == "PERCENT_CONFIRMED_BY_INVOICE_TOTALS" for x in photo_lines),
        "invoice number A001348": photo_extracted.get("supplierInvoiceNumber") == "A001348",
        "invoice date normalized": photo_extracted.get("invoiceDate") == "2026-11-13",
        "both original photographed pages processed": {x.get("page") for x in photo_text_lines} == {0, 1},
        "20 medicine candidates extracted": len(photo_lines) == 20,
        "page-one candidates carry page 1 provenance": sum(1 for x in photo_lines if x.get("sourcePage") == 1) == 15,
        "page-two candidates carry page 2 provenance": sum(1 for x in photo_lines if x.get("sourcePage") == 2) == 5,
        "all 20 photographed medicine names recognized": all(any("".join(ch for ch in expected.upper() if ch.isalnum()) in actual for actual in normalized_names) for expected in expected_products),
        "all candidates require human review": all(x.get("needsReview") is True for x in photo_lines),
        "printed page-two grand total is visibly 13720.00 and OCR extracts the same value": photo_extracted.get("grandTotal") in {"13720.00", "13720.0"},
        "invoice remains review-required": photo_extracted.get("reviewRequired") is True,
    }
    for name, passed in photo_checks.items():
        print(("PASS: " if passed else "FAIL: ") + "A001348 original-photo PaddleOCR " + name)
    if not all(photo_checks.values()):
        print("A001348 OCR header:", json.dumps({k:v for k,v in photo_extracted.items() if k not in {"textLines","lines"}}, ensure_ascii=False))
        print("A001348 OCR candidates:", json.dumps(photo_lines, ensure_ascii=False))
        print("A001348 OCR text:", json.dumps(photo_text_lines, ensure_ascii=False))
        raise SystemExit("Original photographed A001348 acceptance failed: " + ", ".join(k for k,v in photo_checks.items() if not v))
    print("PASS: A001348 original photographed two-page PaddleOCR acceptance (" + str(len(photo_checks)) + " assertions).")


# Diagnostic only: attempt a higher-resolution, contrast-normalized second OCR
# pass on the two ambiguous source regions. Never replace the primary candidate
# unless a later acceptance explicitly proves a stable, unambiguous result.
from PIL import ImageOps, ImageEnhance, ImageFilter
def run_enhanced_crop(source_path, box, output_path, scale):
    with Image.open(source_path) as source:
        crop = source.crop(box).convert("L")
        crop = ImageOps.autocontrast(crop, cutoff=1)
        crop = crop.resize((crop.width * scale, crop.height * scale), Image.Resampling.LANCZOS)
        crop = crop.filter(ImageFilter.UnsharpMask(radius=2, percent=160, threshold=3))
        crop = ImageEnhance.Contrast(crop).enhance(1.25)
        crop.save(output_path, format="PNG")
    result = subprocess.run([sys.executable, str(RUNNER), str(output_path)], capture_output=True, text=True, timeout=300, env=os.environ.copy())
    if result.returncode != 0:
        print("DIAGNOSTIC: enhanced crop OCR failed:", (result.stderr or result.stdout)[-1200:])
        return {}
    start, end = result.stdout.find("{"), result.stdout.rfind("}")
    if start < 0 or end <= start:
        print("DIAGNOSTIC: enhanced crop OCR emitted no JSON")
        return {}
    return json.loads(result.stdout[start:end + 1]).get("extracted") or {}

with tempfile.TemporaryDirectory(prefix="dlm-a001348-enhanced-crops-") as tmp:
    photo = photo_dir = ROOT / "verification" / "pr472" / "fixtures" / "IMG-20261205-WA0028.jpg"

    # F-209-only experiment: the printed GSTIN is a short, low-height line.
    # Compare tight/expanded crops and independent grayscale/threshold
    # preprocessors. These are diagnostic candidates only: no variant can
    # populate supplierGstin unless the existing strict format check passes.
    def run_gstin_variant(name, box, scale, mode, angle=0):
        with Image.open(photo) as source:
            crop = source.crop(box).convert("L")
            crop = ImageOps.autocontrast(crop, cutoff=0)
            if angle:
                crop = crop.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True, fillcolor=255)
            if mode == "sharpen":
                crop = crop.filter(ImageFilter.UnsharpMask(radius=1.5, percent=220, threshold=2))
            elif mode == "threshold140":
                crop = crop.point(lambda value: 255 if value >= 140 else 0)
            elif mode == "threshold175":
                crop = crop.point(lambda value: 255 if value >= 175 else 0)
            elif mode == "threshold210":
                crop = crop.point(lambda value: 255 if value >= 210 else 0)
            crop = crop.resize((crop.width * scale, crop.height * scale), Image.Resampling.LANCZOS)
            image_path = Path(tmp) / (name + ".png")
            crop.save(image_path, format="PNG")
        result = subprocess.run(
            [sys.executable, str(RUNNER), str(image_path)],
            capture_output=True, text=True, timeout=300, env=os.environ.copy()
        )
        if result.returncode != 0:
            return {"variant": name, "error": (result.stderr or result.stdout)[-1000:]}
        start, end = result.stdout.find("{"), result.stdout.rfind("}")
        if start < 0 or end <= start:
            return {"variant": name, "error": "OCR emitted no JSON"}
        extracted = json.loads(result.stdout[start:end + 1]).get("extracted") or {}
        tesseract_results = []
        for psm in ((7, 8, 13) if name.startswith("value-") else ()):
            tess = subprocess.run(
                ["tesseract", str(image_path), "stdout", "--oem", "1", "--psm", str(psm)],
                capture_output=True, text=True, timeout=60
            )
            tesseract_results.append({
                "psm": psm,
                "returncode": tess.returncode,
                "text": (tess.stdout or "").strip(),
                "error": (tess.stderr or "")[-300:]
            })
        if name.startswith("value-"):
            tess_whitelist = subprocess.run(
                ["tesseract", str(image_path), "stdout", "--oem", "1", "--psm", "7",
                 "-c", "tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"],
                capture_output=True, text=True, timeout=60
            )
            tesseract_results.append({
                "psm": "7-alphanumeric-whitelist",
                "returncode": tess_whitelist.returncode,
                "text": (tess_whitelist.stdout or "").strip(),
                "error": (tess_whitelist.stderr or "")[-300:]
            })
        return {
            "variant": name,
            "candidate": extracted.get("supplierGstinRawCandidate"),
            "accepted": extracted.get("supplierGstin"),
            "confidence": extracted.get("supplierGstinConfidence"),
            "textLines": extracted.get("textLines"),
            "tesseract": tesseract_results
        }

    variants = [
        ("tight-gray-8x", (390, 286, 565, 305), 8, "gray"),
        ("tight-sharp-8x", (390, 286, 565, 305), 8, "sharpen"),
        ("tight-threshold140-8x", (390, 286, 565, 305), 8, "threshold140"),
        ("tight-threshold175-8x", (390, 286, 565, 305), 8, "threshold175"),
        ("tight-threshold210-8x", (390, 286, 565, 305), 8, "threshold210"),
        ("expanded-sharp-6x", (380, 280, 590, 312), 6, "sharpen"),
        ("value-gray-10x", (430, 287, 565, 304), 10, "gray"),
        ("value-sharp-10x", (430, 287, 565, 304), 10, "sharpen"),
        ("value-sharp-minus1-10x", (430, 287, 565, 304), 10, "sharpen", -1),
        ("value-sharp-plus1-10x", (430, 287, 565, 304), 10, "sharpen", 1),
        ("value-gray-minus2-10x", (430, 287, 565, 304), 10, "gray", -2),
        ("value-gray-plus2-10x", (430, 287, 565, 304), 10, "gray", 2),
    ]
    variant_results = [
        run_gstin_variant(*variant)
        for variant in variants
    ]
    print("DIAGNOSTIC: F-209 GSTIN crop comparison:", json.dumps(variant_results, ensure_ascii=False))

    # One alternate recognition-model check: keep the same pixels and strict
    # GSTIN parser, but request PaddleOCR's PP-OCRv4 English model explicitly.
    # This remains diagnostic and cannot bypass format validation.
    try:
        import numpy as np
        from paddleocr import PaddleOCR
        v4_engine = PaddleOCR(use_angle_cls=False, lang="en", ocr_version="PP-OCRv4", show_log=False)
        v4_results = []
        for name, box in (
            ("v4-full-header", (380, 280, 590, 312)),
            ("v4-value-only", (430, 287, 565, 304)),
        ):
            with Image.open(photo) as source:
                crop = source.crop(box).convert("RGB")
                crop = ImageOps.autocontrast(crop.convert("L"), cutoff=0)
                crop = crop.resize((crop.width * 10, crop.height * 10), Image.Resampling.LANCZOS)
                output = v4_engine.ocr(np.asarray(crop.convert("RGB")), cls=False)
            recognized = []
            for page in output or []:
                for item in page or []:
                    try:
                        recognized.append({"text": item[1][0], "confidence": round(float(item[1][1]), 4)})
                    except (IndexError, TypeError, ValueError):
                        continue
            v4_results.append({"variant": name, "textLines": recognized})
        print("DIAGNOSTIC: F-209 PP-OCRv4 GSTIN:", json.dumps(v4_results, ensure_ascii=False))

    except Exception as error:
        print("DIAGNOSTIC: F-209 PP-OCRv4 unavailable:", type(error).__name__ + ": " + str(error))

    # The full two-page run locates the printed GSTIN on page 2. The earlier
    # crop experiment used page 1 coordinates, so repeat the field crop against
    # the actual page-2 photograph and compare independent recognizers.
    page_two_photo = ROOT / "verification" / "pr472" / "fixtures" / "IMG-20261205-WA0029.jpg"
    page_two_crop_results = []
    with Image.open(page_two_photo) as page_two_source:
        page_two_width, page_two_height = page_two_source.size
    print("DIAGNOSTIC: F-209 page-two source dimensions:", page_two_width, page_two_height)
    page_two_crop_results = []
    reference_box = (185, 235, 370, 275)
    scale_x, scale_y = page_two_width / 1280.0, page_two_height / 720.0
    crop_box = tuple(round(value * (scale_x if index % 2 == 0 else scale_y))
                     for index, value in enumerate(reference_box))
    with Image.open(page_two_photo) as source:
        base_crop = source.crop(crop_box).convert("L")
    preprocessors = []
    auto = ImageOps.autocontrast(base_crop, cutoff=0)
    preprocessors.append(("gray", auto))
    preprocessors.append(("sharp", auto.filter(ImageFilter.UnsharpMask(radius=1.2, percent=250, threshold=1))))
    for threshold in (100, 125, 150, 175, 200):
        binary = auto.point(lambda value, threshold=threshold: 255 if value >= threshold else 0)
        preprocessors.append(("threshold-" + str(threshold), binary))
    for crop_name, crop in preprocessors:
        crop = crop.resize((crop.width * 16, crop.height * 16), Image.Resampling.LANCZOS)
        crop_path = Path(tmp) / ("page2-" + crop_name + ".png")
        crop.save(crop_path)
        crop_result = subprocess.run(
            [sys.executable, str(RUNNER), str(crop_path)],
            capture_output=True, text=True, timeout=300, env=os.environ.copy()
        )
        crop_extracted = {}
        crop_text = []
        if crop_result.returncode == 0:
            crop_start, crop_end = crop_result.stdout.find("{"), crop_result.stdout.rfind("}")
            if crop_start >= 0 and crop_end > crop_start:
                crop_extracted = json.loads(crop_result.stdout[crop_start:crop_end + 1]).get("extracted") or {}
                crop_text = crop_extracted.get("textLines") or []
        tesseract_results = []
        for psm in (6, 7, 11, 13):
            tess = subprocess.run(
                ["tesseract", str(crop_path), "stdout", "--oem", "1", "--psm", str(psm),
                 "-c", "tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"],
                capture_output=True, text=True, timeout=60
            )
            tesseract_results.append({"psm": psm, "text": (tess.stdout or "").strip()})
        page_two_crop_results.append({
            "variant": crop_name,
            "candidate": crop_extracted.get("supplierGstinRawCandidate"),
            "accepted": crop_extracted.get("supplierGstin"),
            "confidence": crop_extracted.get("supplierGstinConfidence"),
            "textLines": crop_text,
            "tesseract": tesseract_results
        })
    print("DIAGNOSTIC: F-209 actual page-two GSTIN crop comparison:", json.dumps(page_two_crop_results, ensure_ascii=False))

