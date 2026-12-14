# PR420 — Login static-resource matcher, branding, and credential transport forensic repair

## Root cause established from source and supplied browser/console evidence

`SecurityConfig.java` registered patterns such as `/**/*.js`, `/**/*.css`, and `/**/*.png` through Spring Security's String-based `requestMatchers`. This project runs Spring Framework 6.2.11 / Spring Security 6.5.5. Spring 6's parsed `PathPattern` rejects `**` when additional pattern data follows it, producing the reported `PatternParseException: No more pattern data allowed after {*...} or ** pattern element`. The invalid matchers were present in both `WebSecurityCustomizer` and the authorization rules.

That request-time matcher failure explains why the login document could be returned while its CSS, JavaScript and image requests failed. The login HTML also had stale hard-coded Clinic/orthopedic fallback text, visible whenever the branding JavaScript did not execute.

The screenshot additionally showed credentials in the browser URL query string. The login form had no explicit `method`, so a native form submission (for example, when JavaScript fails to load) defaults to GET and exposes the username/password in browser history and URL logs.

## Exact changes

| File | Change | Added | Deleted | Modified pairs |
|---|---|---:|---:|---:|
| `backend/src/main/java/com/dlmpharmacy/config/SecurityConfig.java` | Replace invalid String `/**/*.ext` matchers with explicit `AntPathRequestMatcher` instances; share matcher list between ignore and permit rules; retain API authentication | 40 | 16 | 16 |
| `backend/src/main/java/com/dlmpharmacy/auth/AuthController.java` | Separate JSON and form-urlencoded POST mappings; route both through the same authentication/session/branch logic | 13 | 1 | 1 |
| `frontend/login.html` | Correct legacy Clinic/orthopedic fallback labels; set explicit POST action and form encoding | 5 | 5 | 5 |
| `backend/src/main/resources/static/login.html` | Same served login HTML correction | 5 | 5 | 5 |
| **Total** | **4 files modified; no files added/deleted** | **63** | **27** | **27** |

## Security boundary retained

- Only shell pages and static file extensions are public.
- `/api/v1/auth/**` and the explicitly public health/setup/branding endpoints retain their existing rules.
- All other API and application endpoints remain authenticated.
- No wildcard rule makes `/api/**` public.
- Both JSON login (used by the current JavaScript) and form-urlencoded login (safe no-JavaScript fallback) use the same authentication, session persistence, branch checks, and response logic.
- The native form fallback sends credentials in a POST body, not a URL query string.
- `PharmacyPageAccessInterceptor` remains scoped to `/api/v1/pharmacy/**`.

## UI/CSS policy

No CSS was appended, overridden, or rewritten. `LoginPage.css`, `LoginPage.js`, and `dlm-leaf-logo.png` remain unchanged and the frontend/backend copies are byte-identical. The correction updates existing HTML fallback text and form semantics rather than adding visual patches.

## Verification

- Confirmed no invalid `/**/*.ext` String request matchers remain in `SecurityConfig.java`.
- Confirmed matcher list includes root-level and nested static assets for JS, CSS, images, fonts, and source maps.
- Confirmed frontend/backend login HTML use DLM Pharmacy fallback branding and explicit POST form behavior.
- Confirmed JSON and form-urlencoded login both delegate to the same authentication method.
- Confirmed frontend/backend `LoginPage.css`, `LoginPage.js`, and logo files are byte-identical.
- Confirmed login HTML has no remaining legacy Clinic/orthopedic display text (the stable DOM id `loginClinic` is retained for the branding script).
- Archive integrity checked after packaging.

## Not verified in this environment

- Maven compile/startup and a live browser/network test were not run here (Maven is not installed in this execution environment).
- PostgreSQL login and first-admin authentication were not tested.
- The supplied terminal screenshot shows only the tail of the stack trace; the root matcher failure is independently identifiable in source and matches the exact `PatternParseException` text previously supplied. A fresh local run is still required to verify end-to-end recovery.

## Local verification

From `backend`, run `mvn spring-boot:run`, then open `http://localhost:8081/login.html`. In browser DevTools Network, verify `/LoginPage.css`, `/LoginPage.js`, and `/dlm-leaf-logo.png` return 200. Confirm the URL remains free of credential query parameters even if JavaScript is disabled. Do not share populated database passwords or login credentials in screenshots.
