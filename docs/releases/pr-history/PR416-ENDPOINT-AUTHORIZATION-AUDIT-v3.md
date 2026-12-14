# PR416 — Pharmacy Endpoint Authorization Audit v3

**Scope:** Static source inspection of the active Pharmacy backend controllers and Spring Security configuration in the PR416 isolated working copy.  
**Status:** Audit findings only. No authorization behavior was changed in this pass.

## 1. Executive finding

Spring Security currently applies a global authenticated-user requirement to non-public routes (`SecurityConfig.java`, `authorizeHttpRequests`: `.anyRequest().authenticated()`). That establishes authentication, but it does not enforce the agreed Pharmacy page-level `NONE / VIEW / OPERATE` policy.

A static scan of the nine Pharmacy controller classes found **89 request-mapping handlers** and **3 explicit `requirePage` / `requireOperation` call sites**, all in `PharmacyAccountingController`. The other eight controllers have no direct calls to those methods. This is a high-priority authorization gap requiring method-by-method review and remediation.

This scan does not prove every endpoint is exploitable: authentication, SQL predicates, controller-specific checks and shared filters must be considered. It does establish that page/operation authorization is not consistently enforced at controller method level.

## 2. Controller coverage

| Controller | Request handlers | Explicit page/operation guard call sites | Static assessment |
|---|---:|---:|---|
| PharmacyMasterDataController | 35 | 0 | No explicit page/operation guards |
| PharmacyPurchaseController | 8 | 0 | No explicit page/operation guards |
| PharmacyOperationsController | 8 | 0 | No explicit page/operation guards |
| PharmacyInventoryControlController | 9 | 0 | No explicit page/operation guards |
| PharmacyReturnsController | 5 | 0 | No explicit page/operation guards |
| PharmacyReportsController | 6 | 0 | No explicit page/operation guards |
| PharmacyBusinessAdminController | 10 | 0 | Uses local `admin(request)` gate; must verify its role/scope semantics |
| PharmacyInvoiceOcrController | 1 | 0 | No explicit page/operation guards |
| PharmacyAccountingController | 7 | 3 | Journal create/reverse and shared branch/page helper have explicit checks; read methods need review |
| **Total** | **89** | **3** | **Coverage insufficient for agreed RBAC** |

Call-site counts are not endpoint coverage percentages: one helper call may be shared by multiple methods, and the audit must verify each handler individually.

## 3. Confirmed security configuration

`backend/src/main/java/com/dlmclinicflow/config/SecurityConfig.java`:

- Public: health endpoints, auth endpoints, setup status/first-admin endpoints, public branding, static frontend assets.
- All other routes: `.anyRequest().authenticated()`.
- No URL-level mapping from Pharmacy route families to page permissions is present in this configuration.

`backend/src/main/java/com/dlmclinicflow/core/AuthorizationService.java`:

- Existing page authorization uses `security_pages`, `role_page_permissions`, `user_roles` and `page_enabled`.
- Operation authorization maps legacy operation names (`CREATE`, `EDIT`, `UPDATE`, `DELETE`, etc.) to boolean columns.
- It does not implement the agreed `NONE / VIEW / OPERATE` contract as a first-class permission level.
- Page authorization is only effective when invoked by the endpoint/service path; global authentication alone does not call it.

`backend/src/main/java/com/dlmclinicflow/core/OperationContextService.java`:

- User identity is resolved from the authenticated principal to `app_users`.
- Business/hospital scope is derived from `app_users.hospital_id`.
- Active branch must be present in session and is validated against `user_branch_access`.
- Branch view/operate checks are available, but Pharmacy handlers must call them and constrain SQL reads/writes to authorized branch/business scope.
- The current single `hospital_id` context does not by itself implement platform-wide Super Admin cross-business administration or business/tenant switching.

## 4. High-priority endpoint families requiring guards

The following are especially sensitive because they mutate master data, money, inventory or access control:

- Master data: staff, doctors, medicine create/update, supplier create, customer create/update/status, medicine gallery upload/delete/primary image.
- Purchases: invoice draft create, line replacement, invoice posting (goods receipt), which creates/updates batches and stock ledger.
- Operations: sales posting, sales returns, supplier payments, stock-count creation/approval, batch quality status.
- Inventory control: opening-stock create/post, blocked-stock create/release/dispose.
- Purchase returns: return creation and related stock/supplier ledger effects.
- Business administration: business profile, GST registrations, branch create/update, user creation and role assignment.
- OCR: invoice OCR processing and upload path.
- Reports: sales returns, stock ledger, supplier payments, audit trail and tax reports; read access still needs page and branch scope.

## 5. Specific architectural risks

### 5.1 Authentication is not authorization

A logged-in user may reach any non-public endpoint unless that handler or another verified security layer checks the user's page and operation rights. Do not treat `.authenticated()` as sufficient protection.

### 5.2 Existing operation vocabulary does not match the approved model

The existing permission schema has separate boolean operation flags and legacy clinic-style scopes. The approved Pharmacy model is `NONE`, `VIEW`, `OPERATE`, with parent navigation visibility derived from child pages. A deliberate migration/compatibility plan is required; do not translate booleans mechanically without defining which business operations `OPERATE` permits on each page.

### 5.3 Branch and business scope must be explicit

The presence of `hospital_id` predicates in some SQL statements is useful but insufficient as a universal guarantee. Every endpoint must be checked for:
- business ownership of the requested record;
- branch association and authorized read scope;
- active-branch enforcement for writes;
- prevention of cross-business IDOR via caller-supplied IDs;
- reports and aggregate queries that may omit branch filters.

### 5.4 Business Admin is a separate risk area

`PharmacyBusinessAdminController` uses a local `admin(request)` check. Its role semantics must be inspected and replaced/aligned with the agreed split:
- Platform Super Admin: global role/menu/permission configuration and platform-wide administration.
- Business Admin: administration only inside authorized business and branch scope; cannot grant platform privileges or change global permission templates.

The current controller allows a tenant role string `SUPER_ADMIN` in admin-user creation. That must not be confused with the separate platform Super Admin identity marker.

### 5.5 First-run routes

`/api/v1/setup/status` and `/api/v1/setup/first-admin` are public by design for first-run onboarding. Their internal feature flag, single-use lock, race handling, input validation, rate limiting and post-bootstrap closure must be verified. A public route must not remain usable after initialization.

## 6. Required remediation design before code changes

1. Finalize stable `page_key` values for every actual Pharmacy page and internal workflow.
2. Build an endpoint-to-page-to-operation map for all 89 handlers, including shared endpoints and multi-page consumers.
3. Introduce a single server-side authorization contract with `NONE`, `VIEW`, `OPERATE`; define which endpoint verbs/actions require each level.
4. Enforce authorization in backend service/controller paths, not only in frontend navigation.
5. Apply business and branch scoping independently of page permission. Every record ID must be checked against the authenticated user's authorized tenant and branch scope.
6. Implement distinct platform Super Admin authority using the platform identity marker; do not infer it from a tenant role string.
7. Keep Employee master data separate from login User/Role/Branch Access records.
8. Add automated negative tests: direct URL/API denial, wrong business, wrong branch, VIEW attempting write, NONE attempting read, and Admin attempting global permission changes.
9. Only then wire frontend navigation and the role configuration UI to effective server-side permissions.

## 7. No blanket patch applied

No controller authorization code was modified in this audit. Adding a generic guard to all `/api/v1/pharmacy/**` routes would be unsafe because:
- the same route prefix contains multiple page domains;
- some operations need branch context while business profile operations are business-scoped;
- some read endpoints are used by multiple screens;
- setup and authentication routes have distinct access requirements;
- a blanket mapping could accidentally block legitimate flows or authorize the wrong page.

## 8. Verification limitations

- Static source inspection only.
- No Maven build, Spring Boot startup, PostgreSQL integration, HTTP/API test, browser test or security penetration test was run in this pass.
- No claim is made that the current authorization system is secure or that the proposed remediation is implemented.

## 9. Next implementation unit

The next safe unit is the **endpoint-to-page-to-operation matrix**, followed by the unified authorization service design and targeted tests. Do not activate the Pharmacy candidate schema or expose first-run setup publicly until the security and clean-schema gates are satisfied.
