# PR416 — Pharmacy / Clinic Dependency Matrix

## Scope and safety

This is a static source inspection of the isolated PR416 working copy. No database was connected, no database data was deleted, and no application source/controller was disabled. The source archive remains unchanged. This report is a dependency map, not proof of runtime reachability or a completed Pharmacy-only schema.

## 1. Active Pharmacy navigation observed

`frontend/core/ApplicationRouter.js` defines the current Pharmacy navigation and route dispatch. The Pharmacy navigation contains:

- Dashboard
- Medicine Master (with the separate Add Product editor route)
- Suppliers
- Customers
- Billing (Bills Register and New Bill form)
- Accounting
- Reports
- Stock: Inventory, Opening Stock, Blocked Stock, Stock Alerts
- Purchases: Purchase Invoices, Purchase Returns
- Administration: Business Profile, GST Registrations, Branch Management, Employee, Doctor, Admin & Super Admin

The router also performs an initial `GET /api/v1/pharmacy/profile` request. `frontend/index.html` loads the Pharmacy modules and `core/ApplicationRouter.js`, but also loads `/Pharmacy.js` and several legacy clinic-oriented frontend scripts. Therefore a Pharmacy navigation-only inventory is not sufficient to establish that clinic APIs are unreachable; the global script and feature-module wiring require a separate runtime/entry-point cleanup.

## 2. Pharmacy API controllers and their direct SQL table references

| Controller | Base route | Directly referenced tables (static SQL scan) |
|---|---|---|
| `PharmacyBusinessAdminController` | `/api/v1/pharmacy/business-admin` | `pharmacy_business_profile`, `pharmacy_gst_registrations`, `pharmacy_branch_gst_mapping`, `pharmacy_branch_code_sequence`, plus `hospitals`, `branches`, `app_users`, `roles`, `user_roles`, `user_branch_access` |
| `PharmacyMasterDataController` | `/api/v1/pharmacy` | `pharmacy_profile`, `pharmacy_categories`, `pharmacy_medicines`, `medicine_catalogue` and its ingredient/identifier/package/image tables, `pharmacy_manufacturers`, `pharmacy_suppliers`, `pharmacy_customers`, `pharmacy_customer_categories`, `pharmacy_staff`, `pharmacy_doctors` |
| `PharmacyPurchaseController` | `/api/v1/pharmacy` | `pharmacy_medicines`, `pharmacy_profile`, `pharmacy_purchase_invoices`, `pharmacy_purchase_lines`, `pharmacy_stock_batches`, `pharmacy_stock_blocks`, `pharmacy_stock_ledger`, `pharmacy_supplier_ledger`, `pharmacy_suppliers` |
| `PharmacyInventoryControlController` | `/api/v1/pharmacy` | `pharmacy_audit_log`, `pharmacy_medicines`, `pharmacy_opening_stock_entries`, `pharmacy_opening_stock_lines`, `pharmacy_stock_batches`, `pharmacy_stock_blocks`, `pharmacy_stock_ledger` |
| `PharmacyOperationsController` | `/api/v1/pharmacy` | Sales, sale lines/payments/returns, customers/doctors/staff, purchase invoices/returns, stock batches/blocks/ledger, supplier ledger/payments/allocations, suppliers, audit log |
| `PharmacyReturnsController` | `/api/v1/pharmacy` | Purchase returns/lines, purchase invoices/lines, medicines, batches, stock ledger, supplier ledger, suppliers |
| `PharmacyAccountingController` | `/api/v1/pharmacy/accounting` | `pharmacy_accounts`, `pharmacy_journal_entries`, `pharmacy_journal_lines`, `pharmacy_accounting_audit` |
| `PharmacyReportsController` | `/api/v1/pharmacy/reports` | Pharmacy sales, returns, purchases, tax lines, stock ledger/batches, supplier payments/allocations, customers, medicines, suppliers, audit log |
| `PharmacyInvoiceOcrController` | `/api/v1/pharmacy/purchases` | OCR upload endpoint; table references are not present in this controller itself |

