# PR-256 — Universal Frame Ownership and UI Cleanup

## Scope
- Adopted the approved shared tokens for navigation, page header, action area/buttons, controls, clinical textareas, pagination, footer reservation and horizontal inset.
- Removed the landing-only outer frame sizing override so landing pages use the common application frame.
- Changed Clinical Care and Vitals Reading to consume the parent height and shared header/action/control tokens instead of recalculating the outer viewport height.
- Removed outer-frame geometry declarations from route-level shell rules where those declarations duplicated `ApplicationLayout.css` ownership.
- Normalized page-level insets and landing record pagination reservations to shared tokens where identified.
- Added `docs/UNIVERSAL-UI-RULES-MANUAL.md` with the exact owning file/token, runtime sync path, warnings and verification steps.

## Locked token values
- Navigation: `7.5vh`
- Page header: `4.5vh`
- Pinned action area: `max(4vh, 28px)`
- Action buttons: `25px`
- Standard controls: `28px`
- Clinical textareas: `50px`
- Pagination row: `max(3vh, 24px)`
- Footer: `max(1.5vh, 8px)`
- Horizontal inset: `0.5%`

## Protected behavior
- PR-255 remains the source baseline.
- `frontend/Booking/Booking.js` and `frontend/Booking/Booking.css` are unchanged.
- Register Patient and Doctors & Schedules business logic and typography are not intentionally changed.

## Verification status
- CSS syntax parsing: performed after edits.
- JavaScript syntax: to be run for project JavaScript sources.
- Source/runtime parity: to be checked for every modified file with a runtime counterpart.
- Maven build and live browser zoom regression: environment-dependent; report exact outcomes below.
- Dead-file removal: only files proven unused by route/import/runtime reference analysis may be deleted; no broad deletion is justified by filename alone.
