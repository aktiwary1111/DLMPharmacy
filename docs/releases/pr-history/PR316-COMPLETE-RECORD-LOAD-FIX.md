# PR316 — Employee, Customer and Doctor complete record loading fix

## Problem
Edit and View were opened with the landing-page row object. Landing-page responses can be partial or evolve independently from the registration form, so fields not included in that response remained blank. Employee and Doctor also shared a brittle field mapper and the View title could be overwritten to Edit.

## Changes
- Added detail GET endpoints for `/api/v1/pharmacy/staff/{id}`, `/doctors/{id}` and `/customers/{id}`. Each returns the complete persisted row and returns 404 when the record does not exist.
- Employee and Doctor View/Edit actions now fetch the complete record before rendering the registration form.
- Customer View/Edit actions now fetch the complete record before rendering the customer form.
- Improved Employee/Doctor field hydration with explicit snake_case/camelCase aliases, correct date formatting, employee role checkbox restoration, and safe full-name fallback for older records.
- Preserved the same registration form for Edit and View; View remains disabled/read-only.
- Updated frontend cache-busting versions so browsers load the corrected scripts.
- No registration fields, ID-generation rules, or DOB/Age persistence rules were changed.

## Verification
- `node --check frontend/Pharmacy.js` — passed.
- `node --check frontend/MasterLanding.js` — passed.
- Static checks confirmed all three detail endpoints and all three View/Edit fetch paths.
- Maven compilation was not run because Maven is not installed in this execution environment. PostgreSQL-backed runtime verification remains pending.
