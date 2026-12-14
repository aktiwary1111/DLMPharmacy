# PR432 — Opening Stock cache repair and cleanup audit

## Root cause confirmed

PR431 already contained the intended CSS dimensions (36px page header and 50px summary cards), but the three application entry-point HTML files still referenced the Opening Stock JavaScript and CSS using the old `PR376-OPENING-STOCK` query strings. The browser therefore continued requesting the old asset URLs; the runtime stylesheet URL rewrite inside OpeningStock.js could not reliably repair the stale JavaScript request that had to execute first.

## Corrections

- Updated only the Opening Stock stylesheet and script URL version strings in the three entry points: `frontend/index.html`, `backend/src/main/resources/static/index.html`, and `backend/src/main/resources/static/frontend/index.html`.
- New asset version: `PR432-OPENING-STOCK-36PX-50PX`.
- Removed the ineffective JavaScript code that attempted to rewrite the stylesheet URL after the page script had already loaded.
- Removed the unused second parameter from the Opening Stock page-header helper and updated its call sites.
- Kept the existing 36px header and 50px KPI card CSS declarations unchanged because they were already correct in PR431.

## Cleanup / unused-file audit

- `frontend/OpeningStock/` contains only `OpeningStock.js` and `OpeningStock.css`.
- `backend/src/main/resources/static/OpeningStock/` contains only the matching `OpeningStock.js` and `OpeningStock.css` copies.
- No orphaned or unused Opening Stock files were found; no file was deleted.
- The `.io-modal` styles remain in OpeningStock.css because `BlockedStock.js` actively uses those classes. Removing them here without relocating them would break Blocked Stock. The `DLM-Pharmacy-Product-Master-and-Opening-Stock-Template.xlsx` workbook is retained as a project template, not an orphaned Opening Stock asset.

## Scope

Five existing files changed: the two mirrored Opening Stock JavaScript files and three application entry-point files. The entry-point edits are limited to the Opening Stock asset URL query strings; no other route, page, API, database, or business logic was changed. The two Opening Stock CSS files are unchanged from PR431 and remain byte-identical.

## Verification

- Node syntax check: both Opening Stock JavaScript copies passed.
- Frontend/backend Opening Stock JS parity: passed.
- Frontend/backend Opening Stock CSS parity: passed.
- Cache-busted Opening Stock JS and CSS references: present in all 3 entry points; old PR376 Opening Stock references absent.
- Static contract check for 36px header and 50px summary-card dimensions: passed.
- CSS brace balance: passed.
- ZIP integrity: verified after packaging.

## Not claimed

A live application/browser session and PostgreSQL-backed workflow were not run in this environment. The CSS dimensions and asset-loader references are verified statically; the user's browser must load the new `PR432-OPENING-STOCK-36PX-50PX` URLs for the rendered result to be confirmed live.
