# DLM Pharmacy PR374 — Release Verification

Verification record: 5 December 2026
Package root and ZIP name: `DLM-Pharmacy-PR374`

## Result summary

The PR374 source/UI changes and the automated checks listed below passed in this environment. The browser tests use mocked HTTP responses. They verify client behaviour, request payloads, hydration and page rendering; they do not prove live Spring Boot/PostgreSQL persistence. Do not interpret the mocked tests as a live database end-to-end pass.

## 1. Add Product — form behaviour

Passed:
- Six-section Add Product layout and Register Customer-derived form shell.
- Therapeutic Category `Other` reveals a required custom input inline; other selections hide it.
- Create payload includes the custom category; reload, View and Edit hydrate it.
- Dosage Form, Strength, Concentration and Route remain visible/editable for all product types and retain values when category changes.
- Product Class, tooltips, separate barcode management, ingredients and multiple product images.
- Product creation does not call stock, batch or purchase endpoints.

Evidence: `qa/pr374-source-contract.py`, `qa/pr369-product-specifications-always-visible.py`, `qa/pr371-add-product-revision-smoke.py`, `qa/pr374-add-product-persistence-browser.py`.

## 2. Product data — persistence and downstream use

Passed at source-contract / mocked-browser level:
- 53 Add Product field mappings checked across UI, API/backend persistence and database columns.
- Structured ingredients, barcode identifiers, packaging mappings and multi-image gallery have persistence/retrieval endpoint contracts.
- Create/update payload and retrieval hydration checks cover the product fields exercised by the Add Product flow.
- Existing barcode paths and structured GTIN lookup in Billing are covered by source/browser contracts.
- Purchase draft and Goods Receipt retain the stock lifecycle; Add Product does not create batch/stock records.
- Product/batch separation is retained for batch number, expiry, MRP, purchase rate and available quantity.

Evidence: `qa/pr374-product-data-contract.py`, `qa/pr373-therapeutic-category-contract.py`, `qa/pr374-add-product-persistence-browser.py`, `qa/pr374-structured-barcode-billing-browser.py`, `qa/pr329-product-catalogue-regression.py`, `qa/pr319-purchase-lifecycle-smoke.py`.

Important limitation: these checks do not execute against a live PostgreSQL database. Actual database persistence/retrieval and real Spring Boot API integration remain unverified here.

## 3. Medicine & Product Master

Passed in browser regression:
- Header/property and row-value mappings.
- Sorting/filtering by corresponding properties.
- Configurable column visibility and alignment during horizontal scrolling.
- Zero values are not treated as missing; empty values display `—`.
- Dedicated Action column is last, with View/Edit actions under Action.

Evidence: `qa/pr374-medicine-master-browser.py`, `qa/pr358-all-landing-columns-contract.js`.

## 4. Stock Alerts

Passed at source-contract / mocked-browser level:
- Low-stock count is based on distinct affected products and eligible batch/inventory quantities.
- Low-stock investigation details include batch data and supplier/location context.
- Near-expiry and expired alerts are batch-level, include days remaining/days expired and requested batch details/actions.
- Multiple affected batches are represented; expired quantities are excluded from saleable low-stock totals and distinguished in expired alerts.

Evidence: `qa/pr374-source-contract.py`, `qa/pr374-stock-alerts-browser.py`, `qa/pr319-purchase-lifecycle-smoke.py`.

Important limitation: alert queries were not executed against a live PostgreSQL database in this environment.

## 5. Architecture, compatibility and delivery

Passed:
- Page-module isolation checks for Suppliers, Inventory, Stock Alerts, Purchases and Purchase Returns.
- No `MasterLanding.js` file or active runtime reference found by the architecture/source checks.
- Migrated page implementations are not retained in the legacy Pharmacy shell; page-owned JS/CSS and route entries are present.
- Frontend and Spring Boot-served static assets are byte-identical in the checked set.
- All 59 frontend JavaScript files pass `node --check`.
- Existing purchase, OCR, inventory, billing, landing-page and row-height regression checks listed below passed.
- Archive/package root is `DLM-Pharmacy-PR374`; output archive is `DLM-Pharmacy-PR374.zip`.

Evidence: `scripts/test-pr357-module-isolation.js`, `scripts/test-pr340-phase1-architecture.js`, `qa/pr358-all-landing-columns-contract.js`, `qa/pr357-landing-module-smoke.py`, `qa/pr360-stock-alerts-purchase-returns-smoke.py`, `qa/pr361-inventory-layout-smoke.py`, `qa/pr362-inventory-toolbar-purchases-menu.py`, `qa/pr363-row-height-contract.py`.

## Regression checks passed in this verification session

- PR319 purchase lifecycle.
- PR320.1 purchase draft UI.
- PR321 purchase invoice workflow.
- PR322 OCR line candidate and purchase OCR UI.
- PR324 purchase layout.
- PR328 operations static regression.
- PR329 product catalogue regression.
- PR331 dashboard/purchase review regression.
- PR351 Medicine Master/Add Product regression.
- PR357 landing module browser smoke (20-row checks; no browser errors).
- PR358 landing column contract and frontend/backend static parity.
- PR360 Stock Alerts/Purchase Returns regression.
- PR361 Inventory layout.
- PR362 Inventory toolbar/navigation.
- PR363 row-height and Bill route regression.
- PR369 product specifications.
- PR371 Add Product revision.
- PR373 therapeutic category contract.
- PR374 source, product-data, Add Product, Medicine Master, Stock Alerts and structured-barcode Billing checks.
- Module isolation and PR340 architecture checks.

## Not run / not established

- Full `mvn clean verify` and complete Spring Boot test/build: Maven and Maven wrapper are not installed in this environment; dependency download is unavailable.
- Live PostgreSQL startup, schema/migration execution and DB-backed persistence/retrieval: PostgreSQL server/client and Docker/Podman are unavailable; no configured database connection is available.
- Real Spring Boot ↔ PostgreSQL end-to-end API checks: not run. Browser API tests use mocks.
- Physical barcode scanner test: no scanner hardware is attached. Browser-based barcode entry/lookup was tested.

## Release assessment

The automated source, browser-mock, regression, JavaScript syntax, page-isolation and static-asset parity checks listed above passed. This package contains the PR374 implementation and the verification evidence. It is **not certified as fully end-to-end verified** until the Maven/Spring Boot build and live PostgreSQL/API persistence checks are run in an environment with those services available.


## PR374 database configuration correction

- Restored the established datasource password fallback from the preceding PR baseline: `DB_PASSWORD` overrides the configured fallback; when the environment variable is absent, the prior local PostgreSQL password is used.
- Database URL and username defaults are unchanged. No schema, API, or database behaviour was changed by this correction.
- The actual PostgreSQL connection still needs to be confirmed on the target machine; this packaging correction does not claim a live database test.
