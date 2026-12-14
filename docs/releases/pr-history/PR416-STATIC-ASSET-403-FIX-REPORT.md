# PR416 Static Asset HTTP 403 Fix Report

## Scope
Correct the browser-visible failure where frontend JavaScript, CSS, image, and font resources returned HTTP 403, leaving the DLM Pharmacy shell partially rendered.

## Root-cause assessment
The existing `SecurityFilterChain` already declared static-file URL patterns as `permitAll`, but the browser still received 403 for nested frontend assets such as `AdminUsers/AdminUsers.js`, `BranchManagement/BranchManagement.js`, and `core/ApplicationRouter.js`. To make the intended boundary explicit and avoid those static requests entering the authentication filter chain, a dedicated `WebSecurityCustomizer` now ignores only the application shell and file-based static resource extensions.

## Change made
- `backend/src/main/java/com/dlmpharmacy/config/SecurityConfig.java`
  - Added `WebSecurityCustomizer` for root and nested static resources: HTML shell routes and `.js`, `.css`, image, font, and source-map files.
  - Kept `/api/**` out of the ignored matcher list. API requests continue through the existing `SecurityFilterChain`, and authenticated/role/page/branch authorization remains enforced by the existing API security components.

## Preserved
- Existing `application.yml`, including the password placeholder the operator fills locally.
- Existing PostgreSQL schema and database bootstrap behavior; no database is dropped or reset.
- Previous `DatabaseBootstrap.env(...)` compile correction.
- Existing authorization interceptors and branch context filter.

## Validation performed here
- Confirmed the prior compile-fix source contains the `env(String, String)` helper.
- Confirmed the new ignored matchers are restricted to shell/static file paths and do not include `/api/**`.
- Confirmed ZIP archive integrity after packaging.

## Not verified here
- Maven compile/test was not run in this environment.
- No live PostgreSQL instance or browser session is available here; therefore no claim is made that the login page, full application shell, or navigation has been runtime-verified.
- On the next local run, verify that the previously failing JS/CSS requests return HTTP 200 and that API endpoints still return authentication/authorization responses as appropriate.

## Safety note
Do not drop, recreate, or manually alter the existing database for this static-resource correction.
