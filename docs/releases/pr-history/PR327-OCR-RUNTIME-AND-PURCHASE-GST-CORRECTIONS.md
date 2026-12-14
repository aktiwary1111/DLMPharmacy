# PR327 — OCR runtime and purchase GST calculation corrections

## Based on
DLM-Pharmacy-PR326-Purchase-OCR-Setup-Diagnostics.

## Changes
- PaddleOCR now receives NumPy image arrays for both raster invoices and PDF-rendered pages. PaddleOCR 2.x expects an image path or NumPy array; passing a PIL image can fail despite dependencies being installed.
- PaddleOCR constructor has a compatibility fallback for builds that do not accept `show_log`.
- OCR expiry parsing now recognises the common pharmaceutical `MM/YY` and `MM/YYYY` formats and converts them to the final calendar day of the expiry month. The candidate remains explicitly marked for human review.
- Purchase line calculation now applies both percentage discount and scheme amount before GST, validates GST rates against 0, 5, 12, 18, 28 and 40, and records CGST/SGST or IGST according to place-of-supply state where available.
- Purchase header totals now include scheme discount and the tax component fields rather than inferring tax from a simplified line total.
- Added `qa/pr327-ocr-gst-regression.py` for focused regression checks.

## Validation performed in this environment
- Python OCR runner syntax compilation: passed.
- OCR parser regression for batch and `MM/YY` expiry: passed.
- Browser JavaScript syntax (`node --check` on Pharmacy.js): passed.
- Maven build: not run; Maven is not installed in this environment.
- Live PostgreSQL migration/API tests: not run.
- PaddleOCR dependency installation and real invoice extraction: not run; model downloads and Windows Python 3.11 environment are not available here.

## Not complete / not approved for live deployment
This PR does **not** implement the remaining full pharmacy lifecycle. The PR326 codebase still lacks a completed supplier payment allocation workflow, statutory GST credit/debit-note lifecycle, posted purchase edit/reversal, sales-to-batch stock deduction and sales returns, stock count reconciliation, recall/quarantine, and automated backup/restore. These need implementation and integration tests before the system can be described as production-ready.

GST place-of-supply treatment must be validated against actual supplier invoice data and reviewed by a qualified GST professional. The current calculation is a foundation, not a statutory compliance certification.
