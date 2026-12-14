# PR374 Release Audit — 5 December 2026

## Package identity
- Project root and archive root: `DLM-Pharmacy-PR374-Therapeutic-Category-and-Batch-Alerts`
- Baseline: PR373.
- No PR374 database schema migration added.

## Release checklist evidence
| Area | Verification | Result |
|---|---|---|
| Therapeutic Category Other | Playwright desktop alignment, hide/show, required state, responsive layout, create/reload/View/Edit hydration | PASS |
| Six-section Add Product | Six headings and Register Customer-derived form shell retained | PASS |
| Product specifications | Dosage Form, Strength, Concentration and Route visible/editable across medicine/device/product types | PASS |
| Tooltips, Product Class, ingredients, barcode section | Source and browser assertions | PASS |
| Multiple product images | Two labelled image uploads and gallery reload | PASS |
| Product field persistence mapping | 53 UI/database/backend field mappings checked against create/update SQL and schema | PASS (source contract) |
| Existing barcode retention and billing lookup | Legacy/structured barcode paths audited; structured GTIN used in Billing Playwright flow | PASS (mocked API) |
| Purchase / Goods Receipt separation | Draft and posting contracts; product creation invokes no stock APIs | PASS (source/browser contract) |
| Medicine Master | Header/body mapping, sorting, filtering, configurable columns, zero values, Action at far right, horizontal scrolling | PASS |
| Stock Alerts | Low stock excludes expired/recalled/quarantined saleable quantities; distinct product count and multiple batch details | PASS (source/browser contract) |
| Page isolation | Module-isolation and architecture checks | PASS |
| Static resource parity | 14 changed frontend/backend files byte-identical; cache-busted references checked | PASS |
| Frontend syntax | 59/59 JS files | PASS |
| Java source syntax/type | Changed controllers compiled against minimal Spring API stubs | PASS (not full build) |
| Regression/browser checks | PR319, PR320.1, PR321, PR322, PR324, PR328, PR329, PR331, PR351/PR340, PR357–PR363, PR369, PR371, PR373, PR374 and architecture checks | PASS |

## Not run in this environment
- Full Maven/Spring Boot build and test suite: Maven and Maven wrapper unavailable.
- Live PostgreSQL startup and execution of SQL/persistence against the target database: PostgreSQL server/client and Docker unavailable.
- Physical barcode scanner hardware test: hardware unavailable.

Playwright API flows use mocked API responses. They validate UI behaviour, request payloads and retrieval hydration, but are not a substitute for a live Spring Boot/PostgreSQL test. Do not represent the environment-limited checks as having run.

## Defects corrected during final verification
- Add Product submit handler looked for the submit button inside the form even though the action area is outside the form; corrected the lookup and verified create/update flow in Playwright.
- Units per Purchase Pack native validation rejected whole-number values because the `min` and `step` bases did not align; corrected and verified.
- Billing ignored structured barcode identifiers; lookup and suggestions now include `barcode_values`.
- Medicine Master rendered valid zero/false-like data as missing; null/empty-only fallback now displays `—` without hiding zero values.
- Low-stock investigation rows could include expired batches even though aggregate stock excluded them; detail join now excludes expired batches.
- Stock Alerts row height was overridden by global table padding; increased scoped CSS specificity and verified calculated row height.
- Restored the established PostgreSQL password fallback from the preceding PR baseline while retaining `DB_PASSWORD` environment-variable override.

## Release note
Source/UI and regression evidence listed as PASS. Maven/Spring Boot and live PostgreSQL checks remain explicitly unrun in this environment and must be executed in the configured deployment environment.
