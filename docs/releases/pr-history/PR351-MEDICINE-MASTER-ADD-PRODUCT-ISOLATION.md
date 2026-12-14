# PR351 — Medicine Master Landing & Add Product Isolation

## Scope

This change starts from the PR349 Customer/Doctor field-fit package and isolates two Medicine Master screens:

1. Medicine & Product Master landing page (catalogue list and search)
2. Add Product / View-Edit Product form

## Page ownership

| Page | JavaScript | CSS | Responsibilities |
|---|---|---|---|
| Medicine Master landing | `frontend/MedicineMaster.js` | `frontend/MedicineMaster.css` | Own API request for product list/search, local rows state, rendering, search events, row actions |
| Add Product | `frontend/AddProduct.js` | `frontend/AddProduct.css` | Own category loading, product API requests, form state, conditional fields, validation, rendering, create/update events |

The two page modules do not call one another's internal functions. The Add Product button and View/Edit actions request navigation through the public `DLMApplicationRouter.openProductEditor(...)` contract. Back/Cancel/Save return through the application router. API calls and toast rendering are implemented inside each page module; neither module relies on `Pharmacy.js` helpers or globals such as `window.api`, `window.esc`, or `window.toast`.

## Monolith and legacy handling

- Removed the Medicine Master route implementation/delegator from `Pharmacy.js` and removed `medicines` from `DLMPharmacyLegacyRoutes`.
- The central router now opens `DLMMedicineMaster.openLanding()` and `DLMAddProduct.open(...)`.
- `MasterLanding.js` remains deleted and is not loaded.
- The remaining non-Medicine-Master Pharmacy pages (e.g. Suppliers, Billing, Inventory and Purchases) are outside this PR and still await their own module migrations. This PR does not claim that all of `Pharmacy.js` has been retired.

## Product form/API preservation

The existing form fields, field names, conditional Medicine/non-Medicine field visibility, required-field checks, category loading, payload keys, and API endpoints were carried into the new Add Product module. Create continues to use `POST /api/v1/pharmacy/medicines`; edit continues to use `PUT /api/v1/pharmacy/medicines/{id}`. The existing backend controller and database contract were not changed.

## CSS cleanup

- Replaced the previous combined `MedicineMaster.css` editor rules with landing-only styles.
- Added `AddProduct.css` for the form only.
- No corrective CSS block was appended to the old Medicine Master stylesheet; its previous contents were replaced and the mobile rules were consolidated into one responsive block.
- Both pages use their own class namespace (`mm-*` and `ap-*`) to avoid selector collisions.

## Verification performed

- `node --check` on the changed JavaScript modules and router.
- All existing `scripts/test*.js` tests passed.
- Updated architecture regression passed, including frontend/backend byte parity and page-isolation assertions.
- Browser smoke passed for landing list/search, empty search result, Add Product, all five form sections, Medicine-only field visibility, create POST payload, edit PUT payload, and back-to-list navigation.
- Browser viewport checks passed at 1918×874, 1366×768, 1920×1080, 800×900 and 390×844. No document horizontal overflow; Add Product button does not overlap search; the form's internal scroll reaches the Save action without introducing outer page scroll.
- Existing Customer/Employee/Doctor module smoke, Billing handoff smoke and Customer landing UI audit passed.
- Screenshots are included as visual evidence.

## Not verified

The browser smoke uses mocked API responses. Live PostgreSQL persistence, authentication, real API integration, Maven packaging and deployment were not verified in this environment. No backend Java or database schema changes were made.