Note: table list is based on SQL keyword scanning, not a complete ORM/indirect-call analysis. A table may be used indirectly through a service or another controller.

## 3. Shared platform tables that Pharmacy currently depends on

These cannot safely be dropped merely because their names or original use are clinic-oriented:

- `hospitals`: Pharmacy Business Admin reads/updates the business-level record and branch ownership is currently modelled through it.
- `branches`: Pharmacy Business Admin and operational context use branch records.
- `app_users`, `roles`, `user_roles`, `user_branch_access`: authentication, employee/admin login and branch access depend on these.
- `security_pages`, `role_page_permissions`, `permissions`, `role_permissions`: current authorization/security implementation depends on the existing model, although it does not yet match the agreed Pharmacy page-level `NONE/VIEW/OPERATE` model.
- `sessions`, `password_reset_tokens`, `audit_events`: auth/security/audit support may depend on these; verify all consumers before changing.
- `schema_bootstrap`: bootstrap state is part of the current schema initialization design.

The important design constraint is that `hospitals` currently behaves as the business/tenant root in multiple code paths. Replacing it with a new `businesses` table is a coordinated schema + API + data migration, not a safe table deletion or rename.

## 4. Clinic-only or clinic-domain tables still referenced by legacy controllers

The following are present in the retained schema and/or are queried by non-Pharmacy controllers. They should be removed from the Pharmacy bootstrap only after the corresponding clinic endpoints/controllers and frontend entry points are isolated or removed and all indirect dependencies are checked.

| Clinic-domain area | Representative tables | Java consumers identified |
|---|---|---|
| Patient and booking | `patients`, `bookings` | `CoreApiController`, `BookingApiController`, `DoctorAdminController`, `SchedulingOwnerApiController`, `InvestigationApiController` |
| Care journey and queue | `journeys`, `journey_activities`, `queue_entries`, `clinical_care`, `vital_readings`, `work_assignments` | `CoreApiController`, `BookingApiController`, `InvestigationApiController` |
| Clinic doctor/scheduling | `doctors`, `doctor_branch_access`, `doctor_departments`, `doctor_schedule_rules`, `doctor_schedule_exceptions`, `doctor_schedules`, `scheduling_owners`, `scheduling_owner_schedules`, `scheduling_owner_exceptions` | `CoreApiController`, `DoctorAdminController`, `SchedulingOwnerApiController`, `BookingApiController`, `DocumentApiController` |
| Clinic setup | `clinic_settings`, `clinic_bill_configuration`, `departments`, `specializations`, `branch_departments` | `ClinicSettingsAdminController`, `ClinicBillConfigurationController`, `DoctorAdminController`, `StaffResourceAdminController` |
| Clinic services/billing | `services`, `service_charges`, `bills`, `bill_items`, `payments`, `supplementary_bills`, `payment_configurations` | `CoreApiController`, `BookingApiController`, `InvestigationApiController`, `BillPdfRenderController` and supporting services |
| Clinical catalogues/workflows | `investigation_*`, `v2_investigation_items`, `procedure_*`, `allied_service_records`, `prescriptions`, `prescription_items`, legacy `medicines`, `pharmacy_transactions` | `CoreApiController`, `InvestigationApiController` |
| Clinic staff/documents | `staff_resources`, `documents`, `document_deliveries` | `StaffResourceAdminController`, `DocumentApiController`, `CoreApiController`, `InvestigationApiController` |

`CoreApiController` is a particularly large mixed controller: it exposes many clinic routes and also contains Pharmacy-adjacent legacy endpoints. Its `GET /medicines` is not the same as the Pharmacy Master Data API `GET /api/v1/pharmacy/medicines`. Removing the controller wholesale would therefore be unsafe until frontend calls and required shared endpoints are split out.

## 5. Frontend clinic API references found

A static scan of JavaScript files under `frontend` found references to clinic routes including:

- `/api/v1/patients`, `/api/v1/doctors`, `/api/v1/bookings`, `/api/v1/journeys`
- `/api/v1/admin/clinic-settings`, `/api/v1/admin/doctors`, `/api/v1/admin/staff-resources`
- `/api/v1/documents`, `/api/v1/scheduling-owners`, `/api/v1/settings`, `/api/v1/users`, `/api/v1/roles`
- `/api/v1/context`, `/api/v1/notifications`, `/api/v1/security/*`

