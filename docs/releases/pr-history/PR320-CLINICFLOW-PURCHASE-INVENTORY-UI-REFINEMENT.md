# PR320 — ClinicFlow-aligned Purchase and Inventory UI refinement

## Scope
- Kept the DLM Pharmacy navigation shell, navy/teal palette, compact typography, white bordered panels, and table styling consistent with the existing Customers and Employee screens.
- Refined the Purchase Invoices register with invoice/supplier search, date range filters, status filter, clear action, result count and status-specific neutral/success pills.
- Refined the Inventory register with live search across medicine/SKU/generic/batch and expiry status filtering (all, valid, near expiry, expired).
- Added compact inventory summary cards for units, batches, near-expiry and expired stock.
- Synchronized the backend-served static JS/CSS with the frontend copies so the running app and source tree stay aligned.

## Preserved behaviour
- Saving a purchase creates a DRAFT only; it does not update stock.
- Stock changes only after explicit goods-receipt posting.
- Existing purchase/return/stock ledger endpoints and transactional posting logic were not changed.
- Reference screenshots were used for functional concepts only. Their external branding, bright-blue workspace and layout were not copied.

## Validation
- `node --check backend/src/main/resources/static/Pharmacy.js` passed.
- `qa/pr319-purchase-lifecycle-smoke.py` passed all 13 checks.
- `qa/phase2-purchase-inventory-static-smoke.py` passed after updating its stale navigation assertion to match the actual route structure.
- No live browser or PostgreSQL workflow test was run in this environment.

## Not included in this increment
- Local PaddleOCR invoice extraction and review workflow.
- Supplier payments, full GST/credit-note handling, purchase edit/reversal, sales stock deduction/returns, FEFO, stock adjustment and backup/restore.
