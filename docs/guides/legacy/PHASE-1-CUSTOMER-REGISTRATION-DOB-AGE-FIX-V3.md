# Customer Registration DOB/Age Fix — v3

## Source baseline
Built on the uploaded `DLM-Pharmacy-Customer-Registration-DOB-Age-Fix-v2` source archive.

## Changes
- In pharmacy customer-registration context, the page heading now reads **Register Customer** (or **Edit Customer**) rather than the inherited ClinicFlow patient wording.
- The primary action reads **Save Customer** in pharmacy customer-registration context.
- Gender and Blood Group remain present and required. Age remains required as in the supplied source. DOB remains optional.
- Replaced date-string parsing in age calculation with strict `YYYY-MM-DD` component parsing and UTC calendar validation, then calculates age from year/month/day components. This avoids browser locale and timezone parsing differences.
- Updated the frontend script cache-buster and kept the frontend and backend static copies identical.

## Validation performed
- `node --check` passed for both registration-page script copies.
- Frontend and backend static registration scripts are byte-identical.
- Targeted DOB/Age unit checks passed for a normal date, leap-day date, invalid month, invalid calendar date, and empty DOB.

## Not claimed
No Maven build, PostgreSQL migration, API integration, or browser end-to-end test was run in this environment. The test file validates the age calculation logic, not the full UI/runtime flow.
