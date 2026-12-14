# PR321 — Purchase Invoice Workflow & Local OCR

## Included
- Searchable supplier selection by supplier name, code and GSTIN (type-ahead/datalist selection).
- Expanded medicine lines: pack size, units per pack, quantity, free quantity, batch, expiry, purchase rate, PTR, MRP, discount, scheme amount, HSN and GST rate.
- Local invoice file intake for PDF/JPG/PNG/TIFF/BMP up to 20 MB. Files are stored on the local computer under `~/.dlm-pharmacy/invoices` by default.
- Optional offline PaddleOCR extraction for invoice number, date, GSTIN, total and readable text with confidence values.
- OCR review panel makes clear that suggestions are not authoritative and medicine lines must be mapped/checked manually.
- Invoice attachment metadata and OCR JSON are retained with the draft.
- Draft save does not post stock. Batch number and expiry are mandatory only when the user confirms goods receipt.
- Purchase register continues using ClinicFlow-style column filters; UI uses the established Pharmacy/ClinicFlow cards, forms and navigation.

## Local OCR setup
From `backend`:

```bash
python -m pip install -r ocr/requirements.txt
```

If Python is not on PATH, set `DLM_PHARMACY_OCR_PYTHON` to the local executable. To change invoice storage, set `DLM_PHARMACY_INVOICE_STORAGE`.

OCR is entirely local. This runner currently extracts invoice-header candidates and text lines; it does not claim fully reliable automatic medicine-row recognition. A person must review the OCR output, select the correct supplier and medicine master entries, and verify quantities, rates, tax, batch and expiry before posting.

## Database
`db/schema.sql` contains idempotent PR321 additions and is executed by the current application SQL-init configuration. For environments where schema initialization is disabled, apply `db/migrations/PR321_PURCHASE_INVOICE_WORKFLOW.sql` manually after PR320.1 migrations.

## Not included in this milestone
Supplier payment allocation, complete GST reconciliation/interstate tax decisioning, statutory credit-note workflow, posted-invoice reversal/editing, and sales-to-stock deduction are separate workflows and must not be treated as completed by this PR. They need their own transactional rules and regression tests.

## Validation status
- Frontend JavaScript syntax check: passed.
- PaddleOCR runner Python syntax check: passed.
- PR320.1 purchase draft/filter regression: passed.
- PR319 purchase lifecycle static smoke checks: passed.
- PR321 purchase invoice workflow static smoke checks: added and run.
- Maven package build: not run because Maven is not installed in the build environment.
- Live PostgreSQL migration/API test and browser upload/OCR test: not run.
