# PR317 — Complete persisted-record hydration for Employee, Doctor and Customer

## Root cause found
The PR316 archive contained complete-record GET endpoints, but the landing-page View/Edit handlers still passed the partial landing-page row directly into the form. The detail endpoints were therefore never called. Customer View/Edit had the same issue: `customerForm` consumed the list row without fetching `/customers/{id}`.

Customer schema detail: `pharmacy_customers` stores the full `customer_name`, `salutation`, and `middle_name`; it does not store separate `first_name` and `last_name` columns. Those form controls therefore cannot be populated by direct column mapping and must be reconstructed from the persisted display name.

## Changes
- Employee View and Edit now fetch `/staff/{id}` before rendering.
- Doctor View and Edit now fetch `/doctors/{id}` before rendering.
- Customer View and Edit now fetch `/customers/{id}` before rendering, including calls originating from the landing page.
- Employee/Doctor hydration supports snake_case and camelCase field aliases, all shared personal/address fields, employee role flags, and doctor professional fields.
- Older Employee/Doctor rows with only the combined full/display name populated get a safe fallback for missing first/last name controls, without overwriting fields already present.
- Customer first/last name controls are reconstructed from persisted `customer_name`, removing the stored salutation and middle name; existing explicit first/last values are preserved if present.
- View titles remain View; all controls remain disabled in View mode.
- Existing DOB/Age mutual-exclusion initialization remains active after hydration: DOB-present records recalculate and lock Age; Age-only records keep DOB null and locked; View remains read-only.
- Updated static asset cache-busting token to `PR317-COMPLETE-RECORD-HYDRATION`.
- No registration fields, generated ID rules, or write/persistence contracts were changed.

## Verification
- `node --check backend/src/main/resources/static/Pharmacy.js` — passed.
- `node --check backend/src/main/resources/static/MasterLanding.js` — passed.
- Static assertions — passed for all three detail-fetch flows and key form mappings.
- Maven/DB integration tests were not run because Maven and a connected PostgreSQL runtime are unavailable in this environment.
