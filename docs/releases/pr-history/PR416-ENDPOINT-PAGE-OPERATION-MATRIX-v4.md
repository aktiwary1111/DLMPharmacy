# PR416 — Endpoint-to-Page-to-Operation Matrix v4

Generated from controller annotations in the isolated PR416 working copy. Proposed page/operation mappings are conservative and must be reconciled against frontend call sites before enforcement. `GET` maps to minimum `VIEW`; mutating verbs map to `OPERATE`. Business and branch scope are separate mandatory checks, not implied by page permission.

**Handlers extracted:** 89 from 9 Pharmacy controllers.

| Controller | Line | Verb | Endpoint | Handler | Proposed page | Minimum permission |
|---|---:|---|---|---|---|---|
| PharmacyAccountingController.java | 32 | GET | `/api/v1/pharmacy/accounting/accounts` | accounts | Accounting | VIEW |
| PharmacyAccountingController.java | 38 | GET | `/api/v1/pharmacy/accounting/journals` | journals | Accounting | VIEW |
| PharmacyAccountingController.java | 55 | GET | `/api/v1/pharmacy/accounting/journals/{id}` | journal | Accounting | VIEW |
| PharmacyAccountingController.java | 69 | GET | `/api/v1/pharmacy/accounting/trial-balance` | trialBalance | Accounting | VIEW |
| PharmacyAccountingController.java | 102 | GET | `/api/v1/pharmacy/accounting/accounts/{accountId}/ledger` | accountLedger | Accounting | VIEW |
| PharmacyAccountingController.java | 122 | POST | `/api/v1/pharmacy/accounting/journals/{id}/reverse` | reverseJournal | Accounting | OPERATE |
| PharmacyAccountingController.java | 155 | POST | `/api/v1/pharmacy/accounting/journals` | postManualJournal | Accounting | OPERATE |
| PharmacyBusinessAdminController.java | 30 | GET | `/api/v1/pharmacy/business-admin/business` | business | Business Profile | VIEW |
| PharmacyBusinessAdminController.java | 31 | PUT | `/api/v1/pharmacy/business-admin/business` | saveBusiness | Business Profile | OPERATE |
| PharmacyBusinessAdminController.java | 35 | GET | `/api/v1/pharmacy/business-admin/gst` | gst | GST Registrations | VIEW |
| PharmacyBusinessAdminController.java | 36 | POST | `/api/v1/pharmacy/business-admin/gst` | createGst | GST Registrations | OPERATE |
| PharmacyBusinessAdminController.java | 37 | PUT | `/api/v1/pharmacy/business-admin/gst/{id}/status` | gstStatus | GST Registrations | OPERATE |
| PharmacyBusinessAdminController.java | 38 | GET | `/api/v1/pharmacy/business-admin/branches` | branches | Branch Management | VIEW |
| PharmacyBusinessAdminController.java | 39 | POST | `/api/v1/pharmacy/business-admin/branches` | createBranch | Branch Management | OPERATE |
| PharmacyBusinessAdminController.java | 40 | PUT | `/api/v1/pharmacy/business-admin/branches/{id}` | updateBranch | Branch Management | OPERATE |
| PharmacyBusinessAdminController.java | 42 | GET | `/api/v1/pharmacy/business-admin/admin-users` | adminUsers | User Management | VIEW |
| PharmacyBusinessAdminController.java | 72 | POST | `/api/v1/pharmacy/business-admin/admin-users` | createAdminUser | User Management | OPERATE |
| PharmacyInventoryControlController.java | 24 | GET | `/api/v1/pharmacy/opening-stock` | openingEntries | Opening Stock | VIEW |
| PharmacyInventoryControlController.java | 25 | GET | `/api/v1/pharmacy/opening-stock/{entryId}` | openingDetail | Opening Stock | VIEW |
| PharmacyInventoryControlController.java | 26 | POST | `/api/v1/pharmacy/opening-stock` | createOpening | Opening Stock | OPERATE |
| PharmacyInventoryControlController.java | 27 | POST | `/api/v1/pharmacy/opening-stock/{entryId}/post` | postOpening | Opening Stock | OPERATE |
| PharmacyInventoryControlController.java | 29 | GET | `/api/v1/pharmacy/blocked-stock` | blockedStock | Blocked Stock | VIEW |
| PharmacyInventoryControlController.java | 30 | POST | `/api/v1/pharmacy/blocked-stock` | block | Blocked Stock | OPERATE |
| PharmacyInventoryControlController.java | 31 | POST | `/api/v1/pharmacy/blocked-stock/{blockId}/release` | release | Blocked Stock | OPERATE |
| PharmacyInventoryControlController.java | 32 | POST | `/api/v1/pharmacy/blocked-stock/{blockId}/dispose` | dispose | Blocked Stock | OPERATE |
| PharmacyInventoryControlController.java | 34 | GET | `/api/v1/pharmacy/inventory/available-batches` | availableBatches | Inventory / Stock Masterlist | VIEW |
| PharmacyInvoiceOcrController.java | 22 | POST | `/api/v1/pharmacy/purchases/ocr-upload` | upload | Purchase Invoice / OCR | OPERATE |
| PharmacyMasterDataController.java | 30 | GET | `/api/v1/pharmacy/profile` | profile | Pharmacy Profile (confirm nav mapping) | VIEW |
| PharmacyMasterDataController.java | 33 | PUT | `/api/v1/pharmacy/profile` | updateProfile | Pharmacy Profile (confirm nav mapping) | OPERATE |
| PharmacyMasterDataController.java | 39 | GET | `/api/v1/pharmacy/staff` | staff | Employee Management | VIEW |
| PharmacyMasterDataController.java | 43 | GET | `/api/v1/pharmacy/staff/{id}` | staffById | Employee Management | VIEW |
| PharmacyMasterDataController.java | 47 | POST | `/api/v1/pharmacy/staff` | createStaff | Employee Management | OPERATE |
| PharmacyMasterDataController.java | 57 | PUT | `/api/v1/pharmacy/staff/{id}` | updateStaff | Employee Management | OPERATE |
| PharmacyMasterDataController.java | 65 | PUT | `/api/v1/pharmacy/staff/{id}/status` | staffStatus | Employee Management | OPERATE |
| PharmacyMasterDataController.java | 68 | GET | `/api/v1/pharmacy/doctors` | pharmacyDoctors | Doctor Management | VIEW |
| PharmacyMasterDataController.java | 71 | GET | `/api/v1/pharmacy/doctors/{id}` | pharmacyDoctorById | Doctor Management | VIEW |
| PharmacyMasterDataController.java | 75 | POST | `/api/v1/pharmacy/doctors` | createPharmacyDoctor | Doctor Management | OPERATE |
| PharmacyMasterDataController.java | 84 | PUT | `/api/v1/pharmacy/doctors/{id}` | updatePharmacyDoctor | Doctor Management | OPERATE |
| PharmacyMasterDataController.java | 89 | PUT | `/api/v1/pharmacy/doctors/{id}/status` | doctorStatus | Doctor Management | OPERATE |
| PharmacyMasterDataController.java | 93 | GET | `/api/v1/pharmacy/categories` | categories | Needs screen-level reconciliation | VIEW |
| PharmacyMasterDataController.java | 96 | POST | `/api/v1/pharmacy/categories` | createCategory | Needs screen-level reconciliation | OPERATE |
| PharmacyMasterDataController.java | 102 | GET | `/api/v1/pharmacy/medicines` | medicines | Medicine Master | VIEW |
| PharmacyMasterDataController.java | 109 | GET | `/api/v1/pharmacy/manufacturers` | manufacturers | Needs screen-level reconciliation | VIEW |
| PharmacyMasterDataController.java | 113 | POST | `/api/v1/pharmacy/manufacturers` | createManufacturer | Needs screen-level reconciliation | OPERATE |
| PharmacyMasterDataController.java | 119 | POST | `/api/v1/pharmacy/medicines` | createMedicine | Medicine Master | OPERATE |
| PharmacyMasterDataController.java | 131 | PUT | `/api/v1/pharmacy/medicines/{id}` | updateMedicine | Medicine Master | OPERATE |
| PharmacyMasterDataController.java | 214 | GET | `/api/v1/pharmacy/medicines/{id}/ingredients` | medicineIngredients | Medicine Master | VIEW |
| PharmacyMasterDataController.java | 218 | GET | `/api/v1/pharmacy/medicines/{id}/identifiers` | medicineIdentifiers | Medicine Master | VIEW |
| PharmacyMasterDataController.java | 222 | GET | `/api/v1/pharmacy/medicines/{id}/images/{imageType}` | medicineImage | Medicine Master | VIEW |
| PharmacyMasterDataController.java | 230 | GET | `/api/v1/pharmacy/medicines/{id}/gallery` | medicineGallery | Medicine Master | VIEW |
| PharmacyMasterDataController.java | 233 | POST | `/api/v1/pharmacy/medicines/{id}/gallery` | addMedicineGalleryImage | Medicine Master | OPERATE |
| PharmacyMasterDataController.java | 249 | PUT | `/api/v1/pharmacy/medicines/{id}/gallery/{imageId}/primary` | setPrimaryMedicineGalleryImage | Medicine Master | OPERATE |
| PharmacyMasterDataController.java | 254 | DELETE | `/api/v1/pharmacy/medicines/{id}/gallery/{imageId}` | deleteMedicineGalleryImage | Medicine Master | OPERATE |
| PharmacyMasterDataController.java | 260 | GET | `/api/v1/pharmacy/medicines/{id}/gallery/{imageId}` | medicineGalleryImage | Medicine Master | VIEW |
| PharmacyMasterDataController.java | 289 | GET | `/api/v1/pharmacy/suppliers` | suppliers | Suppliers | VIEW |
| PharmacyMasterDataController.java | 290 | POST | `/api/v1/pharmacy/suppliers` | createSupplier | Suppliers | OPERATE |
| PharmacyMasterDataController.java | 295 | GET | `/api/v1/pharmacy/customers/{id}` | customerById | Billing / Customers (confirm consumer) | VIEW |
| PharmacyMasterDataController.java | 299 | PUT | `/api/v1/pharmacy/customers/{id}/status` | customerStatus | Billing / Customers (confirm consumer) | OPERATE |
| PharmacyMasterDataController.java | 305 | PUT | `/api/v1/pharmacy/customers/{id}` | updateCustomer | Billing / Customers (confirm consumer) | OPERATE |
| PharmacyMasterDataController.java | 339 | GET | `/api/v1/pharmacy/customer-categories` | customerCategories | Needs screen-level reconciliation | VIEW |
| PharmacyMasterDataController.java | 340 | GET | `/api/v1/pharmacy/customers` | customers | Billing / Customers (confirm consumer) | VIEW |
| PharmacyMasterDataController.java | 343 | POST | `/api/v1/pharmacy/customers` | createCustomer | Billing / Customers (confirm consumer) | OPERATE |
| PharmacyOperationsController.java | 26 | POST | `/api/v1/pharmacy/sales` | createSale | Billing / Customers (confirm consumer) | OPERATE |
| PharmacyOperationsController.java | 131 | POST | `/api/v1/pharmacy/sales/{saleId}/returns` | createSalesReturn | Billing / Customers (confirm consumer) | OPERATE |
| PharmacyOperationsController.java | 172 | POST | `/api/v1/pharmacy/suppliers/{supplierId}/payments` | supplierPayment | Purchase Returns / Supplier Ledger / Stock Alerts (confirm consumer) | OPERATE |
| PharmacyOperationsController.java | 203 | POST | `/api/v1/pharmacy/stock-counts` | createStockCount | Needs screen-level reconciliation | OPERATE |
| PharmacyOperationsController.java | 220 | POST | `/api/v1/pharmacy/stock-counts/{id}/approve` | approveStockCount | Needs screen-level reconciliation | OPERATE |
| PharmacyOperationsController.java | 244 | PUT | `/api/v1/pharmacy/inventory/batches/{batchId}/quality-status` | updateBatchQuality | Inventory / Stock Masterlist | OPERATE |
| PharmacyOperationsController.java | 257 | GET | `/api/v1/pharmacy/sales` | sales | Billing / Customers (confirm consumer) | VIEW |
| PharmacyOperationsController.java | 274 | GET | `/api/v1/pharmacy/sales/{saleId}` | saleDetail | Billing / Customers (confirm consumer) | VIEW |
| PharmacyPurchaseController.java | 19 | GET | `/api/v1/pharmacy/purchases` | purchases | Purchase Invoices | VIEW |
| PharmacyPurchaseController.java | 20 | GET | `/api/v1/pharmacy/inventory` | inventory | Inventory / Stock Masterlist | VIEW |
| PharmacyPurchaseController.java | 21 | GET | `/api/v1/pharmacy/inventory/medicine/{medicineId}/ledger` | medicineLedger | Inventory / Stock Masterlist | VIEW |
| PharmacyPurchaseController.java | 22 | GET | `/api/v1/pharmacy/inventory/summary` | summary | Inventory / Stock Masterlist | VIEW |
| PharmacyPurchaseController.java | 23 | POST | `/api/v1/pharmacy/purchases` | create | Purchase Invoices | OPERATE |
| PharmacyPurchaseController.java | 24 | PUT | `/api/v1/pharmacy/purchases/{id}/lines` | replaceLines | Purchase Invoices | OPERATE |
| PharmacyPurchaseController.java | 25 | GET | `/api/v1/pharmacy/purchases/{id}` | detail | Purchase Invoices | VIEW |
| PharmacyPurchaseController.java | 26 | POST | `/api/v1/pharmacy/purchases/{id}/post` | post | Purchase Invoices | OPERATE |
| PharmacyReportsController.java | 13 | GET | `/api/v1/pharmacy/reports/sales-returns` | salesReturns | Billing / Customers (confirm consumer) | VIEW |
| PharmacyReportsController.java | 14 | GET | `/api/v1/pharmacy/reports/stock-ledger` | stockLedger | Reports | VIEW |
| PharmacyReportsController.java | 15 | GET | `/api/v1/pharmacy/reports/supplier-payments` | supplierPayments | Reports | VIEW |
| PharmacyReportsController.java | 16 | GET | `/api/v1/pharmacy/reports/audit-trail` | auditTrail | Reports | VIEW |
| PharmacyReportsController.java | 18 | GET | `/api/v1/pharmacy/reports/sales-tax-lines` | salesTaxLines | Billing / Customers (confirm consumer) | VIEW |
| PharmacyReportsController.java | 19 | GET | `/api/v1/pharmacy/reports/purchase-tax-lines` | purchaseTaxLines | Reports | VIEW |
| PharmacyReturnsController.java | 18 | GET | `/api/v1/pharmacy/purchase-returns` | returns | Purchase Returns / Supplier Ledger / Stock Alerts (confirm consumer) | VIEW |
| PharmacyReturnsController.java | 19 | GET | `/api/v1/pharmacy/purchase-returns/{id}` | returnDetail | Purchase Returns / Supplier Ledger / Stock Alerts (confirm consumer) | VIEW |
| PharmacyReturnsController.java | 20 | POST | `/api/v1/pharmacy/purchase-returns` | createReturn | Purchase Returns / Supplier Ledger / Stock Alerts (confirm consumer) | OPERATE |
| PharmacyReturnsController.java | 25 | GET | `/api/v1/pharmacy/suppliers/{id}/ledger` | supplierLedger | Purchase Returns / Supplier Ledger / Stock Alerts (confirm consumer) | VIEW |
| PharmacyReturnsController.java | 26 | GET | `/api/v1/pharmacy/inventory/alerts` | alerts | Purchase Returns / Supplier Ledger / Stock Alerts (confirm consumer) | VIEW |

## Enforcement rules

- `NONE`: deny page and every associated API, including direct requests.
- `VIEW`: permit read-only endpoints only.
- `OPERATE`: permit reads and the operations explicitly supported by that page.
- All record reads/writes must additionally verify tenant ownership. Branch-scoped records must verify requested branch is within `user_branch_access`; writes must use an authorized active branch.
- A `GET` endpoint can still expose sensitive data and must be guarded; HTTP method alone does not establish whether a page should be available.
- Shared endpoints must be mapped to every consuming page or split into purpose-specific service endpoints.
- Setup/auth/public endpoints are outside this controller inventory and require separate policies.

## Review caveats

This matrix is a source-annotation extraction, not a completed frontend trace. Some page assignments are provisional, especially shared supplier/customer/inventory endpoints. Controller method line numbers are anchors for manual review. No authorization code was changed.
