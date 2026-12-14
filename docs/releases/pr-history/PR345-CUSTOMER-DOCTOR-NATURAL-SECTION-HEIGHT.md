# PR345 — Customer and Doctor Natural Section Height

## Scope
Correct the Customer and Doctor registration layout defect introduced by the previous section-fit attempts. The previous CSS made the registration form fill the available main workspace (`flex: 1 1 auto; min-height: 100%`) and made the final section grow (`flex: 1 0 auto`). This caused the final Customer Address Information panel and the Doctor Professional Information panel to become much taller than their contents.

## Correction
- Updated the original `.patient-registration-form` declarations in `frontend/Customers/Customers.css` and `frontend/Doctors/Doctors.css` to `flex: 0 0 auto` and `min-height: 0`.
- Removed the original last-section `flex: 1 0 auto` rules from both module stylesheets.
- Kept the registration main workspace as the scroll container and the action bar in its existing bottom position.
- Kept section spacing at 8px; sections now retain content-driven heights.
- Updated stylesheet cache tokens and build metadata to PR345.
- Synchronized the two page CSS files and `index.html` byte-for-byte into Spring static resources.

## Expected layout
- Customer Information and Address Information remain naturally sized and separated by 8px.
- Doctor Information, Address Information and Doctor Professional Information remain naturally sized and separated by 8px.
- No registration section expands to absorb unused viewport height.
- Any remaining unused workspace stays outside the form sections, before the bottom action bar. This is intentional: filling that space inside a section would recreate the defect shown in PR344.
- At shorter viewport heights, the main workspace may scroll naturally; the form is not compressed or stretched to suppress scrolling.

## CSS change discipline
The complete Customer and Doctor module stylesheets were reviewed. Existing declarations were edited in place and the conflicting last-section growth declarations were removed. No new corrective/override CSS block was appended. Employee CSS and registration logic were not changed.

## Validation
- `python qa/pr345-registration-natural-height.py` — passed at 1918×883, 1534×706 and 1280×588 for both forms.
- `python qa/pr341-registration-form-desktop-fit.py` — passed at all three desktop viewport sizes.
- `python qa/pr343-natural-section-flow.py` — passed.
- `node scripts/test-pr340-phase1-architecture.js` — passed, including frontend/backend parity.
- `node scripts/test-pharmacy-v15-customer-registration-layout.js` — passed.
- `node qa/pr315-employee-doctor-dob-age-regression.js` — 15 assertions passed.
- `python qa/pr340-phase1-module-browser-smoke.py` — passed; no browser errors.
- `python qa/pr340-phase1-billing-handoff-smoke.py` — passed; no browser errors.
- All `scripts/test*.js` checks — passed.
- Browser checks use mocked API responses. Maven build and live PostgreSQL persistence were not verified.
