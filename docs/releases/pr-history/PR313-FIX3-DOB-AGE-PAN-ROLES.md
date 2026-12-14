# PR313 FIX3 — Employee / Doctor form alignment and DOB–Age behaviour

## Changes

- Moved PAN into the shared Employee / Doctor information grid immediately after Blood Group.
- Employee Roles now render in a dedicated compact row using the same label typography as the form fields. Pharmacist and Deliver Executive checkboxes remain horizontally aligned.
- Reworked the shared Employee / Doctor DOB–Age interaction:
  - Both labels retain required indicators; Age is always required.
  - When DOB is entered, the age is calculated (calendar-aware) and becomes read-only.
  - When Age is entered manually, DOB is disabled and omitted from the submitted form data.
  - Clearing a DOB clears the previously calculated Age and restores the DOB entry path.
  - DOB rejects invalid/future dates; manually entered Age must be an integer from 0 through 130.
- Updated the Pharmacy backend to accept either a valid DOB (and calculate Age) or a manually entered valid Age with a null DOB. This applies to Employee and Doctor create/update operations.
- Updated both `frontend/` source assets and Spring Boot `backend/src/main/resources/static/` runtime assets.

## Verification

Passed:
- `node --check frontend/Pharmacy.js`
- `node --check backend/src/main/resources/static/Pharmacy.js`
- `node scripts/test-customer-dob-age-fix.js`
- `node scripts/test-pr312-customer-actions.js`
- `node scripts/test-pr313-followup.js`
- `node scripts/test-pr313-dob-age-behaviour.js`

Maven compilation was not run because Maven is not installed in the build environment. PostgreSQL integration was not run.
