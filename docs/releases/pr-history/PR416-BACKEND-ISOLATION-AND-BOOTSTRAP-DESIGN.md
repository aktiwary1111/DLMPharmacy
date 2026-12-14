# PR416 — Backend Isolation and Pharmacy Bootstrap Design

## Status

**Partially implemented; clean Pharmacy schema and first-run Super Admin are NOT implemented or verified.** This document records the safe boundary discovered before making schema or onboarding changes.

## Backend isolation change completed in this pass

A shared API exception type now lives in `com.dlmclinicflow.api.AppApiException`. `ApiExceptionHandler` handles this base type. The legacy `CoreApiController.ApiException` remains as a compatibility subclass so retained clinic controllers continue to compile without a mass rewrite. `OperationContextService` and `AuthorizationService` now throw `AppApiException` directly and no longer depend on the monolithic clinic `CoreApiController` for error construction.

This is a first decoupling seam, not a claim that all Pharmacy dependencies have been extracted. `OperationContextService` still reads the current shared tenancy model (`hospitals`, `branches`, `app_users`, `user_branch_access`); `AuthorizationService` still reads the existing clinic-shaped permission model. These must be replaced or adapted as part of the agreed Pharmacy RBAC migration, not deleted prematurely.

## Confirmed blockers to a clean Pharmacy schema

1. The retained `schema.sql` is still a mixed ClinicFlow/Pharmacy schema. Its first section creates clinic settings and clinic bill configuration; later bootstrap inserts a demo hospital, clinic service catalog, clinic settings, clinic roles, and a fixed `admin` user.
2. The schema explicitly documents the development credential `admin / Admin@123`, inserts a fixed password hash, and creates the associated role and branch access. This is unacceptable for a secure Pharmacy first-run setup and must not be carried into a clean Pharmacy bootstrap.
3. Pharmacy controllers currently use the `hospitals` and `branches` tenant hierarchy. `PharmacyBusinessAdminController` also creates login users directly and allows `SUPER_ADMIN` to be assigned within a hospital, which is not equivalent to the agreed platform-wide Super Admin boundary.
4. `AuthController` assumes `app_users`, `roles`, `user_roles`, `user_branch_access`, and hospital/branch context exist before login. It has no first-run enrollment state or atomic setup lock.
5. The current security filter permits `/api/v1/auth/**` without authentication. A first-run setup endpoint therefore needs a database-backed one-time state transition, concurrency protection, strict validation, and must permanently close after setup. It must not be an ordinary unauthenticated user-creation endpoint.
6. The current `security_pages` and `role_page_permissions` catalogue is clinic-oriented and uses operation booleans. It does not implement the agreed Pharmacy page registry and `NONE / VIEW / OPERATE` permission model. A new schema cannot safely seed final Pharmacy role grants until the full active Pharmacy page inventory is established.
7. The backend package still contains mixed `CoreApiController` endpoints and clinic-specific controllers/services. The Pharmacy controllers are separately namespaced, but shared platform/auth/tenant services and some document/PDF/email functionality still live under `core`.

## Required target architecture

- `com.dlmclinicflow.platform`: tenant/business identity, branch context, common API error contract, audit primitives.
- `com.dlmclinicflow.security`: authentication, password lifecycle, session handling, role assignment, page permission enforcement, branch scope.
- `com.dlmclinicflow.pharmacy`: Pharmacy domain controllers and services only.
- `com.dlmclinicflow.clinic`: retained legacy clinic modules, excluded from Pharmacy runtime once endpoint dependencies are proven absent.
- Shared document delivery/PDF/email components should move to a neutral `documents` or `delivery` package only after their callers and storage contracts are inventoried.

No bulk package move is justified until controller-to-service and active frontend API dependency mapping is complete.

## Secure first-run Super Admin lifecycle (target, not yet implemented)

1. A clean database starts with a singleton `platform_setup_state` row marked `NOT_CONFIGURED`; no default user, password, token, or demo tenant is inserted.
2. Only the setup-status endpoint is public. Setup is enabled only while state is `NOT_CONFIGURED` and there are zero platform administrators.
3. The first-run setup POST executes in one transaction and locks the singleton setup row (`SELECT ... FOR UPDATE`). It validates business identity, first branch, Super Admin identity, and a strong password; checks normalized username/email uniqueness; hashes the password with the configured `PasswordEncoder`; creates business, branch, user, platform-wide `SUPER_ADMIN` role assignment, and audit event; then marks setup `CONFIGURED` with timestamp and initiating user.
4. The setup transition is one-way. Concurrent requests serialize on the setup row; the loser receives conflict. Any later setup POST receives conflict, even if the caller is unauthenticated.
5. The initial Super Admin must change the temporary password only if a temporary password was intentionally issued; preferred first-run flow is the Super Admin chooses their own password at setup, so no static or generated secret is returned.
6. Platform-wide Super Admin is stored distinctly from tenant-scoped Admin. Tenant Admin cannot create or assign Super Admin, edit global role templates, or configure global page permissions.
7. There is no public reset path that silently creates a new Super Admin. Recovery must be a separately authenticated, audited, operator-controlled procedure.
8. Setup endpoints are rate-limited at the edge/application layer, do not reveal whether usernames/emails exist, and do not log passwords or credential payloads.

## Clean schema construction gates

Before replacing `schema.sql`, produce a table/column dependency manifest from every Pharmacy controller/service SQL statement, auth flow, and active frontend API. The manifest must distinguish:
- Pharmacy-owned tables;
- neutral platform tables (businesses, branches, users, sessions, roles, page registry, role grants, audit, setup state, sequences);
- retained clinic-only tables;
- legacy migration-only objects.

Then construct a new Pharmacy bootstrap in dependency order, with no clinic tables, demo hospital, fixed user, clinic seeds, or hardcoded credentials. Keep historical migrations archived but exclude clinic-only migrations from the Pharmacy execution path only after proving the active migration runner and deployment strategy. Fresh-database initialization must be tested against PostgreSQL before changing the default startup path.

## Explicit non-claims

- No new clean Pharmacy schema has been produced or run.
- No first-run Super Admin endpoint or schema transition has been implemented.
- No PostgreSQL instance is available in this environment for schema validation.
- Maven is unavailable in this environment; Java compilation and Spring integration tests have not run.
- No clinic tables or user data have been dropped or altered in a live database.
