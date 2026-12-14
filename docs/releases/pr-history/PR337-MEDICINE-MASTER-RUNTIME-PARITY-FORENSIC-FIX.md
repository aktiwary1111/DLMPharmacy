# PR337 — Medicine Master Runtime Parity and Forensic Fix

## Forensic finding

The PR336 package had two copies of `Pharmacy.js`:
- `backend/src/main/resources/static/Pharmacy.js` — served by the Spring Boot application.
- `frontend/Pharmacy.js` — source mirror.

These files were not identical. The frontend mirror still carried the PR335 UI build and legacy medicine editor, while the Spring Boot static-resource copy carried the PR336 product editor and dropdown improvements. This made the package ambiguous: a developer inspecting or copying the frontend mirror could reasonably believe the UI change was missing, while the packaged Spring Boot static resource contained the newer renderer.

The supplied screenshot shows the legacy single-column `Add Medicine` screen, not the newer `Add product` editor. It is therefore not evidence that the PR336 Spring Boot static asset was actually being served. The most likely explanation is that an older application process/JAR or a different project directory is running. The exact local process cannot be identified from a screenshot.

## PR337 changes

- Synchronized `frontend/Pharmacy.js` byte-for-byte from the Spring Boot static-resource copy.
- Kept `frontend/index.html` and `backend/src/main/resources/static/index.html` identical.
- Updated the build marker and cache-busting query strings to `PR337-MEDICINE-MASTER-RUNTIME-PARITY`.
- Kept `Pharmacy.css` copies byte-for-byte identical.
- Retained the PR336 Medicine Master editor: numbered sections, responsive field grid, category-dependent medicine/non-medicine fields, and controlled dropdowns for product category/type, sub-category, dosage form, route, purchase/base units, GST rate/treatment, drug schedule and storage condition.
- Kept free-text or numeric fields for product name, SKU, generic/salt, brand, manufacturer, marketer, strength, concentration, composition, pack description, barcode/GTIN, HSN, licence details and inventory thresholds.
- Did not move MRP/PTR/purchase rate into Medicine Master. Those are purchase/batch values and remain in Purchase Review/Goods Receipt and Inventory → Batches.

## Expected visible UI when PR337 is served

The editor heading must be `Add product` (not the old `Add Medicine`) and show these sections:
1. Basic Information
2. Composition & Specifications
3. Tax & Regulatory Details
4. Inventory & Storage
5. Additional Information

At desktop width, fields use a three-column grid; tablet uses two columns; narrow mobile uses one column. Medicine-only fields appear when Product category is Medicine; non-medicine-specific fields appear for other product categories.

## Runtime verification

After replacing the project, stop the previous Spring Boot process and start the application from this extracted PR337 project. Then verify in browser DevTools:

- Network document and assets contain `PR337-MEDICINE-MASTER-RUNTIME-PARITY`.
- Console logs `[DLM Pharmacy] UI build: PR337-MEDICINE-MASTER-RUNTIME-PARITY`.
- `document.querySelector('meta[name="dlm-build"]').content` returns `PR337-MEDICINE-MASTER-RUNTIME-PARITY`.
- `document.querySelector('form#medicineData')` exists after opening Add product.

If the screen still says `Add Medicine`, the browser is not receiving this PR337 build. Check the running Java process/JAR path and port 8081 rather than changing the form renderer again.

## Validation boundary

- JavaScript syntax check: required and run before packaging.
- Frontend/backend mirror equality: required and run before packaging.
- HTML index equality: required and run before packaging.
- ZIP integrity: required and run before packaging.
- Maven compile, PostgreSQL migration/startup and browser end-to-end tests: not run in this environment (Maven/PostgreSQL/browser runtime unavailable).
