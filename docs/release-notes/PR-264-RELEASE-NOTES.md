# PR-264 — Scope PatientPage Styles to Registration and Bill Send

## Problem
The Patients landing page and Register Patient shared class names such as `.patient-page-header`. `PatientPage.css` was loaded globally and its generic `.patient-page-header` rule applied a rounded border/background to the Patients landing header. Earlier changes targeted different selectors and therefore did not remove this styling source.

## Changes
- Scoped every non-root selector in `frontend/PatientPage.css` under `.patient-registration-page`, including responsive rules. The existing Register Patient and Send Bill wrappers use this class, so their page styles remain in scope.
- Kept the existing `.patient-page-header` declaration and its values intact, but changed ownership from a global selector to `.patient-registration-page .patient-page-header`.
- Mirrored the stylesheet byte-for-byte to `backend/src/main/resources/static/PatientPage.css`.
- Updated the PatientPage stylesheet cache key in both frontend and runtime `index.html` files.
- Updated the Universal UI Rules Manual and added this release note and implementation report.

## Explicitly unchanged
- `Patients.js`, `Patients.css`, and Patients business logic.
- `PatientRegistrationPage.js` and its embedded registration CSS.
- `Billing.js`, `Billing.css`, `Booking.js`, `Booking.css`, Visit Record styling, APIs and database logic.
- Universal application-frame dimensions and pagination behavior.

## Expected behavior
The Patients landing header no longer matches the generic `.patient-page-header` declarations in `PatientPage.css`; its route-owned styles in `Patients.css` remain responsible for its flat presentation. Register Patient and Send Bill retain access to the visual system through their `.patient-registration-page` wrapper.

## Validation limits
CSS parser validation, source/runtime parity, protected-file checks, and archive integrity/root checks are performed. Live browser regression and Maven build are not performed in this environment; the visual outcome must be confirmed in the running application.
