# PR450 — Opening Stock and Blocked Stock Inventory-Style Registers

## Scope

Rebuilt the Opening Stock and Blocked Stock landing/register pages using the same page structure and interaction pattern as the approved Inventory page. Each module retains its own page-owned JavaScript and CSS. Only module-specific labels, columns, API data mapping, KPI calculations and row actions differ.

The former landing-page implementations were replaced. The existing next-step workflows/forms were retained:

- Opening Stock: New Entry form, batch-line entry, Save Draft, Review, detail view and Confirm & Post flow.
- Blocked Stock: Block Stock form, Release action, Dispose action and their confirmation/validation flows.

## UI and behavior

Both registers now use the Inventory-style shell:

- Four KPI cards across the top.
- A register title and record count in the toolbar.
- Global search, Clear filters and Columns controls.
- Per-column filter and sort controls.
- Configurable visible columns.
- 10 / 15 / 20 page-size choices, defaulting to 10.
- Pagination anchored at the bottom of the register workspace.
- Inventory-style proportional table columns and dynamic row-height sizing.
- Responsive layout tested at desktop, tablet and mobile viewport sizes.

Opening Stock columns: Entry No., Opening date, Batch lines, Units, Status and Action.

Blocked Stock columns: Block No., Product, Batch, Blocked, Released, Disposed, Remaining, Reason, Status and Action.

## Files changed

Frontend:
- `frontend/index.html` — cache-busting versions updated for the two page JS/CSS assets.
- `frontend/OpeningStock/OpeningStock.js`
- `frontend/OpeningStock/OpeningStock.css`
- `frontend/BlockedStock/BlockedStock.js`
- `frontend/BlockedStock/BlockedStock.css`

Backend static-resource mirrors:
- `backend/src/main/resources/static/index.html`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.js`
- `backend/src/main/resources/static/OpeningStock/OpeningStock.css`
- `backend/src/main/resources/static/BlockedStock/BlockedStock.js`
- `backend/src/main/resources/static/BlockedStock/BlockedStock.css`

QA/evidence:
- `qa/pr450-stock-register-contract.py`
- `verification/pr450/run-browser-validation.py`
- `verification/pr450/browser-results.json`
- `verification/pr450/OpeningStock-PR450.png`
- `verification/pr450/BlockedStock-PR450.png`

## Exact source diff counts

Compared with PR449, across the ten changed frontend/backend mirrored source files:

- Added: 844 lines
- Deleted: 142 lines
- Frontend and backend copies are identical for both modules' JS and CSS, and for `index.html`.

Per frontend source file:

| File | Added | Deleted |
|---|---:|---:|
| `frontend/index.html` | 2 | 2 |
| `frontend/OpeningStock/OpeningStock.js` | 24 | 2 |
| `frontend/OpeningStock/OpeningStock.css` | 181 | 47 |
| `frontend/BlockedStock/BlockedStock.js` | 24 | 4 |
| `frontend/BlockedStock/BlockedStock.css` | 191 | 16 |

Backend mirror repeats the same line counts.

## Validation performed

- `node --check` — OpeningStock.js passed.
- `node --check` — BlockedStock.js passed.
- `qa/pr450-stock-register-contract.py` — 14/14 checks passed.
- Frontend/backend JS parity — passed for both modules.
- Frontend/backend CSS parity — passed for both modules.
- Frontend/backend index.html parity — passed.
- Chromium browser validation — 10 viewport/module runs passed: 1774×889, 1366×768, 1024×768, 768×1024 and 480×900 for each module.
- Browser checks covered KPI rendering, register rendering, global search, clear filters, per-column filtering, sorting, column visibility, and access to the retained New Entry / Block Stock forms, including the Blocked Stock release/disposal confirmation dialog. The opening-stock draft form, review/post detail screen, block-stock entry form and release/disposal dialog were checked for continued availability.
- ZIP archive integrity check performed after packaging.

Browser tests used controlled API fixtures. Live Spring Boot, PostgreSQL persistence and end-to-end posting/release/disposal API transactions were not run in this environment.

## Architecture and regression notes

- No page calls another page's internal functions.
- Opening Stock and Blocked Stock retain independent JS/CSS and module-specific API mappings.
- Existing form and transaction workflow functions were retained rather than moved into shared code.
- No backend Java, SQL, API contract or database schema changes were made.
