# PR324 — Purchase Invoice Layout Repair

## Changes
- Removed the forced 1450px minimum width from medicine lines.
- Medicine line fields now wrap into responsive grid columns instead of expanding the page horizontally.
- Standardized invoice header, OCR upload and item-entry cards with the existing DLM Pharmacy card language.
- Corrected reverse-charge checkbox sizing/alignment.
- Kept existing supplier, OCR, draft-save, posting and stock-update behaviour unchanged.
- Retained the existing field-level tooltip text and info icons.

## Validation
- Static source checks are included in `qa/pr324-purchase-layout-smoke.py`.
- Browser and live PostgreSQL end-to-end validation are still required locally.
