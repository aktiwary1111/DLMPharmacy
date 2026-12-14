# PR342 — Customer and Doctor registration whitespace correction

## Reported issue
At 100% browser zoom, Customer and Doctor forms left a large unused vertical band between the last form section and the bottom action row.

## Change
- The registration workspace continues to occupy the available height.
- The form now uses a full-height flex layout with `justify-content: space-between`, distributing available vertical room between form sections instead of leaving one large blank band at the bottom.
- The Save/Cancel action row remains anchored at the bottom of the registration workspace.
- Existing fields, validation, DOB/Age behaviour, save/cancel actions, routing, responsive rules, and Employee module are unchanged.
- The adjustment is scoped to desktop widths (901px and above). Smaller viewports retain their existing responsive scrolling behaviour.
- Frontend CSS and Spring static-resource CSS copies are synchronized.

## Validation
- `node scripts/test-pr340-phase1-architecture.js` — passed.
- `node scripts/test-pharmacy-v15-customer-registration-layout.js` — passed.
- `node qa/pr315-employee-doctor-dob-age-regression.js` — 15 assertions passed.
- `python qa/pr340-phase1-module-browser-smoke.py` — Customer, Employee and Doctor workflows passed; no browser errors.

The browser smoke test uses mocked API responses. Maven and live PostgreSQL persistence were not tested.
