# PR454 — Opening Stock and Block Stock Register-Style Form UI

## Approval and source lineage
- User approved the PR454 full-page Opening Stock and Block Stock visual previews before implementation.
- Cumulative base: `DLM-Pharmacy-PR453-Stock-Alerts-Pagination-Visual-Parity.zip`.
- Scope: New Opening Stock form and Block Stock form visual consistency with the approved Register Customer / Register Doctor visual direction.

## Implementation summary
Both forms now use the approved form-page appearance: full-width page title row, outlined Back action, rounded section cards with pale-blue section headers and teal section icons, consistent labels and outlined controls, and a fixed bottom action row. The implementation follows the approved full-page PR454 previews.

### Opening Stock
- `New Opening Stock` page header with outlined Back action.
- `Opening Information` section containing Opening Date and Remarks.
- `Batch Details` section with Add Batch, existing product/batch/expiry/quantity/rate/MRP/rack fields and Remove Batch.
- Save Draft action remains right-aligned in the bottom action row.
- Existing add/remove line handling, validation and POST payload retained.

### Block Stock
- `Block Stock` page header with outlined Back action.
- `Block Details` section with Product / Batch, Quantity, Reason and Remarks.
- Confirm Block action remains right-aligned in the bottom action row.
- Existing validation and POST payload retained.
- Existing release/disposal modal workflow retained; its page-owned modal presentation remains available in the Blocked Stock stylesheet.

## Architecture and ownership
Exactly eight existing application files were modified:
1. `source/frontend/OpeningStock/OpeningStock.js`
2. `source/frontend/OpeningStock/OpeningStock.css`
3. `source/frontend/BlockedStock/BlockedStock.js`
4. `source/frontend/BlockedStock/BlockedStock.css`
5. `source/backend/src/main/resources/static/OpeningStock/OpeningStock.js`
6. `source/backend/src/main/resources/static/OpeningStock/OpeningStock.css`
7. `source/backend/src/main/resources/static/BlockedStock/BlockedStock.js`
8. `source/backend/src/main/resources/static/BlockedStock/BlockedStock.css`

Each page retains its own JavaScript and CSS. The new form markup uses page-specific `os-*` and `bs-*` selectors. Neither page imports or calls Register Customer, Register Doctor, or the other stock page's internal functions. No shared page stylesheet or shared page-specific state was introduced. Frontend/backend copies are byte-identical.

## Explicitly unchanged
- Register Customer and Register Doctor source files.
- Inventory, Stock Alerts, Purchases, Billing and all other module source files.
- Opening Stock and Block Stock API endpoints, request payload shapes, and database contracts.
- Existing Opening Stock review/post flow and Block Stock release/disposal workflow.
- No database migration or backend Java source changes.
- No application index/cache-version change.

## Exact source diff against PR453
| File | Added | Deleted |
|---|---:|---:|
| Frontend `OpeningStock.css` | 31 | 19 |
| Frontend `OpeningStock.js` | 36 | 1 |
| Frontend `BlockedStock.css` | 31 | 11 |
| Frontend `BlockedStock.js` | 19 | 1 |
| Backend mirror of the four files | 117 | 32 |
| **Total across 8 files** | **234** | **64** |

## Validation
### Browser validation
Chromium executed the actual Opening Stock and Blocked Stock page JavaScript and CSS with the repository's shared application shell styles. API responses were controlled fixtures; no live backend was used.

- Opening Stock: 4/4 viewport runs passed.
- Blocked Stock: 4/4 viewport runs passed.
- Combined browser runs: 8/8 passed.
- Browser JavaScript runtime errors: 0.
- Opening Stock interactions: Add Batch, remove batch, field entry, Save Draft POST payload and transition to review page exercised.
- Block Stock interactions: batch selection, quantity, reason, remarks form fields and Confirm Block POST payload exercised.
- Tested viewports: 1800×900, 1366×768, 768×1024 and 480×900.
- At all tested sizes, page content stayed within the viewport width and the bottom action row remained inside the page frame.

### Static and source checks
- PR454 static contract: 15/15 passed.
- JavaScript syntax: OpeningStock.js passed; BlockedStock.js passed.
- Frontend/backend JS parity: passed for both pages.
- Frontend/backend CSS parity: passed for both pages.
- No cross-page JS dependency: passed for both pages.
- Page-owned CSS isolation: passed for both pages.
- ZIP integrity: verified after packaging.

## Evidence
- `source/qa/pr454/evidence/PR454-OpeningStock-Desktop.png`
- `source/qa/pr454/evidence/PR454-OpeningStock-Mobile.png`
- `source/qa/pr454/evidence/PR454-BlockedStock-Desktop.png`
- `source/qa/pr454/evidence/PR454-BlockedStock-Mobile.png`
- `source/qa/pr454/evidence/RegisterDoctor-Visual-Reference.png`
- `source/qa/pr454/browser-results.json`
- `source/qa/pr454/run-browser-validation.py`
- `source/qa/pr454/pr454-static-contract.py`

## Limitations
Browser validation used the real page JavaScript and CSS in a reconstructed shell with controlled fixture responses. Live Spring Boot/PostgreSQL integration, real database persistence and authenticated end-to-end workflows were not tested in this environment.
