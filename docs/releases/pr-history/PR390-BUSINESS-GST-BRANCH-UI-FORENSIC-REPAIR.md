# PR390 — Business Profile, GST Register and Branch Register UI Forensic Repair

## Findings from the supplied screenshots and source audit

1. Business Profile used an unrelated tall 22px heading and oversized card spacing; the form used a single free-text address and omitted address line 2, city, state, PIN and country. Its action bar was inside a scrolling form and did not occupy the application action-row slot. The old Cancel/Reset controls were absent.
2. GST Registration and Branch Management used basic table markup without the Suppliers landing-page shell. They lacked the compact fixed-height page header, dedicated search/tool row, fixed pagination footer, consistent row fitting, and working per-column filtering/sorting. Branch action cells were not constrained and caused the overlapping text shown in the supplied screenshot.
3. The three pages had their own JS/CSS files, but their page geometry did not implement the application's landing/registration layout contract.

## Changes made

- Business Profile now uses a compact 38px application page-header row, Doctor-registration-like section bands, four-column legal/address grids, and a separate pinned action row containing Cancel, Reset and Save.
- Registered address now captures Address Line 1, Address Line 2, City, State, PIN Code and Country. The API persists the split fields on `pharmacy_business_profile` and mirrors them to the hospital record. Legacy `registered_address` remains populated for compatibility.
- Added idempotent schema alterations for existing installations and the same columns to the fresh schema definition.
- GST Registration List and Branch List now use compact fixed-height page headers, search/toolbars, pagination, 10/15/20 page sizes, table row-height fitting, column sort and column filter actions, CSV export, and non-overlapping action cells.
- Frontend and Spring Boot static-resource JS/CSS copies are synchronized byte-for-byte.
- All page implementations remain independently owned; no imports/references to another page's internal JS/CSS were added.

## Verification performed

- `node --check` passed for BusinessProfile.js, GSTRegistrations.js and BranchManagement.js.
- Verified all six frontend/runtime static JS/CSS pairs are byte-identical.
- Verified the business-profile INSERT has 16 bind placeholders for its 16 non-timestamp values.
- Source review confirmed the business-profile API, schema and migration use the same address field names.

## Not represented as verified

- No live PostgreSQL write/read test or end-to-end application screenshot was completed in this repair pass. Do not treat this note as evidence of live database or full runtime verification.
