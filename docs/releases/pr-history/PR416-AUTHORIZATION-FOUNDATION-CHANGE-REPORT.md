# PR416 — Authorization Foundation Change Report

## Scope

This change is deliberately limited to the shared `AuthorizationService`. It does not yet enable page-level enforcement on all Pharmacy controllers, change role configuration APIs, or introduce a new database schema.

## Defect addressed

The previous `hasPageAccess`, `canOperation`, and `canReadScope` queries joined `user_roles` to `role_page_permissions` without proving that the assigned role belongs to the authenticated user's current business (`hospital_id`). The role table is tenant-owned (`roles.hospital_id`), so authorization must include that ownership boundary.

## Changes

File: `backend/src/main/java/com/dlmclinicflow/core/AuthorizationService.java`

- `hasPageAccess`: now joins `roles` and `app_users`, requires an active role, active user, and matching `roles.hospital_id = app_users.hospital_id = current hospital`.
- `canOperation`: applies the same tenant and active-state constraints before evaluating the requested legacy operation flag.
- `canReadScope`: applies the same tenant and active-state constraints before evaluating read-scope flags.
- Added `hasPageLevel` and `requirePageLevel` for the agreed `NONE / VIEW / OPERATE` vocabulary, temporarily derived from existing legacy columns. `NONE` never grants access; `VIEW` requires enabled page access; `OPERATE` additionally requires at least one configured operation flag.
- Existing `requirePage` and `requireOperation` signatures remain unchanged for compatibility.

## Verification performed

- Source inspection confirms each of the three existing permission queries now joins `roles` and `app_users` and checks tenant equality and active status.
- Source inspection confirms invalid level strings fail closed and `NONE` is denied.
- `git diff --check`: not available as this extracted working directory has no Git metadata.
- Maven compilation/tests: not run; Maven is unavailable in this environment.
- PostgreSQL query execution/integration tests: not run; `psql` and a connected database are unavailable here.

## Important limitations

1. This is a foundation hardening change, not complete RBAC implementation.
2. Existing `role_page_permissions` columns remain the source of truth; no canonical persisted `NONE/VIEW/OPERATE` column has been introduced.
3. `OPERATE` is currently derived from legacy operation flags. This must be reviewed against each endpoint's specific operation before enforcement.
4. The existing principal-to-user lookup in `OperationContextService.userId` selects the earliest active account matching a username across all hospitals. Since usernames are only unique within a hospital, this is a separate tenant-identity ambiguity that must be resolved using an authenticated immutable user ID before claiming tenant isolation complete.
5. No Pharmacy controller-wide enforcement changes are included. Do not treat this change alone as production-ready authorization.
