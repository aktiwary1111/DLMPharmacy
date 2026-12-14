# PR369 — Product specification fields always visible

## Scope

This change locks the Add Product form behavior for these four fields:

- Dosage Form
- Strength
- Concentration
- Route of Administration

All four controls are rendered in Composition & Specifications for every Product Category and Product Type. They remain editable. A field may be left blank when it does not apply to the selected product. Product Category changes must not hide controls or clear values.

## Implementation

- Added an explanatory note below the Composition & Specifications section heading.
- Kept all four controls in the unconditional form markup; no category-dependent visibility or value-clearing behavior was added.
- No API contract, database schema, table, migration, or backend persistence logic was changed. The existing API mapping already includes `dosage_form`, `strength`, `concentration`, and `route_of_administration`.

## Verification

Executed `qa/pr369-product-specifications-always-visible.py` using Chromium/Playwright. It verified that all four controls are visible and enabled, remain so after changing Product Category across Medicine, Medical Device, Consumable and Other, and preserve entered values. No browser page errors were observed.

Executed `node --check backend/src/main/resources/static/AddProduct.js` successfully.

A Maven build was not run because Maven is not installed in the execution environment. Live Spring Boot/PostgreSQL persistence was not tested.
