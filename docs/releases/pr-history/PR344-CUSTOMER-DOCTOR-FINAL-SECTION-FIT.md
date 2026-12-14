# PR344 — Customer and Doctor registration final-section fit

## Scope
- Remove the remaining empty workspace strip between the last form section and the fixed registration action area.
- Preserve natural 8px spacing between sections; no section-to-section space distribution.
- Make the final section alone consume remaining workspace height, so its bottom border meets the action area.
- Consolidate Customer and Doctor page CSS into one authoritative stylesheet per module.
- Remove obsolete Customer registration selectors from the served Pharmacy.css; Customer.css now owns Customer registration styling.
- Keep frontend and backend copies of Customers.css and Doctors.css byte-identical.

## Source cleanup
- Removed the appended PR341 and PR343 corrective CSS blocks from Customers.css and Doctors.css.
- Rebuilt both module stylesheets with one set of layout rules; no trailing corrective media-query overrides remain.
- Removed superseded `.pharmacy-customer-registration` rules from backend static Pharmacy.css, including the old `margin-bottom:12px` rule that caused the extra Customer section gap.
- No JavaScript, API, validation, database, or business-logic changes.

## Verification
- `qa/pr343-natural-section-flow.py`: checks natural section gap, final section bottom alignment with the main workspace/action area, no vertical overflow at the 1918x883 viewport, and no browser errors.
- `qa/pr341-registration-form-desktop-fit.py`: checks Customer and Doctor at 1918x883, 1534x706, and 1280x588.
- Additional PR340 architecture, module smoke, Billing handoff, customer UI audit, and JavaScript regression tests run for this package.
- Browser tests use mocked APIs; Maven and live PostgreSQL persistence are not verified.
