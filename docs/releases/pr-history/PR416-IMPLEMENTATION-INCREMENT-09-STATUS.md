# PR416 — Implementation Increment 09 Status

Date: 2026-12-07
Source baseline: `DLM-Pharmacy-PR416-CoreApiController-Cleanup (2).zip`

## Implemented in this increment

1. Added `OperationContextService.isPlatformSuperAdmin` and `requirePlatformSuperAdmin`. Platform authority is derived exclusively from an active `platform_super_admins` allow-list row keyed by the authenticated immutable UUID.
2. Changed global Security Access administration endpoints to require the platform allow-list authority. Tenant `ADMIN` and `BRANCH_ADMIN` role codes no longer grant access to global role/page permission configuration.
3. Hardened `/effective-access` aggregation to include only active users and active roles belonging to the same business as the user.
4. Disabled hospital-wide read grants in the Security Access API: `HOSPITAL` is no longer an accepted default read scope, saves force `allow_hospital_read=false`, matrix/read responses report it as false, and role-copy operations do not copy the legacy hospital-wide grant.
5. Added a repeatable static verifier at `verification/pr416/verify-platform-security-boundary.py`.

## Files changed

- `backend/src/main/java/com/dlmpharmacy/core/OperationContextService.java`
- `backend/src/main/java/com/dlmpharmacy/core/SecurityAccessController.java`
- `backend/src/main/java/com/dlmpharmacy/core/AuthorizationService.java`
- `verification/pr416/verify-platform-security-boundary.py`

## Verification

- `python verification/pr416/verify-platform-security-boundary.py`: **6/6 passed**.
- Maven/Java compilation and Maven tests: **not run**; Maven is not installed in this environment.
- PostgreSQL schema execution and integration tests: **not run**; no PostgreSQL client/server is available in this environment.

## Remaining PR416 blockers — explicitly not represented as completed

The source archive's actual candidate schema still contains `hospital_id` on `app_users`, `branches`, and `roles`, and the four transactional controllers remain unscoped in this source baseline:

- `PharmacyPurchaseController`
- `PharmacyInventoryControlController`
- `PharmacyReturnsController`
- `PharmacyReportsController`

The purchase, stock batch, stock ledger, opening-stock, blocked-stock, returns, supplier-ledger, supplier and audit persistence paths still require branch ownership columns, same-branch constraints, active-branch predicates, and branch A/B integration tests. Business Admin still depends on hospital-root profile/GST/user/branch storage. The candidate schema has **not** been activated or applied. No live database was modified.

This is a real implementation increment, **not a complete PR416 implementation and not a release-ready package**. The ZIP is a working-source handoff only; release approval remains blocked until the listed source and runtime work is completed and verified.
