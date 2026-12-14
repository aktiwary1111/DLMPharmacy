# PR416 — DLM Pharmacy Page Inventory (v1)

**Purpose:** establish the source-backed page registry baseline for page-level RBAC. This is an inventory of the active Pharmacy entry point and modules, not a claim that every modal/tab/action subview has already been enumerated.

**Source reviewed:** `frontend/index.html`, `frontend/core/ApplicationRouter.js`, active Pharmacy JavaScript modules loaded by that entry point, and backend controller mapping annotations.

## 1. Navigation hierarchy confirmed in the active router

| Main menu | Submenu / item | Route key | Page / screen | Module entry point | Status |
|---|---|---|---|---|---|
| Main | — | `dashboard` | Dashboard | `Dashboard/Dashboard.js` → `DLMPharmacyDashboard.open()` | Active navigation |
| Main | — | `medicines` | Medicine Master landing | `MedicineMaster.js` → `DLMMedicineMaster.openLanding()` | Active navigation |
| Main | — | `suppliers` | Suppliers landing | `Suppliers/Suppliers.js` → `DLMSuppliers.openLanding()` | Active navigation |
| Main | — | `customers` | Customers landing | `Customers/Customers.js` → `DLMCustomers.openLanding()` | Active navigation |
| Main | — | `billing` | Bills Register / Billing landing | `Billing/PharmacyBillsRegister.js` → `DLMPharmacyBillsRegister.open()` | Active navigation |
| Main | — | `accounting` | Accounting landing | `Accounting/Accounting.js` → `DLMPharmacyAccounting.openLanding()` | Active navigation |
| Main | — | `reports` | Reports landing | `Reports/Reports.js` → `DLMReports.openLanding()` | Active navigation |
| Stock | — | `inventory` | Inventory landing | `Inventory/Inventory.js` → `DLMInventory.openLanding()` | Active submenu |
| Stock | — | `openingStock` | Opening Stock landing | `OpeningStock/OpeningStock.js` → `DLMOpeningStock.openLanding()` | Active submenu |
| Stock | — | `blockedStock` | Blocked Stock landing | `BlockedStock/BlockedStock.js` → `DLMBlockedStock.openLanding()` | Active submenu |
| Stock | — | `stockAlerts` | Stock Alerts landing | `StockAlerts/StockAlerts.js` → `DLMStockAlerts.openLanding()` | Active submenu |
| Purchases | — | `purchases` | Purchase Invoices landing | `Purchases/Purchases.js` → `DLMPurchases.openLanding()` | Active submenu |
| Purchases | — | — | Purchase Invoice create/edit/view workflow | `Purchases/Purchases.js` | Internal workflow; separate page keys to confirm by tracing render functions and actions |
| Purchases | — | `purchaseReturns` | Purchase Returns landing | `PurchaseReturns/PurchaseReturns.js` → `DLMPurchaseReturns.openLanding()` | Active submenu |
| Administration | — | `businessProfile` | Business Profile | `BusinessProfile/BusinessProfile.js` → `DLMBusinessProfile.open()` | Active submenu |
| Administration | — | `gstRegistrations` | GST Registrations | `GSTRegistrations/GSTRegistrations.js` → `DLMGSTRegistrations.open()` | Active submenu |
| Administration | — | `branchManagement` | Branch Management | `BranchManagement/BranchManagement.js` → `DLMBranchManagement.open()` | Active submenu |
| Administration | — | `staff` | Employee Management | `Employees/Employees.js` → `DLMEmployees.openLanding()` | Active submenu |
| Administration | — | `doctors` | Doctor Management | `Doctors/Doctors.js` → `DLMDoctors.openLanding()` | Active submenu |
| Administration | — | `adminUsers` | Admin & Super Admin / User administration | `AdminUsers/AdminUsers.js` → `DLMAdminUsers.open()` | Active submenu |

The active router contains **19 navigable route keys**: 7 primary items, 4 Stock submenu items, 2 Purchases submenu items, and 6 Administration destinations. The route map also contains two internal workflow routes below.

## 2. Internal routes exposed by the router (not left-navigation items)

| Route key | Screen/workflow | Module | Why separate inventory entry is needed |
|---|---|---|---|
| `newBill` | New Bill / bill form | `Billing/PharmacyBillForm.js` → `DLMPharmacyBillForm.open()` | A user can enter the bill workflow from the Bills Register; create/post permissions differ from viewing the register. |
| `addProduct` | Add Product / Product editor | `AddProduct.js` → `DLMAddProduct.open()` | Opened from Medicine Master; product creation/editing must not inherit landing-page access automatically. |

Additional internal screens confirmed by module exports:
- Customer registration/view/edit workflow: `DLMCustomers.openRegistration(...)`.
- Employee registration/view/edit workflow: `DLMEmployees.openRegistration(...)`.
- Doctor registration/view/edit workflow: `DLMDoctors.openRegistration(...)`.
- Business Profile edit workflow: `DLMBusinessProfile.edit(...)`.

These are confirmed callable workflows. Whether each needs its own page key or an operation permission on its parent page must be decided consistently in the RBAC design; do not silently assume either.

## 3. Frontend modules loaded by the active Pharmacy entry point

The following are the Pharmacy modules explicitly loaded by `frontend/index.html` and resolved by the active router:

