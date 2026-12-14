# PR-261 — Patients Header Alignment

## Change
- Removed the rounded left/right outline treatment from the Patients landing-page header.
- Set the Patients header to a flat background with no shadow, matching the cleaner header treatment used by Visit Record and Booking.
- Preserved the page title, Register Patient action, filters, table, pagination, and business actions.
- Bumped the `ApplicationFeatureStyles.css` cache version in both frontend and Spring Boot runtime `index.html` files.

## Files changed
- `frontend/ApplicationFeatureStyles.css`
- `frontend/index.html`
- `backend/src/main/resources/static/ApplicationFeatureStyles.css`
- `backend/src/main/resources/static/index.html`
- `PR-261-RELEASE-NOTES.md`
- `PR-261-IMPLEMENTATION-REPORT.md`

## Validation
- Frontend/runtime CSS copies compared byte-for-byte.
- Frontend/runtime `index.html` copies compared byte-for-byte.
- CSS/HTML structural checks performed.
- Live browser regression and Maven build were not performed; visual parity must be confirmed in the running app.
