# PR380 — Reports Module UX and Filter Drawer Stabilisation

## Scope
- Continue from the supplied PR379 archive and retain the standalone Reports module introduced in PR377.
- Stabilise the GST Sales Register's More Filters panel as a viewport-anchored right-side drawer so it does not become constrained or misplaced by the report workspace layout.
- Add a dedicated dimmed backdrop, close-on-backdrop, Escape-key close, focus return to the More Filters control, and sticky drawer header/actions.
- Keep report data read-only and preserve existing API contracts, report catalogue, filtering semantics, and CSV/XLS export behaviour.
- Keep frontend and Spring Boot static-resource copies of Reports.js and Reports.css byte-identical.

## Architecture
- `frontend/Reports/Reports.js` remains the sole owner of report catalogue state, API reads, rendering, filtering and exports.
- `frontend/Reports/Reports.css` remains the sole owner of Reports page styling.
- No other page module is imported or called. The router continues to call only `DLMReports.openLanding()`.
- No database schema or backend API changes are included.

## Verification
- `node --check frontend/Reports/Reports.js` — passed.
- `python qa/pr377-reports-module-contract.py` — 14/14 passed, including module isolation and frontend/backend static parity.
- Additional PR380 contract checks — run as part of packaging.
- Full Maven/Spring Boot/PostgreSQL end-to-end verification is not claimed by this change.

## Limitations retained
- Reports marked `Setup` remain explicitly unavailable until their source data/calculation is implemented.
- GST portal filing JSON, GSTR-3B filing output, accounting P&L/trial balance and other previously documented setup-required reports remain unavailable; no filing-ready or CA-validated output is claimed.
