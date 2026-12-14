# PR416 — Pharmacy controller/service-to-table dependency manifest

## Method and confidence

This manifest is generated from static Java source inspection in the isolated PR416 working copy. It records route annotations and SQL table tokens found in source text. It is not a runtime call graph: dynamic SQL, indirect service calls, views, database functions, triggers and frontend reachability may add dependencies. SQL token matches such as aliases or CTE names were filtered where obvious; every listed table must be checked against the DDL before schema activation.

## Pharmacy and platform source inventory

### `backend/src/main/java/com/dlmclinicflow/auth/AuthController.java`

**Routes:** @RequestMapping("/api/v1/auth"); @PostMapping("/login"); @PostMapping("/active-branch"); @PostMapping("/logout"); @PostMapping("/refresh"); @GetMapping("/me"); @GetMapping("/session"); @PostMapping("/change-password"); @PostMapping("/forgot-password"); @PostMapping("/reset-password")

**SQL table references:** app_users

### `backend/src/main/java/com/dlmclinicflow/auth/V2UserDetailsService.java`

**Routes:** No controller route annotations

**SQL table references:** app_users, roles, user_roles

### `backend/src/main/java/com/dlmclinicflow/core/AuthorizationService.java`

**Routes:** No controller route annotations

**SQL table references:** role_page_permissions, security_pages, user_roles

### `backend/src/main/java/com/dlmclinicflow/core/BillPdfRenderController.java`

**Routes:** @RequestMapping("/api/v1/bill-pdf"); @PostMapping(value = "/render", consumes = MediaType.TEXT_HTML_VALUE, produces = MediaType.APPLICATION_PDF_VALUE)

**SQL table references:** None detected

### `backend/src/main/java/com/dlmclinicflow/core/DocumentApiController.java`

**Routes:** @RequestMapping("/api/v1/documents"); @PostMapping(value="/upload", consumes=MediaType.MULTIPART_FORM_DATA_VALUE); @GetMapping; @GetMapping("/{id}"); @DeleteMapping("/{id}"); @GetMapping("/{id}/view")

**SQL table references:** doctors, documents, staff_resources

### `backend/src/main/java/com/dlmclinicflow/core/NotificationApiController.java`

**Routes:** @RequestMapping("/api/v1/notifications"); @GetMapping; @PostMapping; @PostMapping("/{id}/read")

**SQL table references:** app_users, notifications

### `backend/src/main/java/com/dlmclinicflow/core/OperationContextService.java`

**Routes:** No controller route annotations

**SQL table references:** app_users, branches, hospitals, user_branch_access

### `backend/src/main/java/com/dlmclinicflow/core/PublicBrandingController.java`

**Routes:** @GetMapping("/api/public/branding")

**SQL table references:** None detected

### `backend/src/main/java/com/dlmclinicflow/core/SecurityAccessController.java`

**Routes:** @RequestMapping("/api/v1/security"); @GetMapping("/roles"); @GetMapping("/pages"); @GetMapping("/roles/{roleId}/pages"); @PutMapping("/roles/{roleId}/pages/{pageCode}"); @GetMapping("/matrix"); @PostMapping("/roles/{roleId}/pages/{pageCode}/copy-from/{sourceRoleId}"); @GetMapping("/effective-access")

**SQL table references:** app_users, audit_events, role_page_permissions, roles, security_pages, user_roles

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyAccountingController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy/accounting"); @GetMapping("/accounts"); @GetMapping("/journals"); @GetMapping("/journals/{id}"); @GetMapping("/trial-balance"); @GetMapping("/accounts/{accountId}/ledger"); @PostMapping("/journals/{id}/reverse"); @PostMapping("/journals")

**SQL table references:** pharmacy_accounting_audit, pharmacy_accounts, pharmacy_journal_entries, pharmacy_journal_lines

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyBusinessAdminController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy/business-admin"); @GetMapping("/business"); @PutMapping("/business"); @GetMapping("/gst"); @PostMapping("/gst"); @PutMapping("/gst/{id}/status"); @GetMapping("/branches"); @PostMapping("/branches"); @PutMapping("/branches/{id}"); @GetMapping("/admin-users"); @PostMapping("/admin-users")

**SQL table references:** app_users, branches, hospitals, pharmacy_branch_code_sequence, pharmacy_branch_gst_mapping, pharmacy_business_profile, pharmacy_gst_registrations, roles, user_branch_access, user_roles

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInventoryControlController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy"); @GetMapping("/opening-stock"); @GetMapping("/opening-stock/{entryId}"); @PostMapping("/opening-stock"); @PostMapping("/opening-stock/{entryId}/post"); @GetMapping("/blocked-stock"); @PostMapping("/blocked-stock"); @PostMapping("/blocked-stock/{blockId}/release"); @PostMapping("/blocked-stock/{blockId}/dispose"); @GetMapping("/inventory/available-batches")

