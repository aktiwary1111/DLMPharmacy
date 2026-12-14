# PR338 — Medicine Master Active Route Fix

## Root cause

The PR335 and PR336 Medicine Master Add button was wired in `MasterLanding.js` to a local `medicineForm()` renderer. That renderer created the old single-column `Add Medicine` form using `.patient-field` / `.patient-control`. It bypassed the newer catalogue editor implemented in `Pharmacy.js`.

The PR337 Runtime Parity Forensic Fix did not actually change that click handler: its `MasterLanding.js` still contained `else medicineForm()` and retained the duplicate legacy renderer. Therefore the PR337 parity package could still display the exact old screen in the supplied screenshots.

The later PR337 Runtime Path Fix changed the handler to call `window.pharmacyProductForm()` and removed the duplicate legacy renderer. PR338 takes that corrected route as its baseline, adds an unambiguous build marker, updates cache-busting versions, and keeps frontend and Spring Boot static assets synchronized.

## Expected Medicine Master UI

The active Add button opens **Add product**, not **Add Medicine**, with five sections:
1. Basic Information
2. Composition & Specifications
3. Tax & Regulatory Details
4. Inventory & Storage
5. Additional Information

The form has controlled dropdowns for product category/type, sub-category, dosage form, route, purchase unit, base stock unit, GST rate/treatment, drug schedule and storage condition. MRP, PTR, purchase rate and batch expiry remain purchase/batch/inventory values, not Medicine Master identity fields.

## Runtime routing contract

- `MasterLanding.js` owns the landing page and calls `window.pharmacyProductForm()` for Add Medicine.
- `Pharmacy.js` owns the canonical product editor and exports `window.pharmacyProductForm`.
- No second local `medicineForm()` renderer is retained in `MasterLanding.js`.
- The build marker is `PR338-MEDICINE-MASTER-ACTIVE-ROUTE-FIX`.
- `frontend/` mirrors the corresponding `backend/src/main/resources/static/` assets byte-for-byte.

## Verification performed

Playwright Chromium test against the exact packaged HTML/CSS/JS assets, with API calls mocked (no live database writes):
- Clicked the real Medicine Master navigation and Add button.
- Confirmed the five expected section headings and absence of the legacy `Add Medicine` heading.
- Confirmed controlled dropdowns render and Medicine-specific fields appear after selecting Medicine.
- Scrolled to the bottom and confirmed sections 4/5 and Save product are visible.
- Filled required fields and confirmed a `POST /api/v1/pharmacy/medicines` request was issued to the mock API.
- Confirmed no browser JavaScript errors.
- Confirmed no horizontal document overflow at 1366×768 and 1920×1080.
- Confirmed frontend/backend mirror files are identical and JavaScript syntax checks pass.

## Explicit limits

This is a browser test of the packaged frontend with a mocked API. It does not prove that a user's already-running localhost process is using this ZIP, and it does not validate live PostgreSQL persistence, Maven compilation, or a production deployment. To use the corrected route locally, the application must be rebuilt/restarted from this release rather than continuing to run an older extracted directory or JAR.