| Area | Source module(s) |
|---|---|
| Shared Pharmacy runtime | `core/PharmacyCore.js`, `core/ApplicationRouter.js` |
| Dashboard | `Dashboard/Dashboard.js` |
| Medicine Master | `MedicineMaster.js`, `AddProduct.js` |
| Suppliers | `Suppliers/Suppliers.js` |
| Customers | `Customers/Customers.js` |
| Billing | `Billing/PharmacyBillsRegister.js`, `Billing/PharmacyBillForm.js`, `Billing/PharmacyBillsApi.js`, `Billing/PharmacyBillsRegister.css`, `Billing/PharmacyBillForm.css` |
| Inventory and stock | `Inventory/Inventory.js`, `OpeningStock/OpeningStock.js`, `BlockedStock/BlockedStock.js`, `StockAlerts/StockAlerts.js` |
| Purchases | `Purchases/Purchases.js`, `PurchaseReturns/PurchaseReturns.js` |
| People administration | `Employees/Employees.js`, `Doctors/Doctors.js`, `AdminUsers/AdminUsers.js` |
| Business administration | `BusinessProfile/BusinessProfile.js`, `GSTRegistrations/GSTRegistrations.js`, `BranchManagement/BranchManagement.js` |
| Finance and reporting | `Accounting/Accounting.js`, `Reports/Reports.js` |

The active Pharmacy entry point also loads `PageShell.js`. It is a shell/helper, not a business page and should not receive a user-facing page permission unless a separate route is discovered.

## 4. Backend API mapping — current evidence and limits

The reviewed frontend modules use Pharmacy API families, including:
- `/api/v1/pharmacy/...`
- `/api/v1/pharmacy/accounting/...`
- `/api/v1/pharmacy/business-admin/...`

Backend controller source contains controller roots for `/api/v1/pharmacy`, `/api/v1/pharmacy/accounting`, `/api/v1/pharmacy/purchases`, `/api/v1/pharmacy/reports`, and `/api/v1/pharmacy/business-admin`.

**Important:** the first pass confirms API families, not a complete page-to-endpoint matrix. Many frontend requests construct paths dynamically from a base URL, and controllers may expose multiple endpoints under one root. The next pass must extract every fetch/API-client call per module and match it to concrete controller method mappings. Do not implement endpoint authorization from the family-level mapping alone.

## 5. RBAC registry proposal (stable keys; not yet persisted)

Use stable keys derived from the route/workflow names, for example:

| Proposed `page_key` | Page |
|---|---|
| `PHARMACY_DASHBOARD` | Dashboard |
| `PHARMACY_MEDICINES_LANDING` | Medicine Master landing |
| `PHARMACY_PRODUCT_FORM` | Add/Edit Product workflow |
| `PHARMACY_SUPPLIERS` | Suppliers |
| `PHARMACY_CUSTOMERS` | Customers landing |
| `PHARMACY_CUSTOMER_FORM` | Customer registration/view/edit workflow |
| `PHARMACY_BILLS_REGISTER` | Bills Register |
| `PHARMACY_BILL_FORM` | New/Edit Bill |
| `PHARMACY_ACCOUNTING` | Accounting |
| `PHARMACY_REPORTS` | Reports |
| `PHARMACY_INVENTORY` | Inventory |
| `PHARMACY_OPENING_STOCK` | Opening Stock |
| `PHARMACY_BLOCKED_STOCK` | Blocked Stock |
| `PHARMACY_STOCK_ALERTS` | Stock Alerts |
| `PHARMACY_PURCHASE_INVOICES` | Purchase Invoices |
| `PHARMACY_PURCHASE_RETURNS` | Purchase Returns |
| `PHARMACY_BUSINESS_PROFILE` | Business Profile |
| `PHARMACY_GST_REGISTRATIONS` | GST Registrations |
| `PHARMACY_BRANCH_MANAGEMENT` | Branch Management |
| `PHARMACY_EMPLOYEES` | Employee Management |
| `PHARMACY_EMPLOYEE_FORM` | Employee registration/view/edit workflow |
| `PHARMACY_DOCTORS` | Doctor Management |
| `PHARMACY_DOCTOR_FORM` | Doctor registration/view/edit workflow |
| `PHARMACY_USER_MANAGEMENT` | Admin & Super Admin / User administration |

These are proposed keys only. Before insertion, reconcile them with existing `security_pages` data and choose a migration strategy that preserves existing assignments. Do not seed permissions or change current access in this inventory phase.

## 6. Explicit exclusions / items not to misclassify

- `frontend/Navigation.js`, clinic booking/queue/clinical-care/patient modules and `ApplicationFeatureModules.js` are not part of the active Pharmacy left-navigation route map. They may still be referenced by legacy code or backend controllers; they require dependency analysis, not automatic classification as Pharmacy pages.
- The router normalizes `bill` to `billing`, `addProduct` to Medicine Master for navigation highlighting, and `newBill` to Billing for highlighting. These aliases are not separate user-facing pages.
- `openProductEditor`, `openCustomerRegistration`, `openDoctorRegistration`, and return-to-billing helpers are router functions, not independent navigation entries.
- `login.html`, `change-password.html`, and active-branch selection are authentication/session surfaces. They should be inventoried in a separate platform-security surface register, not silently mixed into operational Pharmacy page permissions.

## 7. Gaps before this inventory can be called complete

1. Enumerate all internal modal/form/view states within each module and decide which are distinct pages versus operations.
2. Extract exact frontend HTTP methods, URLs, and request call sites per page/module.
3. Match each call site to exact backend controller method and HTTP mapping.
4. Identify endpoints called by multiple pages and assign authorization semantics without overblocking shared services.
5. Trace direct URL/deep-link routes and non-router entry points.
6. Reconcile proposed page keys against existing `security_pages`, `role_page_permissions`, and current authorization service behaviour.
7. Include scheduled/background and document/download endpoints where user actions invoke them.

## 8. Safety and implementation status

- This document is an inventory deliverable only.
- No permission grants, schema changes, endpoint guards, or UI changes were made as part of this inventory.
- Do not treat proposed keys as active authorization identifiers until approved and migrated.
- The current page inventory is a source-backed baseline, **not yet the complete page-to-endpoint authorization register**.
