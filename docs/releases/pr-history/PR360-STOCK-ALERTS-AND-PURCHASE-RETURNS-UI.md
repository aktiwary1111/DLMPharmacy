# PR360 — Stock Alerts toolbar and Purchase Returns landing alignment

## Changes
- Stock Alerts category buttons, selected category indicator, Clear filters and Columns now share one non-wrapping horizontal toolbar. The selected category indicator updates with the active tab.
- Purchase Returns is now an independent `frontend/PurchaseReturns/PurchaseReturns.js` + `.css` page module and is no longer implemented in `Pharmacy.js`.
- Purchase Returns landing layout follows Purchase Invoices: compact title/action header, register toolbar, search, clear filters, configurable columns, per-column filters, sorting, page-size selection, empty-row fill and pinned pagination.
- Removed the PROCUREMENT eyebrow and explanatory subtitle.
- Preserved the New Purchase Return flow, posted-invoice eligibility, batch/line selection, quantity entry, confirmation, API payload and success/error notifications.
- Customer, Doctor and Employee landing page files were not modified.

## Verification
- `node scripts/test-pr357-module-isolation.js` — passed, including Purchase Returns module isolation and frontend/backend asset parity.
- `python qa/pr360-stock-alerts-purchase-returns-smoke.py` — passed; checked single-row Stock Alerts toolbar, active category label, 10/15/20 page sizes, Purchase Returns search, per-column filters, column configuration, and New Purchase Return form. No browser errors.
- `python qa/pr319-purchase-lifecycle-smoke.py` — passed; backend schema/controller lifecycle checks and route/module checks.
- `node --check` passed for changed JavaScript files.
- Maven build and live PostgreSQL persistence/authentication were not run in this environment. Browser smoke uses mocked API responses.
