# PR335 — Medicine Master and Inventory Detail UI Forensic Repair

## Forensic findings from the unchanged-UI report

1. The active `index.html` in both the Spring Boot static-resource tree and the frontend mirror referenced `Pharmacy.css?v=PR331-DASHBOARD-PURCHASE-REVIEW`, while `Pharmacy.js` already referenced PR335. This allowed the browser to retain the old PR331 stylesheet while loading the newer script. Both CSS references are now cache-busted with the PR335 build token.
2. The screenshot still shows the legacy `Add Medicine` form (single-column fields and old labels). The PR335 source renderer instead creates the `Add product` form with numbered sections and `.field-grid` containers. Therefore the screenshot is not being rendered by the current PR335 source. The likely deployment explanation is an old Spring Boot JAR/process or a different project directory being served; source inspection alone cannot identify which process is running on the user's machine.
3. The backend static assets and frontend mirror were byte-for-byte identical before the cache-token correction. The issue was not caused by divergent copies.
4. The PR335 detail page and its medicine-specific stock-ledger endpoint are present in source. The Purchases, Sales and Purchase Returns tabs currently show the existing registers and are not product-filtered; they are deliberately not represented as product-specific history.

## Changes in this forensic pass

- Updated the Pharmacy CSS cache token in both index files to `PR335-INVENTORY-DETAIL-UI`.
- Added a `dlm-build` meta marker and `window.DLM_PHARMACY_BUILD` console marker so the served build can be identified during verification.
- Kept backend/static and frontend copies synchronized.
- Retained the responsive 3-column desktop / 2-column tablet / 1-column mobile Medicine Master editor.
- Retained the medicine detail tabs: Batches, Purchases, Purchase Returns, Sales, Stock Ledger and Additional Info.

## Expected UI after PR335 is actually served

### Medicine Master editor
- Title: **Add product** / **View / Edit product**.
- Five numbered sections: Basic Information; Composition & Specifications; Tax & Regulatory Details; Inventory & Storage; Additional Information.
- Desktop: three columns; tablet: two columns; narrow mobile: one column.
- Product category controls whether medicine-only and non-medicine-only fields are shown.
- The existing Save/Update request and validation flow are retained.

### Inventory product detail
- Product overview with manufacturer/brand, product identity, stock, MRP (only if supplied on the medicine record), GST, HSN and reorder level.
- Tabs for Batches, Purchases, Purchase Returns, Sales, Stock Ledger and Additional Info.
- Batch-level MRP remains visible on the Batches tab; it is not inferred from a product-level default.

## Deployment verification (required on the user's machine)

1. Stop the currently running DLM Pharmacy Spring Boot process.
2. From the extracted PR335 `backend` directory, run `mvn clean package -DskipTests`.
3. Start the newly built JAR from that same extracted PR335 folder (do not reuse an older JAR from another folder).
4. Open DevTools → Network and confirm the document loads `Pharmacy.css?v=PR335-INVENTORY-DETAIL-UI` and `Pharmacy.js?v=PR335-INVENTORY-DETAIL-UI`.
5. In DevTools Console, confirm `[DLM Pharmacy] UI build: PR335-INVENTORY-DETAIL-UI`; also inspect `document.querySelector('meta[name="dlm-build"]').content`.
6. Hard refresh once after restarting. If the build marker is absent or still PR331, the old process/JAR is still serving the page.

## Validation boundary

`node --check` is required for the JavaScript. ZIP integrity and source-copy hashes are checked before packaging. Maven compilation, PostgreSQL migration/startup and browser end-to-end tests must be run in an environment with the project's Java/Maven/PostgreSQL runtime. Do not apply schema changes to the live database without a backup and staging verification.
