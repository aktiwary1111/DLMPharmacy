# PR451 — Opening Stock Runtime and Stock Alerts Pagination Fix

## Status
Implemented following explicit user approval of the PR451 proposal. Cumulative source is based on `DLM-Pharmacy-PR450-Opening-Blocked-Stock-Inventory-Style-Registers.zip`.

## Approved scope implemented
1. Fix the Opening Stock `sizeRows is not defined` browser error.
2. Fix Stock Alerts pagination so the record summary and page controls occupy one horizontal row and remain fully above the application footer.
3. Remove the unrequested fourth KPI from Opening Stock and Blocked Stock, restoring each page to its original three-card design.

## Code-level changes

### Opening Stock
- `OpeningStock.js`: removed the duplicate `window.addEventListener('resize', sizeRows, ...)` and matching cleanup from `opening()`. `sizeRows` is locally declared inside `registerTable()`; the valid resize listener and cleanup remain there. This resolves the out-of-scope `ReferenceError` without changing register or form behaviour.
- `OpeningStock.css`: changed the KPI grid from four equal columns to three and removed fourth-card styling. Existing three KPI labels/values remain: Draft entries, Posted entries, Posted units.

### Blocked Stock
- `BlockedStock.js`: removed the unrequested fourth KPI markup (`Total block records`). Existing three metrics remain: Blocked units remaining, Open block records, Partially released.
- `BlockedStock.css`: changed the KPI grid from four equal columns to three and removed fourth-card-specific styling. Existing register, Block Stock, Release and Dispose workflows are unchanged.
- The audit confirmed Blocked Stock did not contain the out-of-scope `sizeRows` call; no runtime-scope correction was needed there.

### Stock Alerts
- `StockAlerts.css`: updated the original `.landing-pagination` rule to `display:flex`, `align-items:center`, `justify-content:space-between`, with a 10px gap, `min-width:0`, and `white-space:nowrap`. Existing narrow-screen wrapping rule remains. No Stock Alerts JavaScript or data/API behaviour changed.

### Cache versions and mirrored resources
- Updated only the relevant cache-version strings in frontend and backend `index.html` files.
- Mirrored the affected JS/CSS assets into the backend static-resource tree. Frontend/backend copies are byte-identical.

## Files modified against PR450
12 existing source files:
- `frontend/index.html`
- `frontend/OpeningStock/OpeningStock.js`
- `frontend/OpeningStock/OpeningStock.css`
- `frontend/BlockedStock/BlockedStock.js`
- `frontend/BlockedStock/BlockedStock.css`
- `frontend/StockAlerts/StockAlerts.css`
- `backend/src/main/resources/static/index.html`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.js`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.css`
- `backend/src/main/resources/static/BlockedStock/BlockedStock.js`
- `backend/src/main/resources/static/BlockedStock/BlockedStock.css`
- `backend/src/main/resources/static/StockAlerts/StockAlerts.css`

Exact unified-diff counts against PR450: **22 additions / 30 deletions** across these 12 files.

| File | Added | Deleted |
|---|---:|---:|
| `frontend/index.html` | 3 | 3 |
| `frontend/OpeningStock/OpeningStock.css` | 2 | 4 |
| `frontend/OpeningStock/OpeningStock.js` | 2 | 2 |
| `frontend/BlockedStock/BlockedStock.css` | 2 | 4 |
| `frontend/BlockedStock/BlockedStock.js` | 1 | 1 |
| `frontend/StockAlerts/StockAlerts.css` | 1 | 1 |
| `backend/src/main/resources/static/index.html` | 3 | 3 |
| Backend mirrored Opening Stock CSS/JS | 4 | 6 |
| Backend mirrored Blocked Stock CSS/JS | 3 | 5 |
| Backend mirrored Stock Alerts CSS | 1 | 1 |
| **Total** | **22** | **30** |

## Validation results
- PR451 static contract: **19/19 passed**.
- Existing PR450 register contract: **14/14 passed**.
- `node --check`: OpeningStock.js, BlockedStock.js and StockAlerts.js passed.
- Chromium browser regression: Opening Stock and Blocked Stock rendered with three KPI cards and no page errors.
- Stock Alerts pagination tested at 1800×826, 1366×768, 1024×768, 768×1024 and 480×900. At all five viewports, record summary and controls share one row and pagination bottom is at or above footer top.
- Browser page errors: **0**.
- Frontend/backend JS/CSS parity: passed for all affected assets.
- ZIP integrity: verified.

Browser tests use controlled API fixtures. Live Spring Boot/PostgreSQL integration was not run.

## Evidence
- `qa/evidence/PR451-OpeningStock-Runtime-Fix.png`
- `qa/evidence/PR451-BlockedStock-Three-Cards.png`
- `qa/evidence/PR451-StockAlerts-Pagination.png`
- `qa/evidence/PR451-browser-results.json`
- `qa/pr451-runtime-pagination-regression.py`
- `qa/pr451-fix-contract.py`
