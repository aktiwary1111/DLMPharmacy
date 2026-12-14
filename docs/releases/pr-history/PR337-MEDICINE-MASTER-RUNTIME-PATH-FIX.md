# PR337 — Medicine Master Runtime Path Fix

## Forensic root cause

The served `index.html` loads both `Pharmacy.js` and `MasterLanding.js`. The Medicine Master landing page is rendered by `MasterLanding.js`, and its `#masterAdd` click handler previously called a second, legacy local `medicineForm()` implementation. That legacy implementation generated the old single-column Add Medicine form visible in the user's screenshots. The newer five-section catalogue editor existed in `Pharmacy.js` but was not the function called by the active Medicine Master button.

The earlier JavaScript/CSS mirror synchronization did not correct this event-handler path. This release corrects the actual handler and removes the unused duplicate legacy form renderer.

## Changes

- `MasterLanding.js` now calls `window.pharmacyProductForm()` for Medicine Master Add.
- `Pharmacy.js` exposes the catalogue editor through `window.pharmacyProductForm`.
- The editor starts as a clean page, with a Back to Medicine Master action.
- Cancel and successful save return to Medicine Master instead of leaving an empty editor shell.
- The editor uses five sections: Basic Information; Composition & Specifications; Tax & Regulatory Details; Inventory & Storage; Additional Information.
- Controlled-value fields use dropdowns: product category/type, sub-category, dosage form, route, purchase unit, base stock unit, GST rate/treatment, drug schedule and storage condition.
- Medicine-specific fields appear when Product category is set to Medicine.
- Required controls are enforced for SKU, product name, manufacturer, pack description, product category, product type and base stock unit.
- The editor scrolls internally so sections 4/5 and Save/Cancel remain reachable in the fixed application shell.
- Runtime and frontend mirror copies of `Pharmacy.js`, `MasterLanding.js`, `Pharmacy.css` and `index.html` are synchronized.

## Browser verification

Executed Chromium/Playwright against the exact packaged static assets, with a mocked API (no live database writes):

- Navigated to Medicine Master and clicked the actual `#masterAdd` button.
- Confirmed the new five-section product editor opens; legacy exact title `Add Medicine` is absent.
- Confirmed 11 dropdown controls render.
- Selected Medicine and confirmed medicine-only fields become visible.
- Scrolled to the bottom and confirmed sections 4 and 5 plus Save product are visible.
- Filled required fields and submitted; verified a `POST /api/v1/pharmacy/medicines` request was issued.
- Confirmed no browser JavaScript errors.
- Checked document horizontal overflow at 1366×768 and 1920×1080; none detected.

## Validation limits

The browser test used a mocked API and therefore validates the real frontend route, event handler, rendering, scrolling and submit request only. It does not validate PostgreSQL persistence or a live Spring Boot integration. Maven is not installed in the build environment, so a Maven compile/test and live DB migration were not run.
