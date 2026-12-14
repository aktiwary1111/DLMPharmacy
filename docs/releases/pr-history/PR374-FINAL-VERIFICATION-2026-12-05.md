# PR374 Final Verification Record — 5 December 2026

## Scope
This record covers the PR374 source tree packaged in this archive. It separates checks executed in this environment from checks that could not be executed.

## Passed checks

### Add Product and catalogue
- `qa/pr374-source-contract.py` — 16 assertions passed.
- `qa/pr374-product-data-contract.py` — 53 UI-to-database field mappings and downstream persistence/stock-separation assertions passed.
- `qa/pr373-therapeutic-category-contract.py` — 10 assertions passed.
- `qa/pr374-add-product-persistence-browser.py` — six-section form, Other show/hide/required/inline layout, all product types' editable specifications, create payload, reload/View/Edit hydration, ingredients/barcodes/images, and no stock/batch/purchase calls on product creation passed.
- `qa/pr369-product-specifications-always-visible.py` — all four specification fields remain visible/editable across product categories; values retained when category changes.
- `qa/pr371-add-product-revision-smoke.py` — Product Class, separate barcode section, tooltips, multiple image uploads, and no browser errors passed.

### Medicine Master, Billing and Stock Alerts
- `qa/pr374-medicine-master-browser.py` — header/property mapping, zero values, barcode visibility, configurable columns, sorting/filtering, far-right Action and shared horizontal scrolling passed.
- `qa/pr374-structured-barcode-billing-browser.py` — structured GTIN lookup and eligible FEFO batch selection passed.
- `qa/pr374-stock-alerts-browser.py` — distinct-product low-stock count, multiple batch details, required low/near-expiry/expired columns and batch actions passed.

### Existing workflow and architecture regressions
- `qa/pr319-purchase-lifecycle-smoke.py` passed.
- `qa/pr320.1-purchase-draft-ui-smoke.py` passed.
- `qa/pr321-purchase-invoice-workflow-smoke.py` passed.
- `qa/pr322-ocr-line-candidate-test.py` passed.
- `qa/pr322-purchase-ocr-ui-smoke.py` passed.
- `qa/pr324-purchase-layout-smoke.py` passed.
- `qa/pr328-operations-static-regression.py` passed.
- `qa/pr329-product-catalogue-regression.py` passed.
- `qa/pr331-dashboard-purchase-review-regression.py` passed.
- `qa/pr351-medicine-master-add-product-smoke.py` passed.
- `qa/pr357-landing-module-smoke.py` passed; 20-row checks completed for Suppliers, Inventory, Stock Alerts and Purchases with no browser errors.
- `qa/pr358-all-landing-columns-contract.js` passed for Customers, Employees, Doctors, Medicine Master, Suppliers, Inventory, Stock Alerts and Purchases.
- `qa/pr360-stock-alerts-purchase-returns-smoke.py` passed.
- `qa/pr361-inventory-layout-smoke.py` passed.
- `qa/pr362-inventory-toolbar-purchases-menu.py` passed.
- `qa/pr363-row-height-contract.py` passed for Customers, Staff, Doctors and Purchase Returns; Bill route check passed; no browser errors.
- `scripts/test-pr357-module-isolation.js` passed, including independent page ownership and legacy Pharmacy-shell checks.
- `scripts/test-pr340-phase1-architecture.js` passed.

### Static/build-adjacent checks
- `node --check` passed for all 59 frontend JavaScript files.
- All 118 matching frontend/backend static assets checked were byte-identical; no mismatches.
- Changed pharmacy controllers compiled with `javac` against minimal Spring API stubs. This is not a full Spring Boot compile.
- No `MasterLanding.js` file or active runtime reference exists.
- The legacy `Pharmacy.js` file contains only the remaining application-shell/bootstrap bridge; migrated Suppliers, Inventory, Stock Alerts, Purchases and Purchase Returns page implementations are absent from it.
- No obsolete monolithic page declarations for the migrated modules were found in the active Pharmacy shell.

## Not run — environment limitations
- Full `mvn clean verify` and Spring Boot application build/test suite: Maven and a Maven wrapper are not installed; outbound DNS/network access is unavailable to obtain Maven dependencies.
- Live PostgreSQL startup, migration execution, SQL validation and database-backed persistence tests: PostgreSQL server/client, Docker/Podman and a configured database connection are unavailable.
- Physical barcode scanner hardware test: no scanner hardware is attached. Browser barcode entry/lookup was tested.
- The Playwright API tests use mocked HTTP responses. They validate UI behaviour, payloads and hydration but do not prove live Spring Boot-to-PostgreSQL persistence.

## Release assessment
The source, browser, regression, JavaScript syntax, static asset parity and module-ownership checks listed above passed. Full backend build and live PostgreSQL/API persistence remain unverified. This archive must not be represented as having passed those environment-dependent checks.
