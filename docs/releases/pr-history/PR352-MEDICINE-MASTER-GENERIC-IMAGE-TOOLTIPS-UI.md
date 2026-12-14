# PR352 — Medicine Master Generic Name, Image, Description and Landing UI

## Scope

Changes are limited to the Medicine & Product Master module:

- `frontend/MedicineMaster.js` / `frontend/MedicineMaster.css`
- `frontend/AddProduct.js` / `frontend/AddProduct.css`
- matching Spring static copies under `backend/src/main/resources/static/`

No Customer, Employee, Doctor, Billing, Inventory, Purchase, router, backend controller, API contract or database schema implementation was changed.

## Add Product form

- Renamed the field label to **Generic name**; it continues to submit the existing `genericName` API property and reads the existing `generic_name` database response field.
- Added a **Product image URL** field with an in-form image preview and invalid/unavailable URL feedback. It uses the already-supported `productImageUrl` / `product_image_url` field; no new upload API or database column was introduced.
- Made **Product description** explicit and retained the existing `description` API/database field.
- Added meaningful `title` guidance to all form data-entry controls, including text, number, select and checkbox fields. Guidance explains expected values, units, source or operational purpose.
- Removed the sentence “Maintain product identity, composition, tax and stock settings.”
- Existing create/update endpoints, payload keys, required-field validation, medicine/non-medicine conditional visibility and category loading remain intact.

## Medicine & Product Master landing page

- Reworked the landing layout to follow the Customer landing-page visual structure: page heading/action, catalogue header, search toolbar, tabular list and compact pagination.
- Added a dedicated **Generic name** column instead of showing it only as secondary text under Product name.
- Product image thumbnails and product description are shown with the product name when those values exist.
- Search covers product name, generic name, brand, manufacturer, marketer, SKU, barcode, category/type, dosage form, strength, pack size and description.
- Added sortable columns, 10/15/20 row pagination, and retained View/Edit navigation through the application router.

## Isolation and cleanup

- Landing page rendering, list state, search, sorting, pagination and row events remain in `MedicineMaster.js`.
- Add Product rendering, form state, tooltips, image preview, validation and API interactions remain in `AddProduct.js`.
- No page calls another page's internal functions.
- `MedicineMaster.css` was replaced with the landing module's own styles. Add Product styling stays in `AddProduct.css`; no global stylesheet or other page stylesheet was changed.
- Frontend module files and backend static module files were synchronized byte-for-byte.

## Verification

Passed:

- `node --check frontend/MedicineMaster.js`
- `node --check frontend/AddProduct.js`
- `python qa/pr351-medicine-master-add-product-smoke.py`
- `python qa/PR340-phase1-medicine-master-browser-smoke.py`
- `python qa/pr329-product-catalogue-regression.py` (13 static regression assertions)
- All 12 `scripts/test*.js` tests
- Frontend/backend byte parity for both module JS/CSS pairs
- Browser smoke at 1918×874, 1366×768, 1920×1080, 800×900 and 390×844; no browser errors or document horizontal overflow.

The browser tests use mocked API responses. Live database persistence, authentication, external image hosting, Maven packaging and deployment were not verified.

## Image handling note

The existing backend contract stores `product_image_url`; it does not expose a product-image file-upload endpoint. This change therefore provides URL entry and preview without inventing a new upload workflow or changing backend/database contracts.
