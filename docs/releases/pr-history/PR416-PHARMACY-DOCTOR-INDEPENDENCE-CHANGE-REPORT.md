# PR416 — Pharmacy Doctor CRUD Independence Change Report

## Scope and decision

DLM Pharmacy doctor management is separate from DLM ClinicFlow doctor administration. The active Pharmacy UI is `frontend/Doctors/Doctors.js`, which calls `/api/v1/pharmacy/doctors`. Its records are stored in `pharmacy_doctors` and are consumed by Pharmacy billing through `pharmacy_sales.doctor_id`.

The ClinicFlow endpoint `/api/v1/admin/doctors` and its `DoctorAdminController` were not used by the active Pharmacy entry point. The legacy ClinicFlow registration form was also not loaded by the Pharmacy `index.html`.

## Changes made

1. Deleted `backend/src/main/java/com/dlmclinicflow/core/DoctorAdminController.java` (ClinicFlow doctor administration and clinic-specific department/branch/scheduling/account workflows).
2. Retained the Pharmacy doctor CRUD endpoints under `PharmacyMasterDataController` at `/api/v1/pharmacy/doctors`:
   - `GET /doctors` and `GET /doctors/{id}`
   - `POST /doctors`
   - `PUT /doctors/{id}`
   - `PUT /doctors/{id}/status`
3. Strengthened Pharmacy doctor update validation so a missing record returns 404, duplicate medical registration numbers are rejected, and matching doctor name/mobile/email duplicates are rejected.
4. Expanded the Pharmacy-only schema candidate's `pharmacy_doctors` definition to include the fields written by the existing Pharmacy CRUD API, including generated `doctor_id`, personal/contact/address fields, and a unique name index. This corrects a mismatch where the candidate schema lacked columns expected by the Pharmacy API.
5. Deleted the unused ClinicFlow doctor-registration artifacts: `RegisterDoctorClean.js`, `RegisterDoctorClean.css`, `DoctorRegistrationResult.js`, and `DoctorRegistrationResult.css`, including static-resource copies where present.

## Pharmacy workflow retained

- Pharmacy Doctor landing page and register/view/edit/activate/deactivate actions remain in `frontend/Doctors/Doctors.js`.
- Pharmacy billing continues to reference `pharmacy_doctors` through `pharmacy_sales.doctor_id`.
- The doctor record remains a Pharmacy contact/master record; no clinic department, appointment, availability, schedule, or clinic doctor-account workflow is required.

## Verification performed

- `node --check frontend/Doctors/Doctors.js` — passed.
- `node --check frontend/core/ApplicationRouter.js` — passed.
- Static scan for `/api/v1/admin/doctors`, `DoctorAdminController`, and removed legacy registration globals — no active references found. One inert ClinicFlow navigation heuristic in the legacy `ApplicationFeatureModules.js` mentions a generic “Doctors & Schedules” label; that file is not loaded by the active Pharmacy `index.html`.
- Pharmacy doctor API route presence assertions — passed.
- Pharmacy clean-schema candidate contains all 24 columns referenced by the Pharmacy doctor create/update model — passed.
- Frontend/backend static copies of `Doctors/Doctors.js` — byte-identical.

## Not verified

- Maven compilation was not run.
- PostgreSQL schema execution and CRUD integration were not run.
- Browser/UI tests were not run.
- Tenant/business scoping for `pharmacy_doctors` remains a separate PR416 blocker: the current Pharmacy table is not yet business/branch keyed. This change does not claim to solve cross-tenant data isolation.
- Page-level `DOCTORS` permission enforcement still needs to be applied consistently to the Pharmacy endpoint.

## Release status

This is a source-level change in the isolated PR416 working copy. It is not a release package and does not establish deployment readiness.
