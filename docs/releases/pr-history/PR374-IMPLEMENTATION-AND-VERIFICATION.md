# PR374 — Therapeutic Category, Product Catalogue Alignment and Batch Stock Alerts

## Baseline and package
- Baseline: PR373 source archive.
- Internal project root: `DLM-Pharmacy-PR374-Therapeutic-Category-and-Batch-Alerts`.
- No database schema migration was added by PR374; existing product, catalogue, barcode, ingredient, package, image-gallery, batch and stock-ledger tables are reused.

## Implemented corrections

### Add Product
- Therapeutic Category `Other` reveals a required custom input beside the dropdown on desktop; it is hidden and cleared for all other choices and stacks on narrow screens.
- The custom value continues through the existing `therapeutic_category` API/database field and is hydrated when the product is reopened.
- The approved six sections remain: Basic Information; Composition & Specifications; Product Identifiers & Packaging; Tax & Regulatory Details; Inventory & Storage; Additional Information.
- Dosage Form, Strength, Concentration and Route of Administration remain visible and editable for all product types.
- Product Class, field tooltips, structured ingredients, separate barcode identifiers and multiple labelled product images remain available.
- Corrected the external form submit button lookup. The action buttons are outside the form element, so querying for a submit button inside the form prevented saving. The handler now finds the button by its `form="mmForm"` association and handles it safely.
- Corrected the Units per Purchase Pack input step/minimum so ordinary whole-number pack factors pass native browser validation.
- Product creation remains catalogue-only; it does not create batches or stock-ledger rows.

### Product data and downstream use
- Audited 53 Add Product UI-to-database field mappings across the create/update SQL and schema.
- Structured ingredients, barcode identifiers, package mappings and image-gallery metadata/bytes have dedicated persistence and retrieval paths.
- Existing legacy barcode and FRONT/BACK image storage paths remain available.
- Billing product lookup now accepts structured barcode values returned as `barcode_values`, in addition to SKU, product name and the legacy single barcode. Structured barcode values are also included in the billing suggestions.
- Purchase drafts continue to reference the saved medicine; Goods Receipt posting remains the stock-creation path. Batch number, expiry, MRP, purchase rate and available quantity remain batch/inventory data.
- Removed the default database password from `application.yml`; `DB_PASSWORD` must be supplied through the environment.

### Medicine & Product Master
- Header and row cells use the same visible-column definition; Action remains appended at the far right when columns are hidden or shown.
- Sorting and filtering continue to use the matching property.
- Missing values render as `—`, while valid zero values remain visible (for example, `0%` GST).
- SKU display falls back to the structured barcode set when no legacy single barcode is present.
- Header and body remain in one shared horizontal-scroll container.

### Stock Alerts
- Low-stock totals are calculated from non-expired batches and exclude recalled/quarantined batches.
- Low-stock investigation rows now also exclude expired batches, preventing expired stock from appearing in saleable batch details.
- Low-stock tab count is distinct by product; multiple batch rows remain available for investigation.
- Near-expiry and expired lists are batch-level and include the requested dates/day counts, quantity, MRP, rack/shelf and supplier data, with View Batch actions. Low stock has View Batches.
- Tightened Stock Alerts table-cell CSS so global pharmacy table padding cannot override the calculated row height.

### Architecture and runtime assets
- Page-specific JS/CSS ownership and the application-router boundary are preserved.
- `MasterLanding.js` remains absent. Migrated Suppliers, Inventory, Stock Alerts, Purchases and Purchase Returns implementations remain outside the legacy Pharmacy shell.
- No cross-page page-internal calls, interfaces or adapters were introduced.
- Frontend and Spring Boot static copies were synchronized for all changed runtime assets; the index references the updated PR374 cache-busting versions.
- The project root and ZIP name use PR374 consistently.

## Verification passed

- All 59 frontend JavaScript files passed `node --check`.
- Changed Product, Purchase and Stock Alert controllers compiled with `javac` against minimal Spring API stubs. This is a Java syntax/type check, not a full Spring Boot build.
- Add Product Playwright test passed: six-section layout, custom-category show/hide/required state and desktop alignment, responsive layout, all product types retaining editable specifications, create payload, reload/View/Edit hydration, structured ingredient/barcode values, two labelled images, and no stock/batch/purchase calls on product creation.
- Medicine Master Playwright test passed: header/property mapping, zero values, structured barcode display, configurable columns, sorting, filtering, far-right Action and shared horizontal scrolling.
- Billing Playwright test passed: structured GTIN lookup selects the product and eligible FEFO batch.
- Stock Alerts Playwright test passed: distinct product counts, multiple low-stock batches, near-expiry and expired columns and batch detail actions.
- `qa/pr374-product-data-contract.py`: 53 field mappings and downstream persistence/stock separation assertions passed.
- `qa/pr374-source-contract.py`: 16 assertions passed.
- `qa/pr373-therapeutic-category-contract.py`: 10 assertions passed.
- `qa/pr329-product-catalogue-regression.py`: 13 assertions passed.
- `qa/pr321-purchase-invoice-workflow-smoke.py`: 12 assertions passed.
- `qa/pr322-ocr-line-candidate-test.py`: 3 assertions passed.
- `qa/pr322-purchase-ocr-ui-smoke.py` passed.
- `qa/pr319-purchase-lifecycle-smoke.py` passed.
- `qa/pr320.1-purchase-draft-ui-smoke.py` passed against the independent Purchases module.
- `qa/pr324-purchase-layout-smoke.py` passed against the independent Purchases module.
- `qa/pr328-operations-static-regression.py` passed, including removal of the default DB password.
- `qa/pr331-dashboard-purchase-review-regression.py` passed against the current independent Purchases module.
- `qa/pr351-medicine-master-add-product-smoke.py` and `qa/PR340-phase1-medicine-master-browser-smoke.py` passed through current PR374 browser regressions.
- `qa/pr357-landing-module-smoke.py` passed for Suppliers, Inventory, Stock Alerts and Purchases; Stock Alerts row height now matches its calculated target.
- `qa/pr358-all-landing-columns-contract.js` passed for all audited landing pages and static-copy parity.
- `qa/pr360-stock-alerts-purchase-returns-smoke.py`, `qa/pr361-inventory-layout-smoke.py`, `qa/pr362-inventory-toolbar-purchases-menu.py` and `qa/pr363-row-height-contract.py` passed.
- `qa/pr369-product-specifications-always-visible.py` and `qa/pr371-add-product-revision-smoke.py` passed.
- `scripts/test-pr357-module-isolation.js` and `scripts/test-pr340-phase1-architecture.js` passed.
- Fourteen changed frontend/Spring static assets were byte-identical; runtime index references were verified.

## Environment-limited checks not run
- Full `mvn clean verify` / Spring Boot application build and test suite: Maven and a Maven wrapper are not available in this runtime.
- Live PostgreSQL startup, SQL execution and persistence against a configured target database: PostgreSQL server/client and Docker are not available in this runtime.
- Physical barcode scanner hardware: not available; typed/scanner-style barcode input was exercised through the billing UI harness.
- Playwright API tests use mocked HTTP responses; they verify browser/UI contracts and payloads but do not replace a live Spring Boot + PostgreSQL end-to-end test.

The audit deliberately distinguishes source/UI verification from live database/runtime verification. Configure JDK 21, Maven and PostgreSQL in the deployment environment and run `mvn clean verify` plus the application's database-backed smoke tests before production deployment.
