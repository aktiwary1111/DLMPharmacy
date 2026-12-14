# PR-263 — Patients Header Rule Consolidation

## Purpose
Remove the persistent rounded outline from the Patients landing header by correcting the original shared CSS owners in place, rather than adding another override.

## Changes
- Updated the existing generic header selectors in `frontend/ApplicationFeatureStyles.css` to exclude `.v115-patients-page` where rounded border/background treatments were being applied.
- Updated the existing Patients route-owned header rule to use a white background, no outer border/radius/shadow, and the standard bottom divider.
- Updated generic `body.v172` and `body.v185` header styling in `frontend/ApplicationCore.css` to exclude the Patients landing route.
- Synchronized both changed stylesheets byte-for-byte to Spring Boot static resources.
- Updated stylesheet cache keys in both frontend and runtime `index.html`.
- Updated the Universal UI Rules Manual and added this release note and verification report.

## Protected behavior
No JavaScript, API, database, workflow, or business logic was changed. `Booking.js` and `Booking.css` remain unchanged. Visit Record and Booking CSS rules were not intentionally altered.

## Validation
See `PR-263-IMPLEMENTATION-REPORT.md`. Source/runtime parity and archive structure are checked. Live browser verification and Maven build were not performed in this environment; the screenshot result is not certified until verified in the running application.
