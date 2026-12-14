# PR416 — Pharmacy clean schema candidate manifest

## Candidate status

Generated a separate Pharmacy-only bootstrap candidate from the existing schema DDL. It is deliberately not wired into `application.yml` and has not been executed. It excludes clinic domain tables, the ClinicFlow demo hospital, fixed `admin / Admin@123` user, clinic service seeds, and clinic migration statements. It retains the existing `hospitals` tenant root because active Pharmacy APIs and the operation context still require it.

## Included table families

- Tenant/platform: `hospitals`, `branches`, `roles`, `permissions`, `role_permissions`, `app_users`, `user_roles`, `user_branch_access`, `security_pages`, `role_page_permissions`, `audit_events`, `sessions`, `password_reset_tokens`, `schema_bootstrap`, `reference_data`.
- Pharmacy domain: all Pharmacy-prefixed tables except the legacy `pharmacy_transactions` table, plus medicine catalogue, units, ingredients, identifiers, aliases, packages, manufacturers and product-image tables.
- First-run: `platform_setup_state` singleton and `platform_super_admins` global identity marker.

## Explicit exclusions and limitations

- `pharmacy_transactions` is excluded because its foreign keys point to clinic `patients` and `journeys`; no active Pharmacy controller dependency was found in the static scan. Recheck frontend and deployment scripts before activation.
- `documents`, `document_deliveries`, `notifications`, legacy `medicines`, and clinic `doctors` are excluded from this candidate; if an active Pharmacy route uses these indirect services, the dependency manifest must be amended before activation.
- Current legacy `security_pages` and `role_page_permissions` DDL is retained only for compatibility. It is not the final Pharmacy page registry or `NONE / VIEW / OPERATE` implementation.
- The candidate is not a migration for an existing database and must not be run against production. It is for a disposable fresh database only after PostgreSQL validation.

## Validation status

- Static foreign-key closure across extracted table definitions: passed (all referenced tables included).
- PostgreSQL parser/initialization: not run (`psql` unavailable).
- Maven/Spring startup: not run (`mvn` unavailable).
- API smoke tests and browser tests: not run.

## Bootstrap behaviour implemented in source

- `GET /api/v1/setup/status` reports whether first-run setup is complete.
- `POST /api/v1/setup/first-admin` is a one-time transactional action. It locks the singleton setup row with `FOR UPDATE`, refuses configured state or an existing active platform Super Admin, validates the username and password, hashes the password with the configured BCrypt `PasswordEncoder`, creates the initial business and `MAIN` branch, seeds the agreed initial role catalogue, assigns the first Super Admin, records the global marker and audit event, and closes setup.
- The initial role catalogue seeded for the business is Super Admin, Admin, Pharmacist, Delivery Executive, Accountant, Inventory Manager and Store Manager. Only the initial Super Admin is assigned to the first user.
- `platform_super_admins` is the distinct global identity marker. `V2UserDetailsService` recognizes that marker only when the clean-schema setup feature flag is enabled.
- `DLM_PHARMACY_FIRST_RUN_SETUP_ENABLED` defaults to `true`; the one-time endpoint is guarded by the singleton `platform_setup_state` row and an active-Super-Admin check. The active schema now creates this state table idempotently. Existing installations with an active Super Admin are marked CONFIGURED and cannot reopen setup.

## Security boundary not yet complete

The one-time enrollment itself is protected against replay and concurrent setup requests, and no default password is created. However, platform-wide cross-business administration is not yet fully enforced across all APIs: existing `OperationContextService`, `PharmacyBusinessAdminController`, and other tenant-scoped endpoints still derive a single `hospital_id` from the logged-in user. The marker and authority establish identity, not yet cross-tenant authorization. Complete the business selector/context and platform-scope authorization before treating this account as a fully operational all-business Super Admin. Apply request rate limiting at the reverse proxy/API gateway before exposing setup to the public internet.

## Static validation findings

- The Pharmacy/auth/context SQL scan identified 52 table-name tokens across the inspected Java source files. All 52 are present in the candidate after adding `pharmacy_customer_categories`.
- The retained mixed schema contains an `ALTER TABLE pharmacy_customers ... REFERENCES pharmacy_customer_categories(category_code)` statement but no `CREATE TABLE pharmacy_customer_categories` definition. The candidate supplies that missing table and a minimal `RETAIL` category seed so the current customer endpoints have a schema target.
- Candidate has 62 `CREATE TABLE` definitions, including the two first-run platform tables. Foreign-key targets are present and table creation order is topologically valid in the static check.
- Pharmacy stock-ledger append-only and accounting journal integrity functions/triggers are carried into the candidate. The GTIN validation function and medicine SKU sequence are also included before the constraints/defaults that use them.
- Candidate includes minimal reference data (customer/product categories, medicine units, chart of accounts and Pharmacy profile) but no demo tenant, default user, sample customer, medicine or transaction.
