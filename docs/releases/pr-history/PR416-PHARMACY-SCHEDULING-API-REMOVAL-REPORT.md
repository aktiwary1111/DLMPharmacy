# PR416 — Removal of Clinic Scheduling APIs from DLM Pharmacy

## Decision

Clinic appointment scheduling, doctor availability, employee presence, booking capacity, recurring schedules and schedule exceptions are not part of the agreed DLM Pharmacy workflows. The active Pharmacy entry point does not load the legacy scheduling pages or call these APIs. They have therefore been removed from the Pharmacy working copy.

Doctor directory CRUD remains. It is now authorized against the Pharmacy `DOCTORS` page key; the Pharmacy clean-schema candidate seeds that page key.

## Source changes

| File | Change | Line-count delta against supplied PR415-named archive |
|---|---|---:|
| `backend/src/main/java/com/dlmclinicflow/core/DoctorAdminController.java` | Removed doctor schedule, weekly rules, exceptions, availability and auto-provisioning/synchronization of scheduling owners; retained Doctor CRUD and account management; changed page key to `DOCTORS` | 305 → 193 (-112) |
| `backend/src/main/java/com/dlmclinicflow/core/StaffResourceAdminController.java` | Removed employee availability/presence and schedule-owner APIs; retained employee CRUD | 257 → 233 (-24) |
| `frontend/RegisterDoctorClean.js` | Removed the nonfunctional “Set Weekly Schedule” affordance and clinic wording | 243 → 241 (-2) |
| `backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql` | Added the Pharmacy `DOCTORS` page registry seed | +1 line |

## Deleted API/controllers and unused UI assets

- `backend/src/main/java/com/dlmclinicflow/core/SchedulingOwnerApiController.java` — removed `/api/v1/scheduling-owners` API.
- `backend/src/main/java/com/dlmclinicflow/core/BookingApiController.java` — removed the clinic booking API (`/api/v1/bookings`), which was not loaded or called by the active Pharmacy frontend and depended on scheduling-owner records.
- Removed unused scheduling UI modules from `frontend/` and the Spring static-resource copy: `SchedulingOwners.js`, `DoctorsSchedules.js`, `EmployeeSchedule.js`, `DoctorsSchedules.html`, `DoctorsSchedules.css`, and `SchedulingOwners.css`.
- Removed the unused clinic Booking UI files `Booking.js` and `Booking.css` from both frontend and static resources.
- Mirrored `RegisterDoctorClean.js` into the Spring static-resource root; the two copies compare byte-identically.

## Verification performed

- `node --check frontend/RegisterDoctorClean.js` — passed.
- Java source brace-balance checks for `DoctorAdminController.java` and `StaffResourceAdminController.java` — passed.
- Static search confirms no schedule/availability endpoint mappings remain in those two controllers.
- Static search confirms `SchedulingOwnerApiController.java` and `BookingApiController.java` are deleted.
- Active Pharmacy `index.html`, `ApplicationRouter.js`, `Doctors.js`, and `Employees.js` contain no references to the removed scheduling modules or endpoints.
- Pharmacy clean-schema candidate contains no scheduling-owner or doctor-schedule tables; it now registers `DOCTORS` for the retained Doctor page.

## Remaining legacy references / limitations

- The old mixed `backend/src/main/resources/db/schema.sql` still defines clinic scheduling tables. It is not the Pharmacy-only candidate and must not be mistaken for a Pharmacy-clean schema. The PR416 database-initialization switch to the clean candidate remains a separate migration/configuration task.
- `CoreApiController` still contains legacy clinic journey/queue logic that can look up `scheduling_owners`. That controller is a mixed ClinicFlow/Pharmacy legacy surface and requires a broader endpoint decomposition/removal audit; those code paths are not called by the active Pharmacy UI. They are not represented in the Pharmacy clean-schema candidate.
- Maven compilation, PostgreSQL execution, API integration tests and browser/E2E tests were not run. `mvn` is not installed in this execution environment; source checks are not a substitute for compilation or runtime tests.
- No release ZIP was created.

## Scope note

This change removes the dedicated clinic scheduling/booking API surface from the Pharmacy working copy. It does not delete historical scheduling data from an already-existing database. A reviewed migration/backup plan is required before dropping legacy tables from any deployed database.
