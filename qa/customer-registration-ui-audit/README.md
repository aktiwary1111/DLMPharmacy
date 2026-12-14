# DLM Pharmacy — Customer Registration Browser Audit

## What was tested

The audit uses headless Chromium with Playwright against the exact JavaScript and CSS files under `backend/src/main/resources/static` (the assets served by Spring Boot), not only the editable frontend copies. The browser harness stubs API responses so it can exercise the page without a configured PostgreSQL database or a running backend.

## Results

- Individual and Business customer states render in Chromium.
- Customer Type, Customer ID, Default Discount, and Credit Balance align in one four-column summary row.
- Individual row 1: Salutation, First Name, Middle Name, Last Name.
- Individual row 2: Gender, Mobile Number, Alternate Phone, Email.
- Individual row 3: Date of Birth, Age, Blood Group, PAN.
- Business state shows Business Name and GSTIN on the same row; Individual-only fields, including PAN, are hidden and disabled.
- Address is full-width on row 1; City, State, PIN Code, Country are on row 2.
- Country defaults to India and uses a datalist type-ahead; State defaults to Bihar.
- Customer ID is read-only and shows “Generated on save”; Credit Balance is read-only and starts at 0.00; discount starts at 0 and is required.
- DOB auto-calculates age (test date 2000-12-02 -> 25 on 2026-12-01); manually editing Age to 26 remains intact.
- Individual and Business submit handlers produce the expected distinct payloads; Business payload contains Business Name and GSTIN, with PAN null.
- No JavaScript page errors were recorded.
- No horizontal or vertical document overflow was recorded at the tested desktop zoom-equivalent viewports.
- Tablet (768 × 1024) and mobile (390 × 844) responsive states were also checked; no horizontal overflow occurred, and natural vertical scrolling is allowed on the narrow mobile layout.

## Viewports / zoom-equivalent CSS viewports

| Simulated zoom | CSS viewport | Individual + Business | Overflow |
|---|---:|---|---|
| 90% | 2133 × 1200 | Pass | None |
| 100% | 1920 × 1080 | Pass | None |
| 110% | 1745 × 982 | Pass | None |
| 125% | 1536 × 864 | Pass | None |
| Additional desktop | 1366 × 768 | Pass | None |
| Tablet | 768 × 1024 | Pass | No horizontal overflow; responsive layout |
| Mobile | 390 × 844 | Pass | No horizontal overflow; natural vertical scrolling |

The zoom checks model the CSS viewport size corresponding to a 1920 × 1080 display at each zoom level. Tablet/mobile responsive states were also tested against the Spring-served assets at 768 × 1024 and 390 × 844; natural vertical scrolling is expected at the narrow mobile width.

## Forensic issue corrected

The prior v16 served JavaScript had a missing closing double quote in the Age field's `placeholder` attribute. This produced malformed HTML from the template string, causing the browser to parse subsequent form markup incorrectly. The source and Spring-served JavaScript had also drifted: the frontend copy had the corrected field markup, while the Spring static copy still contained the malformed markup. The two files are now byte-identical. The layout was also changed from implicit CSS grid auto-placement to explicit row wrappers, and the asset cache keys were advanced to v17.

## Limits

This is a browser-rendering and client-side form-behaviour audit with stubbed API responses. It does not establish database persistence, live API contract compatibility, authentication behaviour, or a full backend build. Maven was not available in the execution environment, so no Maven build is claimed.

## v18 — Customer landing and feedback regression

The regression script `run_customer_landing_feedback_audit.py` now exercises the Spring-served `Customers/Customers.js`, `Customers/Customers.css`, `Pharmacy.js` and `core/ApplicationRouter.js` copies. It verifies the post-save route, the `City` filter, generated Customer ID visibility, success and error notifications, and horizontal overflow at desktop, tablet and mobile viewports. The recorded results are written to this audit directory as `customer-landing-feedback-audit.json`.

## PR340 Phase 1 — module isolation regression

The customer landing and registration implementation now lives in `Customers/Customers.js` and `Customers/Customers.css`; the Spring-served copies are checked byte-for-byte by `scripts/test-pr340-phase1-architecture.js`. The active app no longer loads `MasterLanding.js` or exposes the old `window.customerForm` bridge. Navigation and the Customer-to-Billing return path are owned by `core/ApplicationRouter.js`.

The updated `run_customer_landing_feedback_audit.py` runs against the new module and router files from `backend/src/main/resources/static`. It verifies the Customer landing route, City filter, post-save landing return, generated Customer ID visibility, success/error toasts, and desktop/tablet/mobile horizontal overflow with stubbed API responses.

Employee and Doctor browser smoke coverage is run separately through the PR340 Phase 1 browser test. All API responses are mocked; this does not claim live PostgreSQL persistence or backend integration.

## PR340 Phase 1 browser verification

- `../pr340-phase1-module-browser-smoke.py` covers Customer, Employee and Doctor landing/registration routes, View/Edit read-only behaviour, filters, DOB/Age transitions, Individual/Business field switching, POST requests and browser errors.
- `../pr340-phase1-billing-handoff-smoke.py` covers Customer and Doctor registration launched from Billing and verifies that both return to Billing with the new record selected.
- `../PR340-phase1-medicine-master-browser-smoke.py` verifies the previously isolated Medicine Master route still opens its five-section editor after the central router change.
- All these browser tests use mocked API responses; they do not replace a live PostgreSQL/API integration test.
