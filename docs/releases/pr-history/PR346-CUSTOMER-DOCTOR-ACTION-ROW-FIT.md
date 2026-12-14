# PR346 — Customer and Doctor registration action-row fit

## Problem found
The Customer registration page still inherited a legacy rule from `backend/src/main/resources/static/Pharmacy.css`:

```css
.pharmacy-customer-page .patient-registration-main {
  flex: 1 1 auto !important;
  min-height: 0 !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
}
```

That rule expanded the Customer main area to consume the remaining workspace height and pushed Clear/Save down, even though the Customer module stylesheet had been changed to use natural section heights. It was the reason earlier Customer-only adjustments did not affect the observed gap.

## Code-level change
- Removed the legacy Pharmacy-wide Customer registration style block from `Pharmacy.css`; Customer registration layout is now owned by `Customers/Customers.css`.
- Customer and Doctor registration pages use content-sized main sections and natural document flow.
- The action row follows the last form section with an 8px gap.
- The last section is not stretched to absorb unused viewport height.
- Responsive page-level vertical scrolling remains available when the viewport is too short; horizontal overflow is not introduced.
- No new CSS override block was appended. The conflicting legacy Customer rules were deleted and the module-owned rules were updated in place.
- Frontend and Spring static copies of `Customers.css` and `Doctors.css` are byte-identical.

## UI verification
Browser-rendered at 100% zoom / CSS viewport sizes:

| Viewport | Customer final-section → actions | Doctor final-section → actions | Horizontal overflow |
|---|---:|---:|---|
| 1815 × 830 | 8px | 8px | None |
| 1918 × 883 | 8px | 8px | None |
| 1534 × 706 | 8px | 8px | None |
| 1280 × 588 | 8px | 8px | None |

Screenshots captured for the 1815 × 830 viewport:
- `pr346-customer-registration.png`
- `pr346-doctor-registration.png`

## Automated regression checks
- `scripts/test-pr340-phase1-architecture.js`
- `scripts/test-pharmacy-v15-customer-registration-layout.js`
- `scripts/test-pharmacy-customer-form-routing.js`
- `scripts/test-pr313-dob-age-behaviour.js`
- `qa/pr315-employee-doctor-dob-age-regression.js`
- `qa/pr346-registration-actions-follow-content.py`
- `qa/pr340-phase1-module-browser-smoke.py`
- `qa/pr340-phase1-billing-handoff-smoke.py`

These browser/API tests use mocked API responses. Live database persistence and deployment are not certified by this UI verification.
