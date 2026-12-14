# PR416 — Clinic-only unused code cleanup report

## Scope and method

Audited the actual Pharmacy entry point (`frontend/index.html`), the active Pharmacy router (`frontend/core/ApplicationRouter.js`), the JavaScript modules loaded by that entry point, the Pharmacy API paths called by those modules, and backend controller mappings. Removed clinic-only modules and controllers that are not loaded or called by the Pharmacy runtime and are not required by the current Pharmacy API implementation.

This is a source-level dependency audit. It does not claim a Maven build, PostgreSQL execution, browser test, or full integration test.

## Removed frontend source modules
- `frontend/fullshell-test.html` — obsolete DLMClinicFlow full-shell test harness; it referenced the removed clinic modules and is not part of the Pharmacy entry point.

- `frontend/ApplicationFeatureModules.js` — legacy ClinicFlow feature bundle; not loaded by the Pharmacy entry point.
- `frontend/BookingPage.js` — clinic booking page; not loaded or routed by Pharmacy.
- `frontend/ClinicBillConfiguration.js` and `.css` — clinic bill configuration UI; not loaded or routed.
- `frontend/ClinicSettingsClean.js` and `.css` — clinic settings UI; not loaded or routed.
- `frontend/Patients.js` — clinic patient master UI; Pharmacy uses its separate Customers module.
- `frontend/PatientRegistrationPage.js` and `.css` — clinic patient registration UI; Pharmacy uses Customers registration.
- `frontend/Navigation.js` — legacy ClinicFlow navigation; Pharmacy uses `core/ApplicationRouter.js`.
- `frontend/StaffResources.js` and `.css` — legacy staff-resource UI; Pharmacy uses its independent Employees module.
- `frontend/ResourceRegistry.js` and `.css` — legacy clinic resource registry; no Pharmacy route or loaded caller.
- `frontend/Dashboard.js` — obsolete duplicate; Pharmacy loads `frontend/Dashboard/Dashboard.js`.
- `frontend/Billing/Billing.js`, `BillingApi.js`, `DownloadBill.js`, and `DownloadBill.css` — legacy clinic billing UI/API; Pharmacy loads its dedicated `PharmacyBillForm`, `PharmacyBillsApi`, and `PharmacyBillsRegister` modules.
- Entire unused clinic feature directories: `frontend/ClinicalCare/`, `frontend/Queue/`, and `frontend/VisitRecord/`.

Corresponding stale static-resource copies under `backend/src/main/resources/static/` were also removed. The Pharmacy-specific billing modules and all currently loaded Pharmacy modules were retained.
The obsolete `fullshell-test.html` static test harness was removed as well.

## Removed backend controllers

- `ClinicBillConfigurationController.java` — `/api/v1/admin/clinic-settings/bill-configuration`; no Pharmacy caller.
- `ClinicSettingsAdminController.java` — `/api/v1/admin/clinic-settings`; Pharmacy uses its dedicated business profile and branch-management APIs.
- `InvestigationApiController.java` — `/api/v1/investigations`; clinic investigation workflow, no Pharmacy caller.
- `NotificationApiController.java` — `/api/v1/notifications`; clinic/patient-oriented notification API, no Pharmacy caller.
- `DocumentApiController.java` — `/api/v1/documents`; clinic journey/patient/appointment document API, no active Pharmacy caller. Pharmacy invoice OCR and invoice PDF rendering use their dedicated Pharmacy routes.
- `StaffResourceAdminController.java` — `/api/v1/admin/staff-resources`; Pharmacy Employee CRUD uses `/api/v1/pharmacy/staff` through Pharmacy master-data APIs instead.

## Explicitly retained

- `frontend/Customers/Customers.js`, `Employees/Employees.js`, and `Doctors/Doctors.js` — Pharmacy-owned master pages.
- `frontend/Patients.css` and `frontend/PatientPage.css` — retained because the active Pharmacy Employee and Doctor pages use the `v091-patient-*`/`patient-*` layout classes. Their filenames are legacy terminology, but they are active shared styling dependencies; deleting them would break Pharmacy presentation.
- `backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java` — mixed legacy controller with many clinic endpoints and compatibility types still referenced by other Java classes. It was not deleted wholesale because that would require a method-by-method extraction of shared exception and service dependencies. Its unused clinic endpoint surface remains a separate cleanup item.
- `BillPdfRenderController.java` — retained because it explicitly supports Pharmacy invoice PDF rendering.
- `OperationContextService`, `AuthorizationService`, `SecurityAccessController`, `AuthController`, and Pharmacy controllers — retained as application infrastructure or active Pharmacy API dependencies.

## Static checks performed

- Parsed `frontend/index.html`: all 25 script paths and 30 stylesheet paths still resolve after cleanup.
- Removed frontend modules were not loaded by the Pharmacy entry point.
- Active Pharmacy modules use Pharmacy API paths; the removed clinic API paths were not found in the active module set.
- Deleted the stale backend static mirrors for the removed frontend files/directories.
- Confirmed the Employee screen calls the Pharmacy API base `/api/v1/pharmacy` and uses the Pharmacy staff endpoint, not `/api/v1/admin/staff-resources`.
- Confirmed the Doctor screen calls the Pharmacy API base `/api/v1/pharmacy` and uses the Pharmacy doctors endpoint.

## Verification not performed

- Maven compilation / Spring context startup.
- PostgreSQL schema or migration execution.
- Runtime HTTP 404 checks for removed endpoints.
- Browser regression tests for Pharmacy pages.
- Full Java compile-time reference scan after deleting controllers.

These must be completed in an environment with Maven, PostgreSQL and browser tooling before release. No existing database tables were dropped or modified by this cleanup.
