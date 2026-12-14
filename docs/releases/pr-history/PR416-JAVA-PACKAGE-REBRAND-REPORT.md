# PR416 Java Package Rebrand Report

## Scope
Renamed the backend Java root package from `com.dlmclinicflow` to `com.dlmpharmacy` and aligned the Maven groupId and Spring Boot main-class references. The existing REST paths, controller annotations, SQL, database schema, database username, and frontend files were not changed.

## Source layout
`backend/src/main/java/com/dlmpharmacy/`
- `DlmPharmacyApplication.java`
- `api/`
- `auth/`
- `config/`
- `core/`
- `pharmacy/`
- `setup/`

## Important finding: CoreApiController
`CoreApiController.java` remains a very large controller (approximately 1,100 lines) under `core`. It contains legacy clinic-oriented routes and data concepts such as `/patients`, hospital/branch context, journeys, doctors, clinical activities, prescriptions, and bills. This package rename does **not** make those APIs Pharmacy-only. Splitting/removing those routes requires a separate endpoint-by-endpoint usage and compatibility audit; this change deliberately preserves routes and behavior rather than risk breaking the frontend.

## Database identity
The PostgreSQL role `dlmclinicflow_pr17_app` is retained in the configuration because it is an existing database login identity, not a Java package. Renaming it would require a coordinated PostgreSQL role migration and is outside this package refactor.

## Verification
- Java package/import scan: no remaining `com.dlmclinicflow` references in backend Java source or Maven metadata.
- Source folder/package alignment: checked.
- REST mapping annotations and SQL files: unchanged by this refactor.
- Maven build: not run; Maven executable is unavailable in this environment.
- PostgreSQL integration/login: not run; local database is not accessible from this environment.

## Changed files
All 25 Java source files had package declarations/imports updated as required. `backend/pom.xml` and `backend/Start-Backend.ps1` were updated for the new main-class package. Java source files were moved from `com/dlmclinicflow` to `com/dlmpharmacy`.
