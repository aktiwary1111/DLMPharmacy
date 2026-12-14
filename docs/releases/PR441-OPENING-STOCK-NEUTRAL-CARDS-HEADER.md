# PR441 — Opening Stock Neutral Summary Cards and Header Consistency

## Scope
- Removed the blue, green and cream background fills from Draft entries, Posted entries and Posted units. All three summary cards now use a white background and consistent neutral borders.
- Kept the summary strip at 44px on desktop and mobile; mobile layout still stacks the cards.
- Kept the Opening Stock page-title header strip fixed at 36px with its existing bold 18px heading.
- Set the page canvas background to white so no pale tinted gutter remains around the white register workspace.
- Updated the Opening Stock stylesheet cache key in all three served `index.html` copies from the PR435 key to the PR441 key. This ensures browsers request the new CSS rather than reusing the older cached stylesheet, which explains why the previous visual changes were not appearing consistently.
- Preserved the register width, table layout, six columns, toolbar alignment, pagination, and all JavaScript/API/database behavior.

## Files changed
1. `frontend/OpeningStock/OpeningStock.css`
2. `backend/src/main/resources/static/OpeningStock/OpeningStock.css`
3. `frontend/index.html`
4. `backend/src/main/resources/static/index.html`
5. `backend/src/main/resources/static/frontend/index.html`

## Verification
- Frontend/backend Opening Stock CSS files are byte-identical.
- All three served index files use the same PR441 cache-busting stylesheet key.
- CSS parsed successfully with tinycss2; no parse errors.
- No `!important` declarations were introduced.
- No appended corrective override block was added; original Opening Stock rules were edited directly.
- ZIP archive integrity checked after packaging.

## Not changed / not claimed
- No JavaScript, Java, API, database migration, or business logic changed.
- No Maven build or live database test was required or run for this CSS/index-only change.
