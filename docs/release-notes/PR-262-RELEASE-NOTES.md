# PR-262 — Patients Outer Frame Alignment

## Change
- Updated the existing `body.v091 .v091-patient-frame` rule in `Patients.css` in place.
- Removed the frame border, 10px radius and shadow that produced the visible rounded rectangle.
- Removed the ineffective PR-261 selector targeting `.v115-patients-page > .v170-page-header`; the active Patients UI uses `.v091-patient-frame` / `.patient-page-header`.
- Preserved the frame's existing layout, overflow, header divider, title/action alignment, filters, table, pagination and business actions.
- Synchronized frontend CSS changes to Spring Boot static/runtime copies and updated cache keys for both changed stylesheets.

## Files changed
- `frontend/Patients.css`
- `backend/src/main/resources/static/Patients.css`
- `frontend/ApplicationFeatureStyles.css`
- `backend/src/main/resources/static/ApplicationFeatureStyles.css`
- `frontend/index.html`
- `backend/src/main/resources/static/index.html`
- `docs/UNIVERSAL-UI-RULES-MANUAL.md`
- `PR-262-RELEASE-NOTES.md`
- `PR-262-IMPLEMENTATION-REPORT.md`

No JavaScript, API, database, Booking JS/CSS or business logic was changed.
