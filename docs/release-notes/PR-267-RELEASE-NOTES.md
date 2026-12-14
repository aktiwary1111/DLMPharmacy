# PR-267 — Patients filter popover and pagination stability

## Baseline

Built from `DLMClinicFlow-V2-PR266-PATIENT-COLUMN-FILTER-OVERLAY-20261014.zip`.

## Fixes

1. Replaced the full-width column-filter strip with a rectangular, column-anchored popover.
2. Added explicit Clear and teal Apply actions. Edits remain draft values until Apply; Clear removes only the selected column's active filter.
3. Preserved the existing two-character type-ahead threshold and removed the automatic delayed API reload that destroyed the suggestion list while a user was choosing a result.
4. Suggestion selection fills the draft value and leaves the panel open. Enter selects the first visible suggestion or applies the draft when there is no suggestion list.
5. Consolidated the final Patients-local table overflow/pagination declarations so the record region uses the reserved workspace and the pager remains a sibling row.
6. Kept `frontend/ApplicationLayout.css` unchanged.
7. Synchronized Patients JavaScript and CSS with the Spring Boot runtime copies.

## Validation status

- `node --check frontend/Patients.js`: passed.
- Frontend/runtime Patients.js parity: passed.
- Frontend/runtime Patients.css parity: passed.
- Frontend/runtime `index.html` cache-key parity: passed.
- ZIP internal root: `pr267project/`.
- Maven build and live browser/database regression tests: not run in this environment; must be completed locally before release sign-off.
