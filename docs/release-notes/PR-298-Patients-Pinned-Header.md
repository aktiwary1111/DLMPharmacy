# PR-298 — Patients Pinned Header and Record-Only Scrolling

## Scope
- Keep the Patients page title, Patient List toolbar, table column headings and pagination outside the scrolling record body.
- Enable vertical scrolling on the Patients record body only when required.
- Keep horizontal overflow hidden and align the heading grid with the record grid when a vertical scrollbar is present.
- Keep frontend source and Spring Boot runtime copies of Patients.js and Patients.css synchronised.

## Files changed
- `frontend/Patients.js`
- `frontend/Patients.css`
- `backend/src/main/resources/static/Patients.js`
- `backend/src/main/resources/static/Patients.css`

## Verification status
- JavaScript syntax check: passed.
- Source/runtime byte-for-byte parity: passed.
- Full application/Maven build: not run in this environment.
- Browser validation: the available Chromium runner blocked both local file and localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`), so full-shell browser verification is not certified by this release note.
