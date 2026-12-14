# PR-299 — Patients Pagination Dimensions

## Change
- Preserve the responsive `--dlm-pagination-row: max(3vh, 22px)` variable.
- Reserve a Patients-specific 26px pagination track.
- Set pagination controls to 24px and control gaps to 1px.
- Keep the frontend and Spring Boot runtime Patients CSS copies synchronised.

## Files changed
- `frontend/Patients.css`
- `backend/src/main/resources/static/Patients.css`

## Verification
- Targeted Chromium CSS geometry test: 10 zoom-equivalent viewport configurations passed.
- Pagination track measured 26px; buttons and selector measured 24px; gaps measured 1px.
- Responsive variable remained unchanged.
- Source/runtime CSS copies matched byte-for-byte.

The viewport configurations emulate zoom by changing effective viewport dimensions; they are not native browser UI zoom tests or a full live-backend application test.
