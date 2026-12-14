# PR-266 — Patients column-filter interaction and workspace

## Changes
- Patients filters are now opened on demand by clicking a column label instead of permanently displaying a full filter row.
- Filter types remain column-specific: text/type-ahead, select lists, age input, branch select, and date ranges.
- Existing type-ahead behavior remains at a minimum of 2 characters.
- The filter panel overlays the table-head workspace and does not add a row to the record/pagination grid.
- Patients CSS/JS runtime copies are synchronized with their frontend source copies.
- Cache keys are updated in both frontend and runtime index files.
- `ApplicationLayout.css` is unchanged.

## Files changed
- `frontend/Patients.js`
- `frontend/Patients.css`
- `backend/src/main/resources/static/Patients.js`
- `backend/src/main/resources/static/Patients.css`
- `frontend/index.html`
- `backend/src/main/resources/static/index.html`
- `docs/UNIVERSAL-UI-RULES-MANUAL.md`
- `docs/PR-266-RELEASE-NOTES.md`
- `docs/PR-266-IMPLEMENTATION-REPORT.md`
- `docs/PR-266-CHANGED-FILES-SHA256.txt`

## Verification
- `node --check frontend/Patients.js`: passed.
- Frontend/runtime Patients.js byte parity: passed.
- Frontend/runtime Patients.css byte parity: passed.
- Frontend/runtime index cache-key parity: checked.
- Live browser and Maven verification were not run in this environment.
