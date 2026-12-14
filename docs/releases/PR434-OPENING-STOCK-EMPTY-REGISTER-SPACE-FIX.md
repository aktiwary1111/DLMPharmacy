# PR434 — Opening Stock Empty Register Space Fix

## Root cause
The Opening Stock landing-page renderer generated enough blank placeholder table rows to fill the configured page size even when there were no entries. The register table also had `height: 100%`, causing those empty rows to stretch through the full available register workspace. This produced a large artificial blank gap below the table header and made the empty register look broken.

## Changes
- Replaced the generated page-size blank placeholder rows with one explicit empty-state row (`No opening stock entries found.` or `No entries on this page.`).
- Changed the existing register table height declaration from `100%` to `auto`; the surrounding table viewport continues to own the available workspace and scrolling.
- Replaced the now-unused `.os-empty-row` styling with the `.os-empty-state` styling.
- Updated cache-busting tokens in the three served index files.
- Kept Opening Stock CSS/JS frontend and backend static copies byte-identical.
- No `!important` declarations or appended corrective override blocks were introduced. Existing page-owned rules were edited in place.

## Files changed
- `frontend/OpeningStock/OpeningStock.js`
- `frontend/OpeningStock/OpeningStock.css`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.js`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.css`
- `frontend/index.html`
- `backend/src/main/resources/static/index.html`
- `backend/src/main/resources/static/frontend/index.html`

## Verification
- Node syntax check: passed for both frontend and backend Opening Stock JavaScript copies.
- Frontend/backend JS parity: passed.
- Frontend/backend CSS parity: passed.
- `!important` scan in Opening Stock CSS: zero matches.
- Removed empty-placeholder implementation scan: zero matches for the old placeholder class/variable.
- Cache-busting token check: passed for all three index files.
- ZIP integrity: verified after packaging.

## Scope and limitations
Only Opening Stock page assets and their CSS/JS cache-busting references were changed. No database, API, or other page files were changed. Live application/browser rendering, Maven, and database tests were not run in this environment.
