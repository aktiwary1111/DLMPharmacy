# PR416 — Immutable authenticated identity change report

## Scope

This change removes username-based resolution of the current authenticated user from the authentication/session context and the audited controller call sites. The authenticated identity now carries the immutable `app_users.id` UUID.

## Changes

- Added `AuthenticatedPharmacyUser`, a `UserDetails` principal carrying the immutable user UUID, username, password hash, account state and authorities.
- Updated `V2UserDetailsService` to return that principal, limit lookup to two rows, and reject ambiguous usernames instead of selecting the earliest account. Role aggregation now requires `roles.hospital_id = app_users.hospital_id`.
- Updated `OperationContextService.userId()` to obtain the UUID from the authenticated principal and revalidate that the account remains active.
- Updated login, `/me`, and change-password paths to use the authenticated UUID rather than re-querying by username.
- Updated Security Access identity and administrator-role resolution to use the immutable UUID and require role/business ownership alignment.
- Replaced username-to-ID resolution in Core API, Booking, Notification, Investigation, Scheduling Owner, Staff Resource Admin and Doctor Admin paths with authenticated principal identity.
- Added `platform_super_admins` to the default `schema.sql` so an existing platform-wide marker remains queryable after the first-run setup endpoint is disabled. The Pharmacy candidate schema already contains this marker.

## Files changed in this identity pass

1. `backend/src/main/java/com/dlmclinicflow/auth/AuthenticatedPharmacyUser.java` — added.
2. `backend/src/main/java/com/dlmclinicflow/auth/V2UserDetailsService.java`
3. `backend/src/main/java/com/dlmclinicflow/auth/AuthController.java`
4. `backend/src/main/java/com/dlmclinicflow/core/OperationContextService.java`
5. `backend/src/main/java/com/dlmclinicflow/core/SecurityAccessController.java`
6. `backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java`
7. `backend/src/main/java/com/dlmclinicflow/core/BookingApiController.java`
8. `backend/src/main/java/com/dlmclinicflow/core/NotificationApiController.java`
9. `backend/src/main/java/com/dlmclinicflow/core/InvestigationApiController.java`
10. `backend/src/main/java/com/dlmclinicflow/core/SchedulingOwnerApiController.java`
11. `backend/src/main/java/com/dlmclinicflow/core/StaffResourceAdminController.java`
12. `backend/src/main/java/com/dlmclinicflow/core/DoctorAdminController.java`
13. `backend/src/main/resources/db/schema.sql`

## Static verification performed

- Passed brace-balance checks on all 13 Java/schema files in scope.
- Passed source scan confirming no remaining Java query pattern that resolves `app_users.id` by `LOWER(username)` in the backend source tree.
- Passed assertions that the authentication service rejects ambiguous usernames, constructs the immutable principal, and constrains role joins to the same business.
- Passed assertion that `OperationContextService` reads the authenticated principal UUID and revalidates active account state.
- Passed assertion that the default schema contains the platform Super Admin marker table.

## Important limitation: ambiguous username sign-in

The existing login request accepts username and password only, while the database allows the same username in different businesses. This implementation deliberately rejects a username that matches multiple businesses; it does not choose an arbitrary tenant. A business-qualified login selector (for example, business code plus username) remains a required follow-up if cross-business duplicate usernames are intended to be supported for sign-in.

## Not verified

- Maven compilation/unit tests: not run; Maven and a Maven wrapper are not available in this environment.
- PostgreSQL schema execution or migration: not run; no PostgreSQL server/client is available here.
- Login/session/API integration tests: not run.
- Browser/E2E tests: not run.

This is an identity-foundation source change only. It does not complete Platform Super Admin separation, page-level `NONE/VIEW/OPERATE` enforcement across every controller, or branch/business data-scope enforcement. No release ZIP is produced.
