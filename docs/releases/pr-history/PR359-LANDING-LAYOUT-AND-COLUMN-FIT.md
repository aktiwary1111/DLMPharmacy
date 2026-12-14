# PR359 — Landing Layout and Column Fit Correction

## Scope

PR359 corrects the visible landing-page issues reported in the 3 December screenshots:

- Medicine & Product Master column headings and rightmost columns were being clipped. The table now has a defined minimum content width and a horizontal scroll container, so columns remain reachable instead of disappearing at the viewport edge. Header labels are not ellipsized.
- Suppliers now uses the same compact 38px page-title header and compact list-toolbar geometry as Medicine & Product Master.
- Stock Alerts no longer displays the `STOCK CONTROL` eyebrow or the explanatory subtitle. Its title header is 38px, matching the other master landing pages.
- Purchase Invoices now uses the same 38px title header and compact list-toolbar geometry.
- Inventory receives the same compact title-header treatment while retaining its existing KPI cards and batch workflow.
- Supplier, Inventory, Stock Alerts and Purchase landing-table containers no longer create an unnecessary nested vertical scrollbar.
- Empty filler rows are rendered up to the selected page size on Medicine Master, Suppliers, Inventory, Stock Alerts and Purchases. Their borders are removed so unused white space is not drawn as a stack of horizontal rules. Changing 10/15/20 recalculates the row height.
- Pagination remains pinned immediately above the application footer.

## Ownership and files changed

Page-specific changes are confined to the owning module assets:

- `frontend/MedicineMaster.css`
- `frontend/Suppliers/Suppliers.css`
- `frontend/Inventory/Inventory.css`
- `frontend/StockAlerts/StockAlerts.js`
- `frontend/StockAlerts/StockAlerts.css`
- `frontend/Purchases/Purchases.css`

`frontend/index.html` cache-busting versions were advanced to PR359 for the updated assets. The matching Spring Boot static-resource copies were synchronized under `backend/src/main/resources/static/`.

No Customer, Doctor or Employee page JavaScript or CSS was changed.

## Verification

Passed:

- JavaScript syntax checks for Medicine Master, Suppliers, Inventory, Stock Alerts and Purchases.
- `qa/pr351-medicine-master-add-product-smoke.py` (updated its expected Medicine Master cache-busting version for PR359): landing, product form, generic name, product image, description, tooltips, create/edit API payloads, desktop/tablet/mobile widths, no browser errors.
- `qa/pr358-landing-filter-columns-smoke.py`: independent column filters and column visibility configuration for Suppliers, Inventory, Stock Alerts and Purchases.
- Focused landing-layout browser smoke for Suppliers, Stock Alerts and Purchases: page sizes 10/15/20, computed row-height formula, pagination pinned to footer, no browser errors.
- Medicine Master smoke additionally verified 9/19 filler rows at page sizes 10/20 and the available-body-height ÷ selected-page-size row-height formula.
- Focused Inventory browser smoke: page sizes 10/15/20, row sizing, no nested vertical scrollbar, pagination pinned to footer.
- All `scripts/test*.js` checks passed, including PR357 module isolation and PR340 architecture checks.
- Frontend and Spring static copies verified byte-for-byte for changed runtime assets.

Not performed:

- Maven build was not run because Maven is not installed in this execution environment.
- Browser/API tests use mocked API responses; live PostgreSQL persistence, authentication and production deployment were not exercised.

## Visual evidence

Screenshots are in `qa/evidence/pr359/` for Medicine Master, Suppliers, Stock Alerts and Purchase Invoices.
