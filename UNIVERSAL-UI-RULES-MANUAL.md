# Universal UI Rules Manual — PR-263

## Patients landing header: source-of-truth ownership

**Required appearance:** the Patients landing header is flat, with a white background, no rounded outline, no outer shadow, and a simple bottom divider. Its title and Register Patient action remain aligned as before. Visit Record and Booking retain their existing appearance.

### Actual render path

- `frontend/ApplicationFeatureModules.js` — `patientListShell()` renders `.page.bz-list-page.v115-patients-page` and calls `v170PageHeader(...)`.
- `frontend/ApplicationFeatureStyles.css` — contains legacy shared header rules. These rules must explicitly exclude `.v115-patients-page` where they apply rounded border/background/shadow styling. The existing `body.v100.v115 .v115-patients-page > .v170-page-header` rule is the route-owned styling rule for this implementation and now defines the flat header in place.
- `frontend/ApplicationCore.css` — contains generic versioned header treatments (including `body.v172` and `body.v185`). The generic selectors must exclude `.v115-patients-page` rather than layering a later override over them.
- `backend/src/main/resources/static/ApplicationFeatureStyles.css` and `ApplicationCore.css` — runtime copies; each must be byte-for-byte identical to its frontend source.
- `frontend/index.html` and `backend/src/main/resources/static/index.html` — cache-busting query strings must be updated together when these stylesheets change.

### Rule ownership and maintenance

1. Do not add another trailing override to fix this header. Update the existing owning rule or narrow the existing shared selector in place.
2. Generic rounded-header styling belongs only to routes that intentionally use it. Exclude the Patients landing route from those generic selectors.
3. Keep the flat border/background/radius/shadow treatment in the existing Patients route rule; do not duplicate it in `Patients.css`, `PatientPage.css`, or a new stylesheet.
4. `PatientPage.css` styles registration/billing-related components and is not the owner of the Patients landing header rendered by `patientListShell()`.
5. Preserve the Register Patient workflow, Patients filters, table, pagination, actions and all business logic.
6. Do not alter `Booking.js` or `Booking.css` for this visual correction.

## PR-263 changed files

- `frontend/ApplicationFeatureStyles.css` — excluded the Patients route from generic rounded header selectors and updated the existing Patients route header rule in place.
- `frontend/ApplicationCore.css` — excluded the Patients route from generic `v172` and `v185` header decoration.
- `backend/src/main/resources/static/ApplicationFeatureStyles.css` — exact runtime copy.
- `backend/src/main/resources/static/ApplicationCore.css` — exact runtime copy.
- `frontend/index.html` and `backend/src/main/resources/static/index.html` — synchronized cache keys.
- `docs/UNIVERSAL-UI-RULES-MANUAL.md`, `PR-263-RELEASE-NOTES.md`, `PR-263-IMPLEMENTATION-REPORT.md`, and `PR-263-CHANGED-FILES-SHA256.txt` — documentation and verification records.

## Verification checklist

1. Run the application and inspect the computed styles of the actual `.v115-patients-page > .v170-page-header` element.
2. Confirm `border-radius: 0`, `border: 0` except for the intended bottom divider, `box-shadow: none`, and white background.
3. Confirm no generic header selector overrides those values on the Patients route.
4. Compare Patients with Visit Record and Booking; ensure those pages are unchanged.
5. Confirm filters, table, pagination, footer and actions are unchanged.
6. Verify frontend/runtime parity.
7. Test 90%, 100%, 110%, 125% and above 125% zoom.

A source-level pass is not a substitute for live browser verification. Report browser and Maven results separately.

## Universal sizing reference

Universal dimensions and application-frame geometry are owned by `frontend/ApplicationLayout.css` and its runtime/static counterpart. Page-level styles consume those tokens; they must not independently redefine shared frame geometry.


## PR-264 — PatientPage stylesheet ownership

- `frontend/PatientPage.css` is loaded globally by the app, so selectors in this file must be scoped to `.patient-registration-page` unless explicitly documented as a universal token rule.
- Register Patient and Send Bill pages use the `.patient-registration-page` wrapper. The Patients landing page uses `.v091-patient-page` / `.v091-patient-frame` and must not inherit Register Patient visual styling through shared class names.
- When changing these rules, update `backend/src/main/resources/static/PatientPage.css` identically and update the cache key in both `frontend/index.html` and `backend/src/main/resources/static/index.html`.
- Do not add a later override to counteract an unscoped selector; fix selector ownership in the original rule.
- Verify the Patients, Register Patient, and Send Bill routes after changes. Live browser verification is required to certify the visible result.


## PR-266 — Patients column-filter interaction and workspace

- Patients column filters open on demand when the column label is clicked; the row of filter controls is not permanently displayed.
- Text type-ahead continues to trigger at two characters. Select/date controls remain appropriate to their column types.
- Filter controls are positioned within the table-head workspace; they must not move or resize the pinned pagination sibling.
- Patients page-local changes belong in `frontend/Patients.js` and `frontend/Patients.css`, mirrored byte-for-byte to `backend/src/main/resources/static/Patients.js` and `Patients.css`. `ApplicationLayout.css` is not changed by this PR.
- Verify heading filter open/close, filter apply/clear, sort, pagination, row sizes, source/runtime parity, and 90%, 100%, 110%, 125% zoom.


