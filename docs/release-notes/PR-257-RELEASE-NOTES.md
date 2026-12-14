# PR-257 — Universal UI Dimension Update

## Summary
PR-257 updates the approved universal UI dimension tokens from PR-256 without changing the application-frame ownership model.

## Approved values
- Navigation ribbon: `8vh`
- Page header: `4.5vh`
- Pinned action area: `max(4vh, 28px)`
- Action buttons: `24px`
- Standard form controls: `28px`
- Clinical textareas: `48px`
- Pagination row: `max(3vh, 22px)`
- Footer reservation: `max(2vh, 12px)`
- Horizontal page inset: `0.5%`

## Implementation notes
- Updated the authoritative tokens in `frontend/ApplicationLayout.css` and synchronized the Spring Boot runtime copy.
- Updated the Visit Record, Queue, Doctors & Schedules and Patients pager containers to consume `--dlm-pagination-row` instead of hard-coded 30px row heights.
- Updated Register Patient scoped fallback styles to consume the shared action, control and clinical textarea tokens.
- Bumped the ApplicationLayout stylesheet cache identifier to `pr257-universal-ui-20261014` in source and runtime index files.
- Updated `docs/UNIVERSAL-UI-RULES-MANUAL.md` with the exact owning file, token names, values, runtime counterpart and safe-change procedure.

## Protected behavior
- Baseline: PR-256.
- `frontend/Booking/Booking.js` and `frontend/Booking/Booking.css` must remain unchanged.
- No business workflow changes are intended.

## Verification caveat
Static checks and archive/parity checks are not substitutes for live-browser zoom and end-to-end regression testing. The release report records exactly which checks were run.
