# PR-268 — Patients forensic layout correction

Date: 2026-10-14
Baseline: PR-267

## Problems addressed
- Patient column headings collapsed into a cluster of sort arrows and the Actions label.
- The Patients page reserved an unused third grid area inherited from the shared landing-page shell, leaving the record workspace shorter than the available application workspace.
- Pagination was consequently positioned above the bottom of the available workspace, leaving excess blank space beneath it.

## Changes
- `frontend/Patients.js`: removed the multi-column inline grid assignment from the outer table-head wrapper. The inner `.v091-table-heading-row` remains the sole owner of the visible column grid.
- `frontend/Patients.css`: explicitly resets the Patients page and frame to their actual two-child grid structure; clears inherited named grid areas; establishes the record workspace rows; and consolidates the final ownership of table head, table area, table scroll and pager geometry.
- `backend/src/main/resources/static/Patients.js` and `Patients.css`: synchronized runtime assets.
- Both `index.html` files: updated Patients asset cache keys.
- `ApplicationLayout.css` remains unchanged.

## Preserved behavior
- Column-level filter panel and Clear/Apply actions.
- Existing two-character type-ahead threshold.
- Patient filtering/sorting, pagination sizes (10/15/20), and existing record actions.

## Validation
- JavaScript syntax check: to be recorded in PR-268 implementation report.
- Frontend/runtime byte parity: to be recorded in PR-268 implementation report.
- ZIP integrity and internal root: to be recorded in PR-268 implementation report.
- Maven build and live browser geometry/interaction checks are not claimed unless actually executed.
