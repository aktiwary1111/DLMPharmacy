# PR357 — Supplier, Inventory, Stock Alerts and Purchase Module Isolation

## Scope

Migrates the Supplier, Inventory, Stock Alerts and Purchase page implementations out of the legacy `frontend/Pharmacy.js` into independent page-owned JavaScript and CSS modules.

## Page ownership

| Page | JavaScript | CSS | Entry point |
|---|---|---|---|
| Suppliers | `frontend/Suppliers/Suppliers.js` | `frontend/Suppliers/Suppliers.css` | `window.DLMSuppliers.openLanding()` |
| Inventory | `frontend/Inventory/Inventory.js` | `frontend/Inventory/Inventory.css` | `window.DLMInventory.openLanding()` |
| Stock Alerts | `frontend/StockAlerts/StockAlerts.js` | `frontend/StockAlerts/StockAlerts.css` | `window.DLMStockAlerts.openLanding()` |
| Purchases | `frontend/Purchases/Purchases.js` | `frontend/Purchases/Purchases.css` | `window.DLMPurchases.openLanding()` |

The application router owns navigation only. It invokes the exported page entry points and does not call page-internal functions. `Pharmacy.js` retains the unmigrated Dashboard, Billing and Purchase Returns implementations; Supplier, Inventory, Stock Alerts and Purchase functions and details have been removed from it.

## Preserved workflows

- Supplier list filters, sort toggles, optional-column visibility, CSV export, pagination and supplier registration.
- Inventory summary, search, expiry filter, clear filters, batch register, product detail tabs and stock ledger views.
- Stock Alert categories: low stock, near expiry and expired stock.
- Purchase register filters, invoice creation, supplier matching, OCR invoice upload/review, draft save, invoice detail and explicit goods-receipt posting.
- Existing `/api/v1/pharmacy` endpoints and request payload contracts are retained.

## Landing-page layout contract

Each landing page implements its own page-size and row-sizing logic. Pagination is pinned immediately above the application footer. The table area takes the available workspace height, placeholder rows fill unused page slots, and the row height is recalculated when the selected page size changes (10, 15 or 20).

## Validation

- `node scripts/test-pr357-module-isolation.js` — passed.
- `python qa/pr319-purchase-lifecycle-smoke.py` — passed.
- `python qa/phase2-purchase-inventory-static-smoke.py` — passed.
- `python qa/pr357-landing-module-smoke.py` — browser smoke using mocked API responses; checks all four pages, pagination anchoring, 20-row placeholder fill, Supplier form opening and Purchase invoice form opening.
- Frontend and Spring Boot static-resource copies are compared byte-for-byte by the architecture test.
- Maven build and live PostgreSQL persistence/authentication were not run in this environment.

## Runtime files synchronized

Every new page JS/CSS module, `Pharmacy.js`, `index.html` and `core/ApplicationRouter.js` has a matching copy under `backend/src/main/resources/static`.
