# PR416 — Pharmacy CSS legacy cleanup, Phase 3

## Scope
This phase removes confirmed ClinicFlow-only selector groups from the legacy global stylesheets while retaining active Pharmacy shell and page styles. It does not claim that all remaining legacy CSS has been eliminated.

## Changes

- `frontend/ApplicationCore.css`: removed 754 top-level ClinicFlow-only CSS rule groups covering legacy patient journey, appointment/queue, clinical/prescription, clinic settings, old versioned ClinicFlow page shells, Patient 360, and clinic-specific configuration components. The generic `.dialog:not(.patient-dialog) > .dialoghead` rule was explicitly preserved after selector review.
- `frontend/Pharmacy.css`: removed 11 obsolete patient-registration selector rules, including responsive variants for the retired ClinicFlow patient-registration workflow.
- `frontend/LoginPage.js`: removed `/clinic-photo.png` as the default login hero fallback. The hero now uses a configured business image when present and otherwise leaves the Pharmacy login's own background treatment in place.
- Deleted unused `frontend/clinic-photo.png` and `frontend/default-clinic-logo.png` and their Spring Boot static copies. The default clinic logo had no remaining runtime reference; the clinic photo fallback was removed from login code.
- Mirrored `ApplicationCore.css`, `Pharmacy.css`, and `LoginPage.js` byte-for-byte into `backend/src/main/resources/static/`.

## Verification actually performed

- `node --check frontend/LoginPage.js` — passed.
- `tinycss2` stylesheet parse of `ApplicationCore.css` and `Pharmacy.css` — zero top-level parse errors.
- Every stylesheet href in `frontend/index.html` resolves to an existing frontend file.
- Frontend/backend copies of the three modified runtime files are byte-identical.
- No `/clinic-photo.png` reference remains in `LoginPage.js`.
- Clinic image files removed from frontend and backend static resource roots.

## Remaining limitations

- ClinicFlow selectors remain inside nested media-query blocks in `ApplicationCore.css`; this phase only removed top-level qualified-rule groups. Those nested blocks require a separate recursive CSS parse and visual review before they can be safely removed.
- `ApplicationCore.css`, `Pharmacy.css`, and `Billing/Billing.css` remain loaded by the Pharmacy entry point. Their remaining selectors still need full active-DOM/page ownership mapping and browser regression testing before any stylesheet can be deleted or redistributed.
- No browser visual regression, Maven build, PostgreSQL test, or full application startup was run.
- No database objects were changed and no release ZIP was created.
