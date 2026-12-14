# PR378 — Reports Functional Expansion

## Delivered in this revision
- Retained the PR377 Reports page layout and DLM Pharmacy shell/theme.
- Kept Reports page ownership isolated in `frontend/Reports/Reports.js` and `Reports.css`; no imports/calls into other page modules.
- Added read-only report endpoints under `/api/v1/pharmacy/reports` for sales returns, global stock ledger, supplier payments, audit trail, posted sales tax lines and posted purchase tax lines.
- Enabled functional, date-filterable tables and CSV exports for:
  - GSTR-1 Sales Summary (posted outward invoice summary only; not a portal JSON return)
  - Input Tax Credit Register (posted purchase tax-line listing for review; not ITC eligibility certification)
  - HSN-wise GST Summary (from posted purchase invoice lines)
  - Sales Return Register
  - Purchase Payment Summary
  - Stock Ledger / Movement
  - Audit Trail
- Preserved the existing live Sales Register, Daily/Monthly Sales Summary, GST-wise Sales, Purchase Register, Purchase Return Register, Supplier-wise Purchases, Current Stock, Batch Stock, Near-Expiry, Expired and Blocked Stock reports.
- Mirrored the Reports JS/CSS into Spring Boot static resources.

## Explicitly not claimed as complete
- GSTR-1 portal JSON, GSTR-3B, GSTR-2B reconciliation, ITC reversal, GST credit/debit-note mapping and E-Invoice/IRN export are not portal-ready in this release.
- HSN summary is based on posted purchase tax lines; a complete outward/inward HSN return view needs a reconciled tax classification and validation rules.
- P&L, gross margin, expenses, cash/bank, receivables, payables and trial balance remain unavailable until a complete accounting ledger and expense/payment allocation model is implemented.
- Purchase Order, stock transfer, stock adjustment, ageing, reorder, valuation and physical reconciliation reports remain unavailable where source workflows or costing rules are not yet present.
- No GST portal filing, CA validation, GSTN schema validation or electronic submission is performed by this module.

## GST and accounting safety
Reports expose stored transaction values; they do not silently alter invoices or claim filing compliance. Before GST portal use, the business must complete GSTIN/state/place-of-supply validation, invoice/credit-note classification, HSN/SAC and rate validation, B2B/B2C and export/SEZ categorisation, reverse-charge and exempt/nil-rated treatment, document series checks, rounding/reconciliation, and the applicable GSTN schema validation. A CA should validate the return output until that workflow is implemented and tested.

Blocked stock remains part of physical on-hand quantity but is excluded from saleable stock. Expiry/disposal affects stock valuation and P&L only when a corresponding disposal/write-off accounting entry is posted; this Reports expansion does not create those accounting entries or infer a loss from a block alone.

## Verification performed
- `node --check frontend/Reports/Reports.js`.
- `python qa/pr377-reports-module-contract.py` (14/14 passed).
- Additional PR378 source contract and frontend/backend static parity checks.
- ZIP integrity checked with `unzip -t`.

## Verification not performed
- Full Maven/Spring Boot build, live PostgreSQL execution, browser-to-API end-to-end tests and real GST portal/GSTN schema validation were not available/performed in this environment. New SQL endpoints therefore require execution against the user's configured PostgreSQL database before production use.
