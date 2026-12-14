# PR416 Pharmacy CSS Isolation — Phase 2 Report

## Scope
This phase removes two confirmed ClinicFlow-era shell stylesheets from the Pharmacy runtime and makes the standalone active-branch selection page independent of the clinic global stylesheet.

## Changes

### Deleted
- `frontend/LandingPageShell.css` — no active Pharmacy HTML or script referenced this stylesheet.
- `frontend/PR70ResponsiveShell.css` — ClinicFlow PR-72/PR-139 patient and doctor-scheduling rules; removed its Pharmacy index reference.
- Matching Spring Boot static copies were deleted when present.

### Modified
- `frontend/index.html` — removed the `PR70ResponsiveShell.css` stylesheet reference.
- `frontend/active-branch.html` — removed `ApplicationCore.css`; its standalone `ActiveBranchSelection.css` already owns the page styling. Updated visible title/branding and removed clinic scheduling/clinical wording from the branch-selection explanation.
- `frontend/LoginPage.js` — changed clinic-specific fallback wording to Pharmacy wording and removed the default clinic-logo fallback loop.
- Matching Spring Boot static copies were synchronized byte-for-byte.

## Verification performed
- `node --check frontend/LoginPage.js` passed.
- Frontend/backend copies of `index.html`, `active-branch.html`, and `LoginPage.js` compared byte-identical.
- Confirmed `index.html` no longer references `PR70ResponsiveShell.css` or `LandingPageShell.css`.
- Confirmed `active-branch.html` no longer references `ApplicationCore.css`.
- The active-branch page retains its own `ActiveBranchSelection.css` stylesheet.

## Not verified
- No Maven build, PostgreSQL integration, browser rendering, or responsive visual regression test was run.
- `ApplicationCore.css`, `ApplicationFeatureStyles.css`, and `Pharmacy.css` remain linked by the main Pharmacy index. They still require selector-by-selector migration into the true application shell or the owning Pharmacy page stylesheets. They were not removed in this phase because the active runtime has not yet been browser-tested without them.

## Release status
No release ZIP was created. This is a source-level cleanup phase, not a deployment-ready verification.
