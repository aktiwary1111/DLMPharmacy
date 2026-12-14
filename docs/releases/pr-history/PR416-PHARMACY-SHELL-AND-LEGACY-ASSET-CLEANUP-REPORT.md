# PR416 Pharmacy Shell and Legacy Asset Cleanup Report

## Scope

This pass applied the first part of the agreed cleanup recommendation: remove frontend assets that are not loaded by the Pharmacy runtime, remove ClinicFlow route assumptions from the active page-shell helper, and move the remaining generic clean-page shell rules into the Pharmacy application shell.

## Changes made

### Deleted from both `frontend/` and Spring Boot `static/`
- `ApplicationBootstrap.js` — legacy ClinicFlow bootstrap; not loaded by the Pharmacy entry point.
- `ApplicationCore.js` — legacy ClinicFlow core script; not loaded by the Pharmacy entry point.
- `ApplicationLayout.css` — legacy stylesheet; not linked by the Pharmacy entry point.
- `LandingPageShell.js` — legacy helper; not loaded by the Pharmacy entry point.
- `PageShell.css` — contained clinic-specific route rules. The small generic clean-page shell rules needed by Pharmacy were migrated into `core/ApplicationShell.css`.

### Deleted from Spring Boot `static/` only
- `Billing.js` — stale ClinicFlow billing implementation; no corresponding Pharmacy frontend file or active Pharmacy entry-point reference.
- `PR-33-DOCTORS-SCHEDULES-CLEAN-PAGE.md` — stale documentation accidentally present in the static web root; not an application asset.

### Modified
- `frontend/PageShell.js` and its static mirror: removed ClinicFlow route names from the clean-page route set. Retained only the generic registration and Business Profile shell state needed by Pharmacy.
- `frontend/core/ApplicationShell.css` and its static mirror: added the generic clean-page background/footer rules migrated from the deleted `PageShell.css`.
- `frontend/index.html` and its static mirror: removed the `PageShell.css` stylesheet reference.

## Verification actually performed
- Pharmacy `index.html` script and stylesheet references: all referenced local assets resolve.
- Node syntax check: all 25 scripts loaded by the Pharmacy entry point passed `node --check`.
- Frontend and Spring Boot static trees: exact file-set parity after cleanup; no extra or missing files.
- Byte comparison: every corresponding frontend/static file is identical.

## Not performed
- Maven compilation.
- Browser visual regression testing.
- PostgreSQL/API integration tests.

## Remaining CSS isolation work

This is a staged cleanup, not the end of the CSS migration. The Pharmacy entry point still loads `ApplicationCore.css`, `ApplicationFeatureStyles.css`, `LandingPageShell.css`, `PR70ResponsiveShell.css`, `Pharmacy.css`, and `core/ApplicationShell.css`. Several of these contain historical ClinicFlow selectors alongside styles used by active Pharmacy screens. They must be split by actual active-page usage and visual regression checked before removing their links. In particular, `ApplicationFeatureStyles.css` is still a large mixed stylesheet and has deliberately not been deleted or wholesale moved because doing so without browser validation could break Pharmacy pages.

No database tables were dropped. No release ZIP was created. This report does not claim a successful Maven build or browser test.
