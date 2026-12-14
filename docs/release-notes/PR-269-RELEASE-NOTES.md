# PR-269 — Patients column heading, filter sizing and record typography

Date: 2026-10-14
Baseline: PR-268

## Fixes
- Fixed the column-heading grid contract: the stylesheet's important grid-template declaration reads `--v091-patient-columns`, which is now set from the same visible-column template used by patient records. This prevents the header from collapsing into a single grid column.
- Made patient name values regular weight and centered the record values across the visible data columns.
- Sized column filter popovers to compact, column-appropriate widths while retaining the approved white panel, Clear button, and teal Apply button.
- Preserved the existing two-character type-ahead threshold and existing column filter types.
- Kept `ApplicationLayout.css` unchanged.

## Changed files
- `frontend/Patients.js`
- `frontend/Patients.css`
- `frontend/index.html`
- `backend/src/main/resources/static/Patients.js`
- `backend/src/main/resources/static/Patients.css`
- `backend/src/main/resources/static/index.html`
- `docs/UNIVERSAL-UI-RULES-MANUAL.md`
- PR-269 report, release notes, and SHA-256 manifest

## Verification status
- `node --check frontend/Patients.js`: passed.
- Frontend/runtime JS and CSS parity: must be verified in the final packaging check.
- ZIP integrity and internal root: must be verified in the final packaging check.
- Maven build and live browser/API/zoom regression tests were not run in this environment; visual behavior is not certified by this report.
