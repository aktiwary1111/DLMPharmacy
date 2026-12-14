# PR383 — Reports global layout collision correction

## Root cause
The Reports catalogue used a native `<aside>` and the report workspace used a native `<main>`. The application-wide stylesheet applies fixed-position navigation rules to every `aside` and a global left margin to every `main`. Those global rules overrode the Reports grid, causing the catalogue to float over the report workspace and introducing unwanted horizontal scrolling.

## Correction
- Replaced the Reports catalogue `<aside>` with a module-owned `<div role="navigation">`.
- Replaced the nested report workspace `<main>` with a module-owned `<section>`.
- Kept the approved two-column desktop composition with a 320px catalogue and a flexible report workspace.
- Kept the catalogue scroll vertical-only (`overflow-y:auto; overflow-x:hidden`).
- Preserved the responsive single-column layout at widths up to 900px.
- Preserved the report catalogue, report routes, API calls, filters, exports, and report data behaviour.
- Synchronized the frontend and Spring Boot static Reports JS/CSS files.

## Browser verification
A Chromium browser test was run against the Reports module with the application shell styles loaded and a deterministic empty API response:
- Desktop viewport: 1790 × 900.
- Catalogue bounds: x=10, width=320.
- Workspace bounds: x=344, width=1436.
- Catalogue/workspace overlap: false.
- Document horizontal overflow: none (scrollWidth equals viewport width).
- Catalogue horizontal overflow: none (scrollWidth equals clientWidth).
- Empty-state UI rendered correctly.
- Sales report group navigation opened the GST Sales Register.
- Mobile viewport: 390 × 844; catalogue and workspace stacked vertically, document horizontal overflow absent.

The browser test uses a deterministic mocked API response; it validates rendered layout and interaction, not live PostgreSQL data.

## Automated checks
- PR377 Reports module contract.
- PR378 Reports expansion contract.
- PR380 Reports drawer contract.
- PR382 approved Reports UI contract, updated for the corrected module markup.
- `node --check` for Reports.js.
- Frontend/backend Reports JS and CSS byte parity.

## Not performed
Full Maven build, live Spring Boot/PostgreSQL end-to-end execution, and real transaction-data validation were not performed in this environment.
