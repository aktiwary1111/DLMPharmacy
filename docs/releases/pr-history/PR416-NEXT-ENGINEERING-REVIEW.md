# PR416 — Next Engineering Review (RBAC and Bootstrap Gate)

## Scope reviewed
Source inspection of the clean schema candidate, first-run setup controller, authentication user-details service, Spring Security filter chain, legacy SecurityAccessController, PharmacyBusinessAdminController, and current application SQL initialization configuration.

## Confirmed findings

### 1. First-run Super Admin is not yet the global permission administrator
`setup/FirstRunSetupController.java` creates a tenant-scoped `SUPER_ADMIN` role and separately inserts the user into `platform_super_admins` (lines 98–109). Authentication conditionally adds `ROLE_SUPER_ADMIN` when that marker is active (`auth/V2UserDetailsService.java`, lines 34–44).

However, `core/SecurityAccessController.java` `requireAdmin` accepts only role codes `ADMIN` and `BRANCH_ADMIN` (lines 18–22). It does not consult `platform_super_admins`. Therefore the first-run Super Admin cannot use the existing role/page security APIs even though the user has the global marker. This conflicts with the agreed Super Admin-only global permission configuration.

### 2. Bootstrap grants only one legacy page permission
`FirstRunSetupController.java` lines 107–108 inserts a permission row only for `PHARMACY_ACCOUNTING`. The candidate schema seeds that page but does not yet contain the complete Pharmacy page registry. Other Pharmacy pages are not provisioned for the first Super Admin through this legacy page-permission table. Do not infer that the new Super Admin can access every page from the role marker alone; endpoint-level authorization still needs explicit enforcement.

### 3. Business-admin role check treats tenant SUPER_ADMIN as admin
`pharmacy/PharmacyBusinessAdminController.java` lines 22–25 accepts any assigned `SUPER_ADMIN` role, alongside Admin roles. This is a tenant-scoped role lookup, not a check of the platform-wide marker. The implementation currently conflates a tenant role code with platform-wide authority. A user with a tenant `SUPER_ADMIN` role could pass this controller's admin check without being in `platform_super_admins`.

### 4. Existing application startup still loads the mixed schema
`application.yml` lines 19–22 still has `spring.sql.init.mode: always` and `schema-locations: classpath:db/schema.sql`. The Pharmacy candidate is not active. Enabling first-run setup against the current active schema is unsafe because it assumes candidate-only setup tables and a Pharmacy-clean environment. The candidate must not be activated until its PostgreSQL execution and application compatibility tests pass.

### 5. RBAC model remains legacy-shaped
The candidate retains `security_pages` and `role_page_permissions` with boolean operation columns and branch-read scopes. This does not implement the agreed page-level `NONE / VIEW / OPERATE` model, full stable `page_key` registry, parent menu/submenu derivation, or enforcement across every Pharmacy endpoint.

## Safe next implementation sequence

1. Build the authoritative Pharmacy route/page registry from `frontend/core/ApplicationRouter.js`, each page module's actual internal routes/forms, and every Pharmacy controller route. Distinguish navigation destinations from internal create/edit/view routes.
2. Map every page key to its backend endpoints and classify each endpoint as read, operate, or privileged administration. Identify endpoints without authorization checks.
3. Define a platform authority service that checks `platform_super_admins` directly; do not treat a tenant role code as platform authority.
4. Update global role/permission configuration endpoints to require the platform marker. Keep tenant Admin operations separately scoped to their authorized business/branches.
5. Design a migration from legacy boolean permissions to the agreed `NONE / VIEW / OPERATE` page grants. Do not silently infer grants from the old schema.
6. Apply the new model to every Pharmacy endpoint and direct-route entry point; test deny-by-default and branch/business scope independently.
7. Only then revise first-run role grants and bootstrap semantics. The initial Super Admin must be able to configure global access, but ordinary tenant Admins must not.
8. Keep `schema.sql` active until candidate DDL has been executed on PostgreSQL and the full app boots against it.

## Verification limits

- This review is source inspection only.
- PostgreSQL execution, Maven compilation, Spring startup, API authorization tests, and browser workflows have not been run in this environment.
- No application source or active schema was changed during this review.
- No release ZIP was created.

## Decision
PR416 remains in engineering, not release-ready. The next concrete deliverable should be the complete Pharmacy page-to-endpoint authorization inventory, followed by the platform-authority/RBAC implementation plan and source changes.
