# PR442 — Opening Stock Coloured Summary Cards and Header Edge Alignment

## Approved scope
- Restored the original pale blue, pale green, and pale cream backgrounds for Draft entries, Posted entries, and Posted units.
- Kept all three summary cards at 44px high.
- Kept the Opening Stock title header at 36px high with its bold 18px heading.
- Aligned the Opening Stock title header box outer edges exactly with the summary strip: both use `width: calc(100% - 40px)` and `margin: 0 20px`. The title header has a visible neutral border (top edge omitted) so its box boundary is clear.
- Preserved register width, toolbar, six table columns, white empty workspace, and pagination.
- Kept the PR442 cache-busting key consistent across all three served `index.html` copies.

## Files changed in PR442
1. `frontend/OpeningStock/OpeningStock.css` — restored the three card fills and aligned the page-title box to the summary-card edges.
2. `backend/src/main/resources/static/OpeningStock/OpeningStock.css` — identical mirrored stylesheet.

## Verification
- Frontend and backend Opening Stock CSS files are byte-identical.
- All three served index files use `PR442-OPENING-STOCK-COLORED-CARDS-ALIGNED-HEADER`.
- CSS parser reports no parse errors.
- No `!important` declarations or appended corrective override blocks.
- Archive integrity checked after packaging.

## Scope exclusions
- No JavaScript, Java, API, database, or business logic changes.
- No Maven build or live database test was run; this is a CSS-only change.
