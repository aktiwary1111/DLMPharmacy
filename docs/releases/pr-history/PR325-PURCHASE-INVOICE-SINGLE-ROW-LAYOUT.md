# PR325 — Purchase Invoice Single-Row Layout

## Change
- Restored the medicine-entry line to one continuous horizontal row containing all existing fields: Medicine, Batch, Expiry, Pack size, Units/pack, Qty, Free qty, Purchase rate, PTR, MRP, Discount, Scheme amount, HSN, GST and Remove.
- Removed the seven-column/two-tier wrapping behaviour for purchase invoice lines.
- Kept field labels and help icons aligned above their corresponding controls.
- Contained horizontal overflow inside the invoice-line list. The overall application page should no longer gain a horizontal scrollbar solely because the medicine line is wider than the viewport.
- On narrow screens the same one-row layout is retained and can be scrolled horizontally within the line list.
- No purchase calculations, OCR mapping, API payloads, stock posting or database logic were changed.

## Files
- `backend/src/main/resources/static/Pharmacy.css`
- `frontend/Pharmacy.css`
- `qa/pr324-purchase-layout-smoke.py`

## Validation
- Ran `python qa/pr324-purchase-layout-smoke.py` — passed.
- This is a static layout smoke check only. No browser visual test, live PostgreSQL test or end-to-end purchase/OCR test was run as part of PR325.
