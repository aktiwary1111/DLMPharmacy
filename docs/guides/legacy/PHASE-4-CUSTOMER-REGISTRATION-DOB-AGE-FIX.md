# Customer Registration — Gender, Blood Group and DOB/Age Fix

## Changes
- Pharmacy customer registration now opens the authoritative full-page Register Patient workflow instead of a separate reduced customer form.
- Gender and Blood Group remain present and required, matching the existing registration contract.
- The page heading remains **Register Patient**.
- DOB is validated in `DD/MM/YYYY` format, normalized to ISO (`YYYY-MM-DD`) for persistence, and age is calculated from that normalized date.
- Fixed the DOB validation defect where the age calculator was given the display-format date (`DD/MM/YYYY`) instead of the normalized ISO date.
- After a successful save, return to Customers or return to Billing and select the newly created customer.
- Frontend and backend static copies of the changed JavaScript files are kept identical.

## Verification
- `node --check frontend/Pharmacy.js` — passed.
- `node --check frontend/PatientRegistrationPage.js` — passed.
- Static frontend/backend copy comparisons — passed.
- Full browser, Java build, database and end-to-end API tests were not run in this environment.
