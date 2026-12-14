# PR414 — Restore Register GST Doctor-Form Parity and Cancel/Back Navigation

## Root cause
The latest PR413 Business Profile restoration archive contained stale GST JavaScript/CSS and stale GST cache-busting tokens. The browser could therefore load an older Register GST form even though the approved PR412 form implementation and PR413 Cancel/Back fix existed in earlier archives.

## Repair
- Restored `GSTRegistrations.css` from the approved PR412 Doctor-form parity source.
- Restored `GSTRegistrations.js` from the subsequent PR413 Cancel/Back landing-page reinitialization fix.
- Updated the GST CSS and JS cache token in both frontend and Spring Boot static `index.html` files to `PR414-GST-DOCTOR-PARITY-CANCEL-REINIT`.
- Preserved the PR411 Business Profile JS/CSS exactly and retained the approved PR413 Branch changes.

## Register GST behaviour and appearance
- Register GST title uses the Doctor-style page header; the redundant `GST registration details` subtitle is hidden.
- No home icon is displayed beside the page title.
- Section heading is `GST Information`.
- The Doctor-style label, input, section-header and action-row typography/colour styling is applied.
- All six GST fields are retained: GSTIN, State Code, State Name, Registration Type, Effective From, and Principal Place of Business.
- Back to GST Registration List, Cancel, and Save Registration remain available.
- Both Cancel and Back call the canonical `open()` initializer so the landing-page `v091` state, API retrieval, table and pagination are restored.

## GST contract preserved
Existing GST API route, payload keys, field validation and save behaviour are retained. No backend controller, service, database schema or migration changes were made.

## Files changed for the GST repair
1. `frontend/GSTRegistrations/GSTRegistrations.js`
2. `frontend/GSTRegistrations/GSTRegistrations.css`
3. `backend/src/main/resources/static/GSTRegistrations/GSTRegistrations.js`
4. `backend/src/main/resources/static/GSTRegistrations/GSTRegistrations.css`
5. `frontend/index.html` — GST CSS/JS cache tokens only
6. `backend/src/main/resources/static/index.html` — GST CSS/JS cache tokens only

The archive also retains the separately approved PR411 Business Profile restoration and PR413 Branch work; those are not new GST changes.

## Verification
- PASS — `node --check` on frontend and backend GST JavaScript.
- PASS — Frontend/backend GST JavaScript byte-identical.
- PASS — Frontend/backend GST CSS byte-identical.
- PASS — Frontend/backend `index.html` byte-identical.
- PASS — Both index files reference the PR414 cache token for GST CSS and JS.
- PASS — GST form has six fields and `GST Information` section title.
- PASS — GST form title has no visible subtitle or home icon.
- PASS — Desktop Chromium workflow at 1918 × 885: form/action row visible; no horizontal overflow.
- PASS — Mobile Chromium workflow at 390 × 844: one-column field layout; no horizontal overflow.
- PASS — Cancel returns to GST landing list with table header and pagination.
- PASS — Back to GST Registration List returns to GST landing list with table header and pagination.
- PASS — Browser API was mocked; this verifies client-side behaviour only.
- PASS — ZIP integrity check; no duplicate archive paths.
- PASS — PR411 Business Profile JS/CSS match the approved PR411 archive byte-for-byte.
- PASS — PR414 GST JS matches the PR413 Cancel/Back fix; PR414 GST CSS matches approved PR412 CSS.

Desktop and mobile browser evidence is in `qa/evidence/pr414/`.

## Not run / limitations
- Maven/Spring Boot build: NOT RUN.
- Live PostgreSQL persistence/API integration: NOT RUN.
- Full integration test against a running DLM Pharmacy deployment: NOT RUN.

This is a source and browser-verified UI/navigation repair candidate, not a claim of live backend/database verification.