**SQL table references:** pharmacy_audit_log, pharmacy_medicines, pharmacy_opening_stock_entries, pharmacy_opening_stock_lines, pharmacy_stock_batches, pharmacy_stock_blocks, pharmacy_stock_ledger

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyInvoiceOcrController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy/purchases"); @PostMapping(value="/ocr-upload", consumes="multipart/form-data")

**SQL table references:** None detected

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy"); @GetMapping("/profile"); @PutMapping("/profile"); @GetMapping("/staff"); @GetMapping("/staff/{id}"); @PostMapping("/staff"); @PutMapping("/staff/{id}"); @PutMapping("/staff/{id}/status"); @GetMapping("/doctors"); @GetMapping("/doctors/{id}"); @PostMapping("/doctors"); @PutMapping("/doctors/{id}"); @PutMapping("/doctors/{id}/status"); @GetMapping("/categories"); @PostMapping("/categories"); @GetMapping("/medicines"); @GetMapping("/manufacturers"); @PostMapping("/manufacturers"); @PostMapping("/medicines"); @PutMapping("/medicines/{id}"); @GetMapping("/medicines/{id}/ingredients"); @GetMapping("/medicines/{id}/identifiers"); @GetMapping("/medicines/{id}/images/{imageType}"); @GetMapping("/medicines/{id}/gallery"); @PostMapping("/medicines/{id}/gallery"); @PutMapping("/medicines/{id}/gallery/{imageId}/primary"); @DeleteMapping("/medicines/{id}/gallery/{imageId}"); @GetMapping("/medicines/{id}/gallery/{imageId}"); @GetMapping("/suppliers"); @PostMapping("/suppliers"); @GetMapping("/customers/{id}"); @PutMapping("/customers/{id}/status"); @PutMapping("/customers/{id}"); @GetMapping("/customer-categories"); @GetMapping("/customers"); @PostMapping("/customers")

**SQL table references:** medicine_catalogue, medicine_catalogue_identifiers, medicine_catalogue_ingredients, medicine_catalogue_packages, medicine_product_image_gallery, medicine_product_images, pharmacy_categories, pharmacy_customer_categories, pharmacy_customers, pharmacy_doctors, pharmacy_manufacturers, pharmacy_medicines, pharmacy_profile, pharmacy_staff, pharmacy_suppliers

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyOperationsController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy"); @PostMapping("/sales"); @PostMapping("/sales/{saleId}/returns"); @PostMapping("/suppliers/{supplierId}/payments"); @PostMapping("/stock-counts"); @PostMapping("/stock-counts/{id}/approve"); @PutMapping("/inventory/batches/{batchId}/quality-status"); @GetMapping("/sales"); @GetMapping("/sales/{saleId}")

**SQL table references:** pharmacy_audit_log, pharmacy_customers, pharmacy_doctors, pharmacy_medicines, pharmacy_purchase_invoices, pharmacy_purchase_returns, pharmacy_sale_lines, pharmacy_sale_payments, pharmacy_sales, pharmacy_sales_return_lines, pharmacy_sales_returns, pharmacy_staff, pharmacy_stock_batches, pharmacy_stock_blocks, pharmacy_stock_count_lines, pharmacy_stock_count_sessions, pharmacy_stock_ledger, pharmacy_supplier_ledger, pharmacy_supplier_payment_allocations, pharmacy_supplier_payments, pharmacy_suppliers

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy"); @GetMapping("/purchases"); @GetMapping("/inventory"); @GetMapping("/inventory/medicine/{medicineId}/ledger"); @GetMapping("/inventory/summary"); @PostMapping("/purchases"); @PutMapping("/purchases/{id}/lines"); @GetMapping("/purchases/{id}"); @PostMapping("/purchases/{id}/post")

**SQL table references:** pharmacy_medicines, pharmacy_profile, pharmacy_purchase_invoices, pharmacy_purchase_lines, pharmacy_stock_batches, pharmacy_stock_blocks, pharmacy_stock_ledger, pharmacy_supplier_ledger, pharmacy_suppliers

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReportsController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy/reports"); @GetMapping("/sales-returns"); @GetMapping("/stock-ledger"); @GetMapping("/supplier-payments"); @GetMapping("/audit-trail"); @GetMapping("/sales-tax-lines"); @GetMapping("/purchase-tax-lines")