## PR-267 — Patients filter popover and pagination stability

- Patients column filters open as a rectangular, column-anchored popover, not a full-width filter strip.
- Every open filter provides explicit **Clear** and teal **Apply** actions. Editing is draft-only until Apply; Clear removes only the selected column's active filter (date columns clear both range endpoints).
- Patient/MRN/mobile/email type-ahead suggestions retain the two-character threshold. Suggestions remain within the open popover while the pointer moves between the input and a result; choosing a suggestion fills the draft and does not auto-submit.
- The Patients record workspace owns its local table geometry. The records region consumes remaining space; the pagination row is a reserved sibling below it. Normal fit mode hides table-area vertical overflow; genuine physical shortage may enable the existing local overflow mode.
- `frontend/ApplicationLayout.css` remains unchanged. The frontend Patients JS/CSS and Spring Boot runtime copies must be byte-for-byte identical.

## PR-268 — Patients grid ownership correction (2026-10-14)

- `ApplicationLayout.css` remains the sole owner of shared application-frame height, navigation, and footer reservation; PR-268 does not modify it.
- The Patients route is a two-child frame: page header and record workspace. It must not inherit the generic three-area `header / filters / main` grid from `LandingPageShell.css`.
- `body.v091 #app > .v091-patient-page.patients-page` owns a single full-height row. `.v091-patient-frame.dlm-standard-landing-page` owns exactly two rows: the shared page-header token and `minmax(0, 1fr)` for the record workspace. `grid-template-areas` must be reset to `none` on this route.
- The Patients record workspace owns three rows: list heading, flexible records region, and a reserved pagination row. Pagination remains a sibling of the scrolling records region.
- `#v091PatientTableHead` is a positioned wrapper for the filter popover; it is not a multi-column grid. The nested `.v091-table-heading-row` alone owns the visible patient column grid. Do not assign the column grid to both wrapper and child.
- Any change to Patients UI must be mirrored byte-for-byte to `backend/src/main/resources/static/Patients.js` and `Patients.css` and verified before packaging.


## PR-269 — Patients column alignment and filter panel sizing (2026-10-14)

- The `#v091PatientTableHead` wrapper is a full-width positioned container, not a patient-column grid. The inner `.v091-table-heading-row` must use the same visible-column template as each `.v091-table-row`. If the CSS declaration uses `!important`, pass the current grid through `--v091-patient-columns`; a normal inline `grid-template-columns` alone cannot override an important stylesheet declaration.
- Patient name values use regular font weight (`400`), not bold. Patient record values are center-aligned consistently across the visible data columns. Keep action controls grouped and vertically centered.
- Column filter popovers use compact, column-appropriate widths, white surfaces, subtle borders/shadows, a neutral Clear action, and the approved teal Apply action. Text type-ahead remains at two characters and suggestions stay inside the open panel.
- Synchronize `frontend/Patients.js` and `frontend/Patients.css` byte-for-byte with `backend/src/main/resources/static/Patients.js` and `Patients.css`. Update both index cache keys together. Live browser validation is required before certifying visual behavior.


## PR-270 — Patients column filter counts and multi-select (2026-10-14)

- Filterable column labels remain plain, non-link text. A separate funnel icon opens the column popover; sort remains a separate control.
- Active categorical selections show a count badge. Gender, Status, and Blood Group support multiple checkbox selections; selecting Male and Female shows a badge count of `2`.
- Categorical filter values are serialized with `|` and interpreted as a set by the patient-list API. Status supports Active and Inactive; selecting both removes the status restriction.
- Patient values are left-aligned and vertically centered; patient names remain regular-weight. The pinned pagination contract and two-character type-ahead threshold remain unchanged.
- Frontend and Spring Boot runtime Patients assets must match byte-for-byte. Browser/API validation remains required before release certification.


## PR-271 — Patients dynamic columns and shared outer boundaries (2026-10-14)

- The Patients header row and every record row must use one identical grid template generated from the same visible-column list. Column tracks use preferred weights adjusted for label length; optional columns must not desynchronize header and body.
- Filter icons and sort controls are fixed to their intrinsic control size and must not flex-grow in a way that compresses the column label. Keep a title tooltip on labels that may be truncated when many optional columns are enabled.
- The Patients-owned frame provides the left and right boundary lines. Its page header, record workspace, list heading, table workspace, and pinned pager use full-width border-box sizing so their outer edges align.
- Do not force `scrollbar-gutter: stable` on the Patients table area when it creates an empty right-side gap. Preserve the existing local fit/overflow decision and keep pagination as a reserved sibling outside the records region.
- Remove obsolete declarations that conflict with the approved alignment instead of adding another later override. Keep `ApplicationLayout.css` unchanged for this page-local correction.
- Always mirror Patients JS/CSS and index cache keys to Spring Boot static resources. Verify byte-for-byte parity, JavaScript syntax, archive root `pr271project/`, and test visually at 90%, 100%, 110%, and 125% before declaring full visual acceptance.
