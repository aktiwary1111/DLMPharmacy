# PR416 — ClinicFlow Feature Stylesheet Removal Report

## Scope

Removed the consolidated ClinicFlow feature stylesheet from the DLM Pharmacy runtime after inspecting the active Pharmacy entry point, active page modules, stylesheet references, and runtime body-class activation.

## Changes

| File | Change |
|---|---|
| `frontend/index.html` | Removed `/ApplicationFeatureStyles.css` stylesheet link |
| `backend/src/main/resources/static/index.html` | Same entry-point change |
| `frontend/ApplicationFeatureStyles.css` | Deleted (373,322 bytes; 3,123 lines) |
| `backend/src/main/resources/static/ApplicationFeatureStyles.css` | Deleted matching static copy |

The removed stylesheet was a consolidated ClinicFlow stylesheet with historical ClinicFlow shell versions and clinical-page layouts. Its historical body-shell classes are not activated by the Pharmacy runtime. Current Pharmacy pages have page-owned CSS for their active page layouts; the Pharmacy runtime does not need this 373 KB stylesheet loaded globally.

## Verification performed

- Confirmed neither Pharmacy `index.html` references `ApplicationFeatureStyles.css`.
- Confirmed the stylesheet is absent from both frontend and Spring Boot static runtime trees.
- Confirmed all 25 JavaScript files loaded by the Pharmacy entry point exist and pass `node --check`.
- Confirmed all 24 stylesheets linked by the Pharmacy entry point exist.
- Confirmed every active JavaScript and CSS asset is byte-identical between `frontend/` and `backend/src/main/resources/static/`.
- Confirmed the two Pharmacy `index.html` files are byte-identical.

## Not performed

- Browser rendering or visual regression tests.
- Maven build or PostgreSQL tests (not relevant to this CSS-only change, but remain outstanding for PR416 overall).
- Full migration/removal of legacy rules still present in `ApplicationCore.css` and `Pharmacy.css`.

## Remaining CSS isolation work

`ApplicationCore.css` and `Pharmacy.css` are still loaded by Pharmacy. They contain mixed legacy and Pharmacy rules. They must be audited selector-by-selector against the active runtime and migrated into owning page styles or the genuinely application-wide shell stylesheet before their remaining legacy content can be removed safely. No blanket deletion was performed.

## Change counts

- Modified: 2 HTML files (1 line removed from each)
- Deleted: 2 CSS files (same 373,322-byte source copy in each runtime tree)
- Added: 1 report
- Runtime behavior change: stop loading the legacy consolidated ClinicFlow feature stylesheet