This proves clinic endpoint strings remain in the frontend source. It does not by itself prove every script is executed on the Pharmacy landing page. The current Pharmacy `index.html` loads `Pharmacy.js` plus Pharmacy page modules and the Pharmacy router; the legacy/global script and `ApplicationFeatureModules.js` wiring must be traced before any clinic API is removed.

## 6. Migration inventory

The DB resource folder contains Pharmacy migrations (PR320, PR321, PR329, PR368, PR371, PR386, PR389, PR392 and related scripts) alongside clinic-specific migrations including:

- `migrations/V230__retire_appointments.sql`
- `migrations/PR230_APPOINTMENT_DEPENDENCY_PREFLIGHT.sql`
- `migrations/PR244_VITALS_VALIDATION_AND_REMOVE_PAIN_SCORE.sql`
- `migrations/PR245_FIX_LIVE_DIASTOLIC_CONSTRAINT.sql`

Do not simply delete the clinic migration files: first establish which migration runner or manual deployment scripts execute them. The current bootstrap configuration uses `spring.sql.init` with `db/schema.sql`; verify whether migrations are run separately by deployment tooling.

## 7. Safe isolation sequence

1. **Freeze schema cleanup at the current safe point.** The duplicate bootstrap block cleanup and credentials/config-path cleanup are retained in this working copy, but the remaining schema is still mixed-domain.
2. **Establish the Pharmacy application boundary.** Inventory every loaded JS file from `index.html`, all dynamically loaded modules, and every fetch/API call. Split/remove clinic entry points from the Pharmacy runtime without breaking the agreed independent-page architecture.
3. **Split backend boundaries.** Move Pharmacy-required shared context/auth/business functions into explicit Pharmacy/platform services. Split the mixed `CoreApiController` by endpoint domain; do not remove it wholesale.
4. **Resolve tenant root.** Either explicitly retain `hospitals` as the internal business root for this release, or implement a complete, tested migration to a Pharmacy business root. Do not leave a half-renamed model.
5. **Build a Pharmacy-only schema from required dependencies.** Include Pharmacy domain tables, platform auth/security tables, business/branch roots, audit/session support and any truly required reference tables. Exclude clinic-only patient/booking/care/scheduling/investigation tables only after code no longer references them.
6. **Replace clinic demo bootstrap.** Remove demo hospital and fixed `admin / Admin@123` seed only after a secure, tested first-run Super Admin creation flow exists. Bootstrap credentials must be supplied securely at deployment and must not be hard-coded.
7. **Separate migration histories.** Create a Pharmacy migration baseline and verify all migrations on a fresh PostgreSQL database. Keep legacy clinic migrations outside the Pharmacy migration execution path.
8. **Verify before release.** Run Maven build/tests, initialize a fresh PostgreSQL database, exercise login/bootstrap, business/branch, product, supplier, purchase/receipt, batch/stock, sales, accounting and reports APIs, and verify no clinic endpoint is required by the Pharmacy UI.

## 8. Verification and limitations

- Static route/controller/table scan: completed for the current working copy.
- `mvn`: not installed in this environment; Maven build/tests not run.
- `psql`: not installed; schema not executed against PostgreSQL.
- Browser/runtime/API tests: not run.
- Live DB: not connected; no data modified or deleted.
- Full Java dependency analysis and runtime route reachability: not proven by regex/static scan.

## Conclusion

A clean Pharmacy-only database is achievable, but it is **not safe to delete clinic tables yet**. Pharmacy currently shares the clinic `hospitals`/`branches`/auth model, and the large `CoreApiController` plus loaded legacy frontend scripts still expose clinic dependencies. The next safe implementation increment is to isolate the Pharmacy runtime and split shared platform services/controllers, then generate a clean schema from the resulting dependency graph. No release ZIP should be labelled Pharmacy-only until a fresh PostgreSQL initialization and API smoke test succeed.
