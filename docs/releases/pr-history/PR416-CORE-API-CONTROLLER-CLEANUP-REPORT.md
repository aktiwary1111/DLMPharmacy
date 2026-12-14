# PR416 — CoreApiController cleanup

## Scope
Inspected the PR416 Java Package Rebrand archive, its active `frontend/index.html` script list, active Pharmacy frontend API references, all backend controller mappings, and Java references to `CoreApiController`.

## Findings
- `CoreApiController.java` was 1,118 lines / 104,623 bytes and combined ClinicFlow patient, doctor scheduling, journey, payment, clinic billing, queue/vitals, prescription, investigation/catalogue, clinic settings, and other clinic workflow endpoints.
- The active Pharmacy frontend entry point loads Pharmacy-owned modules. Among the routes formerly provided by `CoreApiController`, the active branch-selection screen calls only `GET /api/v1/context/branches` (`frontend/ActiveBranchSelection.js`).
- Pharmacy-specific customers, employees, doctors, medicines, inventory, purchases, returns, sales/bills, accounting, business administration and reports have dedicated Pharmacy controllers.
- Java references to the nested `CoreApiController.ApiException` existed in `SecurityAccessController` and `BillEmailDeliveryService`; no other Java class referenced `CoreApiController`.

## Changes
- Removed the 1,118-line mixed `CoreApiController`.
- Added `OperationContextController` containing only the active Pharmacy branch-selection endpoint `GET /api/v1/context/branches`.
- Replaced nested exception references and catch clauses in `SecurityAccessController` and `BillEmailDeliveryService` with the shared `com.dlmpharmacy.api.AppApiException`.
- Preserved `OperationContextService` as the shared branch/user context service.
- Did not change Pharmacy-owned controller routes, SQL schema, or database data.

## Compatibility impact
Clinic-only routes formerly exposed by `CoreApiController` are intentionally no longer registered. The active Pharmacy entry point and active Pharmacy modules do not call those removed routes based on static source inspection. Legacy standalone frontend files outside the active entry point may still contain old route strings; they are not treated as active runtime dependencies.

## Static verification
- Confirmed no remaining Java references to `CoreApiController` or its nested exception type.
- Confirmed `OperationContextController` maps `GET /api/v1/context/branches`.
- Confirmed `ActiveBranchSelection.js` calls that exact route.
- Confirmed Pharmacy feature controllers remain present.

## Not verified
Maven compilation, Spring application-context startup, PostgreSQL execution, HTTP smoke tests, and browser regression tests were not run in this environment. The project archive contains no backend test source directory. These checks are required before production use.
