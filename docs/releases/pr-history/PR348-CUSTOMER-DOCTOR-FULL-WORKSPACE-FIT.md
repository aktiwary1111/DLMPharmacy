# PR348 — Customer and Doctor registration full-workspace fit

## User requirement
Keep the action row anchored directly above the application footer and increase field/control heights so the available registration workspace is used instead of leaving a large blank area.

## Source-level implementation
- Replaced the existing registration layout rules in `frontend/Customers/Customers.css` and `frontend/Doctors/Doctors.css`; did not append a corrective override block.
- Both registration pages now use a three-part shell: page title, a full-height form workspace, and a fixed-height action row.
- Customer form sections use a 1.35:1 height ratio; Doctor sections use a 1.35:1:0.82 ratio.
- Field controls scale with viewport height from 42px to 64px through the existing `--dlm-control-height` contract.
- The shared shell's universal control sizing rule remains the single source of truth; page modules set the variable instead of fighting it with `!important`.
- Responsive widths at or below 900px return to natural-flow form layout with vertical scrolling; horizontal scrolling remains prohibited.
- Frontend and Spring static copies of both module stylesheets are byte-identical.
- Removed no application/API/database behavior and made no JavaScript changes.

## UI verification
Browser-rendered screenshots: `pr348-customer-registration.png` and `pr348-doctor-registration.png`.

At 1815×830, 1918×883, 1534×706 and 1280×588: the form fills the main workspace, the action bar is anchored at the workspace bottom, controls scale from 42px to 62px, section gaps remain 8px, and there is no horizontal overflow.

## Regression validation
- All `scripts/test*.js` checks, including PR348 architecture/control ownership checks.
- `qa/pr348-registration-full-workspace.py` (four viewport sizes).
- `qa/pr340-phase1-module-browser-smoke.py`.
- `qa/pr340-phase1-billing-handoff-smoke.py`.
- `qa/pr315-employee-doctor-dob-age-regression.js`.
- `scripts/test-pr313-dob-age-behaviour.js`.

Browser/API smoke tests use mocked API responses. Live PostgreSQL persistence, authentication, Maven packaging and deployment are not certified by this UI verification.
