# PR416 — Pharmacy Page-to-API Authorization Inventory v2

## Scope and confidence

This inventory was produced by static inspection of the PR416 working copy. It distinguishes active Pharmacy router destinations and modules from legacy ClinicFlow frontend modules. Endpoint lists below are controller mappings found in source; frontend-to-backend mapping is not yet complete for every dynamic/helper-generated request. No runtime network trace, browser test, Maven build, or PostgreSQL test was performed.

## A. Active Pharmacy navigation and page/module mapping

| Main menu | Navigation key | Page/module | Internal child workflows | Primary API family |
|---|---|---|---|---|
| Main | dashboard | `Dashboard/Dashboard.js` | Dashboard summary | `/api/v1/pharmacy/medicines`, `/suppliers`, `/customers` |
| Main | medicines | `MedicineMaster.js` | Add Product, Edit Product, View Product, image/gallery | `/api/v1/pharmacy/medicines`, `/categories`, `/manufacturers` |
| Main | suppliers | `Suppliers/Suppliers.js` | Supplier registration/edit/view | `/api/v1/pharmacy/suppliers` |
| Main | customers | `Customers/Customers.js` | Customer registration/edit/view; billing customer picker | `/api/v1/pharmacy/customers`, legacy customer lookup needs trace |
| Main | billing | `Billing/PharmacyBillsRegister.js` | New Bill, View Bill, bill actions | `/api/v1/pharmacy/sales` |
| Main | accounting | `Accounting/Accounting.js` | Accounts, journals, ledger, trial balance, reverse journal | `/api/v1/pharmacy/accounting` |
| Main | reports | `Reports/Reports.js` | Sales/stock/tax/supplier/audit reports | `/api/v1/pharmacy/reports` |
| Stock | inventory | `Inventory/Inventory.js` | Inventory detail/ledger | `/api/v1/pharmacy/inventory` |
| Stock | openingStock | `OpeningStock/OpeningStock.js` | Draft, lines, post opening stock | `/api/v1/pharmacy/opening-stock` |
| Stock | blockedStock | `BlockedStock/BlockedStock.js` | Block, release, dispose | `/api/v1/pharmacy/blocked-stock` |
| Stock | stockAlerts | `StockAlerts/StockAlerts.js` | Low stock, expiry/alerts | `/api/v1/pharmacy/inventory/alerts` |
| Purchases | purchases | `Purchases/Purchases.js` | New/Edit/View invoice, OCR, post receipt | `/api/v1/pharmacy/purchases`, `/api/v1/pharmacy/purchases/ocr` |
| Purchases | purchaseReturns | `PurchaseReturns/PurchaseReturns.js` | New/View purchase return, supplier ledger | `/api/v1/pharmacy/purchase-returns`, `/suppliers/{id}/ledger` |
| Administration | businessProfile | `BusinessProfile/BusinessProfile.js` | Edit business profile | `/api/v1/pharmacy/business-admin/business` |
| Administration | gstRegistrations | `GSTRegistrations/GSTRegistrations.js` | Add/update/activate GST registration | `/api/v1/pharmacy/business-admin/gst` |
| Administration | branchManagement | `BranchManagement/BranchManagement.js` | Add/edit branch | `/api/v1/pharmacy/business-admin/branches` |
| Administration | staff | `Employees/Employees.js` | Employee register/edit/view/status | `/api/v1/pharmacy/staff` |
| Administration | doctors | `Doctors/Doctors.js` | Doctor register/edit/view/status | `/api/v1/pharmacy/doctors` |
| Administration | adminUsers | `AdminUsers/AdminUsers.js` | Admin user creation and branch assignment | `/api/v1/pharmacy/business-admin/admin-users` |

Additional internal routes: `addProduct` (not a nav item) and `newBill` (not a nav item). Registration workflows are also opened from action buttons and need separate page keys if they are independently permissioned under the agreed page-level model.

## B. Pharmacy backend controller endpoint register

Base paths are shown once per controller. HTTP methods are part of the endpoint identity.

### `PharmacyMasterDataController` — `/api/v1/pharmacy`

- GET `/profile`; PUT `/profile`
- GET `/staff`; GET `/staff/{id}`; POST `/staff`; PUT `/staff/{id}`; PUT `/staff/{id}/status`
- GET `/doctors`; GET `/doctors/{id}`; POST `/doctors`; PUT `/doctors/{id}`; PUT `/doctors/{id}/status`
- GET `/categories`; POST `/categories`
- GET `/medicines`; POST `/medicines`; PUT `/medicines/{id}`
- GET `/manufacturers`; POST `/manufacturers`
- GET `/medicines/{id}/ingredients`; GET `/medicines/{id}/identifiers`
- GET `/medicines/{id}/images/{imageType}`
- GET `/medicines/{id}/gallery`; POST `/medicines/{id}/gallery`
- PUT `/medicines/{id}/gallery/{imageId}/primary`; DELETE `/medicines/{id}/gallery/{imageId}`
- GET `/medicines/{id}/gallery/{imageId}`
- GET `/suppliers`; POST `/suppliers`
- GET `/customers`; POST `/customers`; GET `/customers/{id}`; PUT `/customers/{id}`; PUT `/customers/{id}/status`
- GET `/customer-categories`

### `PharmacyPurchaseController` — `/api/v1/pharmacy`

