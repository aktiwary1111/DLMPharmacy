# PR343 — Customer and Doctor natural section spacing correction

## Problem
PR342 introduced `justify-content: space-between` and a full-height minimum on each registration form. Because the sections are children of the form, the browser distributed spare height between sections. This created large artificial blank bands inside Register Customer and Register Doctor.

## Correction
- Removed the full-height form minimum and distributed spacing behaviour from both modules.
- Kept each form as a natural-height vertical flex stack with `justify-content: flex-start` and an 8px section gap.
- Kept the main registration workspace as the flexible, vertically scrollable region.
- Kept the page-level action bar as a sibling of the main workspace, so its bottom anchoring is unchanged.
- No Employee module, registration data, validation, DOB/Age logic, API request, router, or database code was changed.
- Synchronized both module CSS files and the stylesheet cache-busting references to backend static resources.

## Validation
- All 11 `scripts/test*.js` checks passed.
- `qa/pr341-registration-form-desktop-fit.py` passed at 1918×883, 1534×706, and 1280×588 for both forms.
- `qa/pr343-natural-section-flow.py` passed: Customer inter-section gap 8px; Doctor inter-section gaps 8px; no vertical/horizontal overflow at 1918×883; no browser errors.
- `qa/pr340-phase1-module-browser-smoke.py` passed for Customer, Employee and Doctor landing, registration, view/edit, DOB/Age transitions and mocked POST workflows.
- `qa/pr340-phase1-billing-handoff-smoke.py` passed for Customer and Doctor registration return-to-Billing flows.
- Frontend/backend CSS and index HTML parity verified.
- Maven build and live PostgreSQL persistence were not run/verified in this environment.
