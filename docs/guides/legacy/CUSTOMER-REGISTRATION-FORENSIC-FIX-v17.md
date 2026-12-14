# Customer Registration v17 — Forensic audit and remediation

## Root causes established by inspection and browser reproduction

1. **Malformed generated HTML:** the Age field's `placeholder` argument in v16 omitted the closing double quote. The JavaScript template therefore emitted invalid input markup. Chromium reproduced the malformed placeholder text and showed the Age, Blood Group, and PAN controls displaced from the intended Date of Birth row; the form's downstream DOM structure was also unreliable.
2. **Frontend / Spring-served asset drift:** the editable `frontend/Pharmacy.js` and the runtime-served `backend/src/main/resources/static/Pharmacy.js` were different. Fixing only the frontend file left the running Spring Boot app serving the old malformed markup. This was the principal reason a locally inspected preview could look corrected while the actual application still looked broken.
3. **Implicit grid placement:** v16 placed all individual fields into one auto-flowing grid. Legacy CSS overrides affected the same selectors, making row placement dependent on the cascade and auto-placement. Explicit row containers remove this ambiguity.
4. **Cache invalidation:** the index referenced the old Pharmacy CSS/JS cache keys. v17 advances both to `customer-registration-v17`.

## v17 corrections

- Corrected the Age placeholder attribute.
- Introduced explicit four-column individual rows for identity, contact, and DOB/Age/Blood Group/PAN.
- Kept Business Name and GSTIN together in a two-column business row; Individual-only fields are hidden and disabled for Business customers.
- Kept Address full-width on its own row and City, State, PIN Code, Country together on the next row.
- Kept the four-field account summary row: Customer ID, Customer Type, Set Default Discount (%), Credit Balance (₹).
- Synchronized the exact Pharmacy.js, Pharmacy.css, and index.html copies between `frontend/` and Spring's `backend/src/main/resources/static/`.
- Advanced the Pharmacy CSS/JS cache keys to v17.

## Browser verification

See `qa/customer-registration-ui-audit/README.md`, the Playwright reports, and screenshots. The audit loaded the exact Spring-served JS/CSS files in headless Chromium. It checked Individual and Business states, field visibility, DOB-to-Age calculation and manual Age override, country datalist, form defaults, submit payloads, layout positions, browser errors, and overflow at 90%, 100%, 110%, and 125% zoom-equivalent desktop CSS viewports plus 1366×768.

All recorded browser UI checks passed after synchronizing the served assets. The test harness uses stubbed API responses; it is not a live backend/database integration test. Maven was unavailable, so no Maven build is claimed.