- GET `/purchases`; POST `/purchases`; GET `/purchases/{id}`
- PUT `/purchases/{id}/lines`; POST `/purchases/{id}/post`
- GET `/inventory`; GET `/inventory/summary`; GET `/inventory/medicine/{medicineId}/ledger`

### `PharmacyInventoryControlController` — `/api/v1/pharmacy`

- GET `/opening-stock`; GET `/opening-stock/{entryId}`; POST `/opening-stock`; POST `/opening-stock/{entryId}/post`
- GET `/blocked-stock`; POST `/blocked-stock`; POST `/blocked-stock/{blockId}/release`; POST `/blocked-stock/{blockId}/dispose`
- GET `/inventory/available-batches`

### `PharmacyOperationsController` — `/api/v1/pharmacy`

- POST `/sales`; GET `/sales`; GET `/sales/{saleId}`
- POST `/sales/{saleId}/returns`
- POST `/suppliers/{supplierId}/payments`
- POST `/stock-counts`; POST `/stock-counts/{id}/approve`
- PUT `/inventory/batches/{batchId}/quality-status`

### `PharmacyReturnsController` — `/api/v1/pharmacy`

- GET `/purchase-returns`; GET `/purchase-returns/{id}`; POST `/purchase-returns`
- GET `/suppliers/{id}/ledger`
- GET `/inventory/alerts`

### `PharmacyAccountingController` — `/api/v1/pharmacy/accounting`

- GET `/accounts`; GET `/journals`; GET `/journals/{id}`; GET `/trial-balance`
- GET `/accounts/{accountId}/ledger`
- POST `/journals`; POST `/journals/{id}/reverse`

### `PharmacyReportsController` — `/api/v1/pharmacy/reports`

- GET `/sales-returns`; GET `/stock-ledger`; GET `/supplier-payments`; GET `/audit-trail`
- GET `/sales-tax-lines`; GET `/purchase-tax-lines`

### `PharmacyBusinessAdminController` — `/api/v1/pharmacy/business-admin`

- GET `/business`; PUT `/business`
- GET `/gst`; POST `/gst`; PUT `/gst/{id}/status`
- GET `/branches`; POST `/branches`; PUT `/branches/{id}`
- GET `/admin-users`; POST `/admin-users`

### `PharmacyInvoiceOcrController` — `/api/v1/pharmacy/purchases`

- POST OCR endpoint (mapping is declared without a literal path in the source annotation; inspect method annotation and client call before assigning a stable route key).

## C. Security and bootstrap endpoints

### `SecurityAccessController` — `/api/v1/security`

- GET `/roles`
- GET `/pages`
- GET `/roles/{roleId}/pages`
- PUT `/roles/{roleId}/pages/{pageCode}`
- GET `/matrix`
- POST `/roles/{roleId}/pages/{pageCode}/copy-from/{sourceRoleId}`
- GET `/effective-access`

### `FirstRunSetupController` — `/api/v1/setup`

- GET `/status`
- POST `/first-admin`

These endpoints are platform/security functions, not ordinary Pharmacy business pages. They need explicit platform Super Admin policy and bootstrap-state protection.

## D. Important observations and gaps

1. The router has 19 navigation destinations, but internal routes and action-launched workflows expand the page authorization surface.
2. The Pharmacy controllers expose multiple mutating operations that require distinct operation checks even when they belong to one page: post purchase, post opening stock, block/release/dispose stock, sales return, supplier payment, stock-count approval, quality status, journal reversal, and GST/branch/user administration.
3. The existing security registry was previously found to contain primarily ClinicFlow page codes and does not yet represent this Pharmacy page hierarchy.
4. Frontend legacy files such as `ApplicationFeatureModules.js`, `Billing/Billing.js`, clinic booking, patient and clinical-care modules contain many non-Pharmacy API calls. They must not be counted as active Pharmacy pages without proving they are loaded/reachable from the Pharmacy entry point.
5. `PatientRegistrationPage.js` calls `/api/v1/pharmacy/customers`, but also calls `/api/v1/doctors` and `/api/v1/patients/{id}`. This is a mixed-purpose integration requiring explicit tracing before ClinicFlow endpoints can be removed.
6. `Billing/Billing.js` contains clinic billing endpoints; active Pharmacy billing uses `Billing/PharmacyBillsRegister.js`, `Billing/PharmacyBillForm.js`, `Billing/PharmacyBillsApi.js`. Do not conflate these implementations.
7. Several frontend modules use shared helpers and dynamic URL construction. A source string scan is not sufficient to claim complete frontend/backend endpoint parity.
8. Controller-level route mappings alone do not prove authorization. Every handler must be inspected for `requirePage`, `requireOperation`, branch/business scope checks, and any security annotations/interceptors.

## E. Next required source review

- Inspect every method body in the nine Pharmacy controllers plus business-admin/security/setup controllers.
- Record authorization calls per handler and distinguish page permission from operation permission and tenant/branch scoping.
- Trace all frontend request helpers and dynamic API URL construction to each handler.
- Confirm the exact active script list in both frontend and Spring static `index.html` and exclude unreachable legacy modules.
- Reconcile page keys with actual page-level workflows before changing schema or granting defaults.

## Verification statement

This is a source-derived inventory, not a runtime trace. No endpoint was called. No authorization behaviour was integration-tested. No Maven build, browser test, or PostgreSQL test was run as part of this inventory.
