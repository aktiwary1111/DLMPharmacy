# PR394 — Business Profile landing page and Address Information alignment

## Changes
- Split Business Profile into a read-only landing page and a separate edit form.
- Added an Edit Business Profile action on the landing page.
- Replaced the Registered Address layout with the Register Doctor-style Address Information section: full-width Address field followed by City, State, PIN Code and Country.
- Kept the existing `address_line2` value preserved as a hidden compatibility field so existing stored address data is not silently discarded.
- Cancel and Back return to the Business Profile landing page; Reset restores the loaded values.
- Successful save updates the in-memory record, returns to the landing page, and displays a success notification. Failed saves retain the form and display the API error.
- Kept frontend and Spring Boot static-resource copies synchronized.

## Verification
- `node --check` passed for BusinessProfile.js.
- Browser smoke test passed for landing page, edit navigation, Address Information fields, reset, save request, success notification and cancel navigation. The API was mocked for this browser test; live PostgreSQL persistence was not tested.
