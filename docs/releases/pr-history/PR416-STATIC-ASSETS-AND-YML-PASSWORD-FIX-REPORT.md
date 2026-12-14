# PR416 — Static Assets and YAML Password Configuration Fix

## Runtime root cause
The user's Chrome Network capture showed HTTP 403 for nested JavaScript resources (`/GSTRRegistrations/GSTRRegistrations.js`, `/BranchManagement/BranchManagement.js`, `/AdminUsers/AdminUsers.js`, and `/core/ApplicationRouter.js`), while the root-level `/SecurityAccess.js` returned 200. The existing Spring Security allow-list only covered root-level `/*.js` and `/*.css` patterns. Nested application scripts were therefore rejected before the client-side router could run.

## Changes made
1. `backend/src/main/java/com/dlmpharmacy/config/SecurityConfig.java`
   - Added public access for nested static JS/CSS, common image/font assets, and source maps.
   - Added `/login` to the public page routes.
   - Kept `.anyRequest().authenticated()`; no API endpoints were made public.
2. `backend/src/main/java/com/dlmpharmacy/DlmPharmacyApplication.java`
   - Moved database bootstrap into a Spring application initializer so it can read the already-loaded `application.yml` environment.
3. `backend/src/main/java/com/dlmpharmacy/DatabaseBootstrap.java`
   - Reads JDBC URL, username and password from Spring's resolved datasource properties.
   - Fails with a clear instruction if the password placeholder has not been replaced.
   - Existing non-destructive database bootstrap behavior is retained.
4. `backend/src/main/resources/application.yml`
   - Added `spring.datasource.password: "REPLACE_WITH_YOUR_POSTGRES_APP_PASSWORD"` as the local editable value.
5. `backend/Start-Backend.ps1`
   - Removed the separate secure password prompt; starts Maven using the configured `application.yml` value.

## User setup for this ZIP
Before starting, open `backend/src/main/resources/application.yml` and replace `REPLACE_WITH_YOUR_POSTGRES_APP_PASSWORD` with the local PostgreSQL password for `dlmclinicflow_pr17_app`. Keep the populated file private. Then run `backend/Start-Backend.ps1` (or `START-PR416-CLEAN.bat` from the project root). Do not paste the password into chat. If the PR416 database already exists, bootstrap connects using the configured application role and does not drop or recreate it.

## Verification performed here
- 10 targeted static assertions passed.
- Confirmed nested JS/CSS matcher coverage is present.
- Confirmed `.anyRequest().authenticated()` remains.
- Confirmed no API route was added to `permitAll()`.
- Confirmed bootstrap reads `spring.datasource.password` and the launcher no longer prompts for or exports `DB_PASSWORD`.
- ZIP integrity check passed.

## Not verified
- Maven compile/test not run in this environment.
- No live Spring Security request test, PostgreSQL test, or browser retest against the user's local machine.
- This is a targeted startup/frontend fix, not a declaration that all PR416 workflows or release gates are complete.

## Database safety
No database was accessed, dropped, truncated, reset, or modified while creating this ZIP. The code retains the prior non-destructive bootstrap approach.
