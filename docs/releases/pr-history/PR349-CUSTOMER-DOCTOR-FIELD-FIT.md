# PR349 — Customer and Doctor registration field fit

## User requirement
- Keep Clear/Save and Cancel/Save action bars anchored immediately above the application footer.
- Eliminate label/control collisions at normal and 125%-equivalent desktop zoom.
- Use the available form workspace without hiding form fields or introducing a page scrollbar.
- Do not append corrective CSS overrides; replace the existing sizing declarations and remove redundant duplicate rules.

## Root cause found in PR348
- Both registration modules used `clamp(42px, 7vh, 64px)` for controls while their inner grid rows had a smaller available height at zoomed/effective viewport sizes. Labels plus controls exceeded their grid rows, causing label/control overlap and clipping.
- The field label styling (11px with a 5px bottom margin) increased the minimum row height further.
- `frontend/core/ApplicationShell.css` contained a duplicated PR-256 universal-dimensions block. The duplicate declarations were redundant and made the shared sizing contract harder to audit.

## Changes made
- Replaced the existing Customer and Doctor control-height declarations in place with the zoom-aware `clamp(34px, 5.6vh, 50px)` contract.
- Reduced the registration field label line-height/font/margin to fit the available grid rows without overlap.
- Kept each page's existing grid and section ratios; no form JavaScript, validation, API, or database behavior was changed.
- Removed the duplicated PR-256 universal-dimensions block from `core/ApplicationShell.css`; retained one authoritative shared rule set.
- Updated stylesheet cache tokens to `PR349-FIELD-FIT` so browsers request the corrected styles.
- Kept frontend and Spring static copies byte-identical.
- No corrective override block was appended.

## UI verification
`qa/pr349-registration-field-fit.py` opened both registration screens at:
- 1815×830 (100%-equivalent)
- 1452×664 (125%-equivalent)
- 1918×883 (90%-equivalent)
- 1534×706 (110%-equivalent)
- 1280×588 (compact desktop viewport)

For both pages at every viewport, the browser test verified:
- Form fills the available main workspace.
- Action row is flush with the bottom of the registration page and directly above the application footer.
- No vertical document scrolling or horizontal overflow.
- No label/control overlap or controls clipped outside their section.
- Section gaps remain 8px.

Rendered evidence is under `qa/evidence/` for 100%- and 125%-equivalent viewports.

## Regression checks passed
- All `scripts/test*.js` checks, including PR349 field-fit/CSS ownership check.
- `qa/pr315-employee-doctor-dob-age-regression.js` — 15 assertions.
- `qa/pr349-registration-field-fit.py` — Customer and Doctor at five viewport sizes.
- `qa/pr340-phase1-module-browser-smoke.py` — Customer, Employee, Doctor landing/registration, View/Edit, DOB/Age, and mocked POST flows.
- `qa/pr340-phase1-billing-handoff-smoke.py` — Customer and Doctor return-to-Billing flows.
- `qa/customer-registration-ui-audit/run_customer_landing_feedback_audit.py` — desktop/tablet/mobile horizontal overflow and toast/landing checks.

## Scope and limitations
- No JavaScript, API contract, database schema, or backend business logic was changed.
- Browser/API smoke tests use mocked API responses. Live PostgreSQL persistence, authentication, Maven packaging, and deployment were not verified in this environment.
