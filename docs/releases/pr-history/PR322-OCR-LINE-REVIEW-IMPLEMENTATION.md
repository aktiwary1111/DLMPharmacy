# PR322 — Purchase OCR medicine-line review

## Scope
- Extends the existing PR321 offline PaddleOCR flow with conservative medicine-row candidates.
- Candidate output retains original OCR text, a capped confidence score, and suggested medicine/batch/expiry/quantity/free quantity/rate/MRP/discount/GST/amount fields where the row shape permits.
- Purchase UI presents each candidate in a ClinicFlow-consistent review card. The operator selects a Medicine Master match and explicitly adds it to editable invoice lines.
- Exact supplier GSTIN matches can preselect the supplier from Supplier Master.
- Batch and expiry remain optional for draft save and are required only for goods-receipt posting.
- No stock is changed by upload, OCR, candidate review, or draft save. Existing transactional post endpoint remains the sole stock-receipt action.

## Safety notes
OCR row parsing is heuristic because supplier invoice layouts differ. Candidate confidence is capped at 65%, raw OCR text remains visible, and every candidate is marked for review. OCR output must not be treated as verified accounting or stock data.

## Validation
- `qa/pr322-ocr-line-candidate-test.py`
- `qa/pr321-purchase-invoice-workflow-smoke.py`
- `qa/pr319-purchase-lifecycle-smoke.py`
- `qa/pr320.1-purchase-draft-ui-smoke.py`
- `node --check` on the browser-served Pharmacy.js
- Python bytecode compilation for the OCR runner

A Maven package build and live PostgreSQL/browser workflow test were not run in this environment because Maven is not installed and no live database/browser session is available.