**SQL table references:** pharmacy_audit_log, pharmacy_customers, pharmacy_medicines, pharmacy_purchase_invoices, pharmacy_purchase_lines, pharmacy_sale_lines, pharmacy_sales, pharmacy_sales_returns, pharmacy_stock_batches, pharmacy_stock_ledger, pharmacy_supplier_payment_allocations, pharmacy_supplier_payments, pharmacy_suppliers

### `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReturnsController.java`

**Routes:** @RequestMapping("/api/v1/pharmacy"); @GetMapping("/purchase-returns"); @GetMapping("/purchase-returns/{id}"); @PostMapping("/purchase-returns"); @GetMapping("/suppliers/{id}/ledger"); @GetMapping("/inventory/alerts")

**SQL table references:** pharmacy_medicines, pharmacy_purchase_invoices, pharmacy_purchase_lines, pharmacy_purchase_return_lines, pharmacy_purchase_returns, pharmacy_stock_batches, pharmacy_stock_ledger, pharmacy_supplier_ledger, pharmacy_suppliers

## Shared platform tables observed

- `hospitals`, `branches`: tenant and operational branch root; Pharmacy business profile and branch APIs use them, and operation context resolves through them.
- `app_users`, `roles`, `user_roles`, `user_branch_access`: authentication identity, role assignment and branch access.
- `security_pages`, `role_page_permissions`, `permissions`, `role_permissions`: current security catalogue/authorization. This remains legacy-shaped and does not satisfy the target Pharmacy `NONE / VIEW / OPERATE` page registry.
- `audit_events`, `sessions`, `password_reset_tokens`, `schema_bootstrap`: platform audit/session/reset/bootstrap support. Static SQL consumers differ; preserve only after checking actual runtime and deployment requirements.
- `pharmacy_branch_code_sequence`: Pharmacy-specific branch code allocator.

## Clinic-only source families that must stay out of the Pharmacy bootstrap

`patients`, `bookings`, `journeys`, `journey_activities`, `queue_entries`, `clinical_care`, `vital_readings`, `doctors`, `doctor_*`, `staff_resources`, `scheduling_*`, `departments`, `specializations`, `branch_departments`, `services`, `service_charges`, `bills`, `bill_items`, `payments`, `supplementary_bills`, `investigation_*`, `procedure_*`, `prescriptions`, `prescription_items`, `clinic_settings`, `clinic_bill_configuration`, `documents`, `document_deliveries`, `notifications`, `medicines`, `pharmacy_transactions`. The last four may be shared/legacy-adjacent and need explicit ownership decisions before removal; they are not assumed Pharmacy tables just because of their names.

## Important unresolved dependencies

- `PharmacyBusinessAdminController` still uses `hospitals` as its business record and `branches` as branch records.
- `PharmacyBusinessAdminController` and employee/admin account flows currently use tenant-scoped `roles`; a platform-wide Super Admin marker must be represented separately and checked by authorization code.
- `AuthController` and `V2UserDetailsService` depend on the current user/role tables. The first-run flow must create exactly the shape expected by both.
- `OperationContextService` currently requires a branch for normal operations. The first-run Super Admin can receive the initial branch assignment so the current login contract remains intact.
- `AuthorizationService` currently checks old boolean permission columns. Do not claim `NONE / VIEW / OPERATE` enforcement until all Pharmacy endpoints and frontend routes are migrated.
- The mixed `CoreApiController` remains in the application context and exposes clinic routes. This manifest does not prove those routes are inaccessible; a later controller boundary/security gate is still required.

## Schema activation gate

Candidate schema must be validated on a disposable fresh PostgreSQL database, then every Pharmacy endpoint flow must be smoke-tested. The candidate is not wired into `spring.sql.init` until those checks pass. Clinic migrations remain archived and are not run by the candidate bootstrap.

## Follow-up source boundary notes

- The Pharmacy domain controllers are under `com.dlmclinicflow.pharmacy`; authentication is in `auth`; shared operation context and old page authorization remain under `core`.
- `AuthController` and `V2UserDetailsService` are part of the Pharmacy bootstrap dependency graph because the first-run user must be discoverable by the existing username/password login flow.
- `SecurityConfig` explicitly permits only the first-run status and first-admin routes in addition to the existing public routes. The setup controller itself is disabled by default and is conditionally registered only when `DLM_PHARMACY_FIRST_RUN_SETUP_ENABLED=true`.
- The candidate schema adds a case-insensitive global username unique index because the existing login lookup is global by username rather than tenant-qualified.
