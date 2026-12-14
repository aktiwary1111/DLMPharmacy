# PR312 — Customer duplicate messaging, filter icon and actions

## Scope
Based on DLM Pharmacy PR309 v24, continuing from PR311.

## Changes
- Customer duplicate conflicts now return an explicit field-specific message from the API exception handler. The customer duplicate rule reports Full Name, Mobile Number and Email when those fields are the matching combination; it no longer substitutes the generic 409 conflict text.
- The customer-list column filter control now renders an SVG funnel icon instead of the old triangle glyph. Its existing filter panel and Apply/Clear behaviour remain in place.
- Added an Action column to Customer List with View and Edit actions.
- View opens a read-only customer detail dialog. Edit opens the customer form with existing values populated.
- Added `PUT /api/v1/pharmacy/customers/{id}` for customer updates, including validation and duplicate checks that exclude the current record.
- Updated asset version query strings and synchronized frontend mirrors to prevent stale browser assets.

## Validation
- `node --check` passed for Pharmacy.js and MasterLanding.js.
- Existing `scripts/test-pr310-duplicate-navigation-filter.js` passed.
- Java compilation, live PostgreSQL testing and browser end-to-end testing remain to be run in the target environment.
