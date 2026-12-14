# PR435 — Opening Stock White Register Body

## Approved visual requirement
The empty register workspace must remain solid white from the register table header through the area immediately above the pagination bar. The pagination remains at the bottom of the register panel.

## Changes
- Updated the existing Opening Stock register panel, table-area, and table-wrapper background declarations in place to explicitly use `background-color: #fff`.
- Kept the register toolbar alignment from the approved preview: title and entry count on the left; search, Clear filters, and Columns on the right, on the same row beneath the summary cards.
- Preserved the 36 px page header and 50 px summary cards.
- Kept the compact empty-state row and bottom-anchored pagination.
- Updated the stylesheet cache token in all served index files.
- Frontend and backend static Opening Stock CSS/JS remain byte-identical.
- No `!important` declarations or appended corrective override blocks were introduced. Existing declarations were edited in place.

## Files changed
- `frontend/OpeningStock/OpeningStock.css`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.css`
- `frontend/index.html`
- `backend/src/main/resources/static/index.html`
- `backend/src/main/resources/static/frontend/index.html`
- `docs/releases/PR435-OPENING-STOCK-WHITE-REGISTER-BODY.md`

## Verification
- CSS parity: passed.
- Opening Stock JavaScript parity: passed (unchanged).
- JavaScript syntax: passed for both Opening Stock copies (unchanged).
- No `!important` declarations in Opening Stock CSS: passed.
- Cache token parity across all three served index files: passed.
- ZIP integrity: verified after packaging.

## Limitations
No live application/browser session, Maven build, or database test was run. The approved preview is a static layout preview, not a live application capture.
