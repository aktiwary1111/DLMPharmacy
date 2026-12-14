# PR416 — Platform Super Admin separation change report

## Objective
Separate platform-wide Super Admin authority from tenant/business roles. A platform administrator must not be created as a tenant role, and a tenant administrator must not gain platform authority by receiving a role code.

## Source changes

1. `backend/src/main/java/com/dlmclinicflow/setup/FirstRunSetupController.java`
   - First-run setup now assigns the initial user the business-scoped `ADMIN` role.
   - Platform-wide authority is granted only by inserting the user's immutable UUID into `platform_super_admins`.
   - Setup success text identifies the account as Platform Super Admin.
   - Removed creation/assignment of a tenant `SUPER_ADMIN` role in this flow.

2. `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyBusinessAdminController.java`
   - Business administration authorization now requires an active user and an active role belonging to the same business.
   - Business-wide profile, GST, branch and admin-user management is restricted to `ADMIN` / `PHARMACY_ADMIN`; `BRANCH_ADMIN` is not treated as business-wide administrator.
   - Role listing joins are constrained to the user's business.
   - Admin-user creation permits only `ADMIN` and `BRANCH_ADMIN`, requires at least one valid branch in the same business, and always creates a non-reporting tenant account. Platform Super Admin provisioning remains exclusively in first-run setup/platform authority storage.

3. `backend/src/main/java/com/dlmclinicflow/core/DoctorAdminController.java`
   - Local administrator-role check now requires the role's `hospital_id` to match the user.

4. `backend/src/main/java/com/dlmclinicflow/core/StaffResourceAdminController.java`
   - Local administrator-role check now requires the role's `hospital_id` to match the user.

## Static verification performed

- Confirmed first-run setup inserts the initial user into the business `ADMIN` role and separately inserts its UUID into `platform_super_admins`.
- Confirmed first-run setup no longer creates a tenant `SUPER_ADMIN` role.
- Confirmed tenant admin-user creation rejects `SUPER_ADMIN` and `BRANCH_ADMIN` cannot pass the business-wide administration gate.
- Confirmed business-admin role lookups constrain `roles.hospital_id` to `app_users.hospital_id`.
- Confirmed Doctor Admin and Staff Resource Admin role checks include the same-business join predicate.
- Confirmed the only remaining `SUPER_ADMIN` authority assignment in login aggregation is derived from `platform_super_admins`.

## Not verified

- Maven compilation/unit tests: not run; Maven and Maven wrapper are unavailable in this environment.
- PostgreSQL schema execution, transaction and concurrency tests: not run; PostgreSQL tools/server are unavailable.
- Authentication, admin API and cross-business integration tests: not run.
- UI role-editor compatibility: not run. Existing UI may still display legacy `SUPER_ADMIN` labels; API now rejects tenant assignment of that role.

## Remaining limitations

- Platform Super Admin still receives an authority in the Spring Security principal, but platform-only API boundaries and a dedicated platform administration surface are not yet implemented end-to-end.
- Existing databases may contain legacy tenant `SUPER_ADMIN` roles and assignments. A reviewed migration is required; this source change does not delete or rewrite existing production data.
- This does not complete full page-level `NONE / VIEW / OPERATE` enforcement or branch-level data isolation across all endpoints.
- No release ZIP is produced.
