# DLM Pharmacy v22 — Staff / Doctor Master UI alignment

## Scope
- Updated the actual Pharmacy `staffMaster()` and `doctorMaster()` routes in `frontend/Pharmacy.js` (and the Spring-served static copy).
- Staff Master and Doctor Master now use the same PR-309 Customers landing-page shell and table visual language.
- Added per-column funnel filters, sortable columns, column visibility, CSV export, clear-filters behaviour, and 10 / 15 / 20 row pagination.
- Kept the existing Pharmacy API routes and field mappings for staff and doctor records.
- Rebuilt Register Staff and Register Doctor as full-page registration forms using the same registration shell, section card, field grid, footer action bar and control styling as Register Customer. Field labels and payload property names remain specific to each master.
- Added a clickable funnel icon beside the existing Customers / Medicine Master column labels.
- Synchronized modified frontend files with `backend/src/main/resources/static` and updated asset cache versions.

## Validation performed
- `node --check` passed for modified JavaScript files.
- Static source assertions passed for both master API routes, form roots, column filter/sort/visibility, export and pagination options.
- Frontend and Spring-served copies of Pharmacy.js, Pharmacy.css, MasterLanding.js, Patients.css and index.html were byte-identical.
- Playwright Chromium DOM test passed for Staff Master list rendering, per-column filter interaction, Register Staff navigation, Doctor Master list rendering and Register Doctor navigation.
- No page JavaScript errors in the Playwright run.
- Horizontal overflow check passed at 90%, 100%, 110% and 125% CSS zoom-equivalent settings in the tested 1440×900 viewport.

## Not claimed
- No Maven build or live PostgreSQL integration test was run.
- Browser testing used mocked Pharmacy API responses; it did not validate production data, authorization, or server-side save operations.
- The responsive overflow check used a single desktop viewport with CSS zoom-equivalent scaling; it is not a complete device/browser matrix.
