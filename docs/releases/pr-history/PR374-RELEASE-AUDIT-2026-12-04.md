# PR374 Release Audit — 4 December 2026

## Source package
- Project folder: `DLM-Pharmacy-PR374-Therapeutic-Category-and-Batch-Alerts`
- Baseline: PR373 source archive, with PR374 changes applied.
- Frontend and Spring Boot static-resource copies were checked for the migrated page assets.

## Checks that passed in this audit
- All 59 frontend JavaScript files passed `node --check`.
- `qa/pr369-product-specifications-always-visible.py` passed.
- `qa/pr371-add-product-revision-smoke.py` passed.
- `qa/pr373-therapeutic-category-contract.py` passed (10 assertions).
- `qa/pr374-source-contract.py` passed (16 assertions).
- `qa/phase2-purchase-inventory-static-smoke.py` passed.
- `scripts/test-pr357-module-isolation.js` passed.
- `scripts/test-pr340-phase1-architecture.js` passed.
- Static checks confirmed the PR374 therapeutic-category and stock-alert requirements described in `PR374-IMPLEMENTATION-AND-VERIFICATION.md`.

## Checks not passed / not completed
- Full legacy QA sweep is not clean: several older regression scripts assert historical cache-buster strings, previous markup, or previous module exports and fail against the newer source. These need test-suite maintenance or source investigation; they are not counted as passes.
- `qa/pr363-row-height-contract.py` did not complete within the audit timeout.
- Maven/Spring Boot build and test execution were not run in this runtime because Maven and a Maven wrapper are unavailable here.
- PostgreSQL-backed startup and SQL execution against the target database were not run in this runtime.
- Live end-to-end persistence across Product → Purchase → Goods Receipt → Billing and physical barcode-scanner operation were not exercised here.

## Product and inventory invariants retained in the source
- Product master stores catalogue identity/specifications, not batch stock quantities or expiry.
- Purchase draft creation does not post stock.
- Goods-receipt posting is the stock-creation path and writes stock-ledger movements.
- Stock alerts use batch/stock data, not medicine-master quantities.
- No schema migration was introduced by PR374.

## Release decision
This ZIP is the PR374 source package with the audit evidence above. It must not be represented as having 36/36 release checks passed: the checks listed as incomplete or failed remain outstanding and are explicitly recorded here.
