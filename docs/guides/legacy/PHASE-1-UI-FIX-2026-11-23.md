# DLM Pharmacy UI Fix — 23 November 2026

## Fixed
- Customer registration DOB validation now validates the unchanged PR-309 `DD/MM/YYYY` input before converting the value to ISO `YYYY-MM-DD` for the pharmacy API/database. This resolves the false invalid-date error for valid dates such as `12/09/2000`.
- Customer registration's back action is pharmacy-aware: it reads `Back to Customers` and returns to the Customers landing page. The original patient route continues to read `Back to Patients`.
- Add Medicine now mounts into the PR-309 clean full-page workflow shell. Its content is the scrollable workspace and its Cancel / Save Medicine actions remain in the bottom action area.
- Removed Pharmacy.css overrides that reduced the shared footer to `1vh`; DLM Pharmacy now inherits the PR-309 application footer reservation and typography geometry, preventing the copyright line from being clipped.
- Landing-page navigation clears the previous full-page route state before rendering Customers or Medicine Master.
- Synchronized frontend and Spring Boot static assets.

## Preserved
- PR-309 Register Patient UI, CSS, fields, date input format, validation rules, calendar, age calculation and field behaviour are unchanged.
- Customer persistence remains on `/api/v1/pharmacy/customers`.
- Medicine persistence remains on `/api/v1/pharmacy/medicines`.
- Customers and Medicine Master continue using the PR-309 Patients landing-page CSS and the shared filter/sort/columns/export/pagination layout.

## Verification
- `node --check` passed for PatientRegistrationPage.js, MasterLanding.js and Pharmacy.js.
- Frontend/backend copies of PatientRegistrationPage.js, MasterLanding.js and Pharmacy.css are byte-identical.
- Maven compilation was not available in the build environment (`mvn: command not found`). Browser verification remains pending on the user's machine.
