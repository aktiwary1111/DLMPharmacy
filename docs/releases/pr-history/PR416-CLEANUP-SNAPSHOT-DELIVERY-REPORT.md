# PR416 Pharmacy Cleanup Snapshot — Delivery Report

## Package identity

This archive is a **source snapshot of the current PR416 working copy with the clinic-legacy cleanup changes made so far**. It is not a production-ready release and is not evidence that all ClinicFlow dependencies have been eliminated.

## Included cleanup state

- Removed the legacy `ApplicationFeatureStyles.css` stylesheet from the Pharmacy runtime.
- Removed the legacy `Billing/Billing.css` dependency and placed bill-form styling in `Billing/PharmacyBillForm.css`.
- Removed `Patients.css` and `PatientPage.css`; relevant Customer, Employee and Doctor presentation styles are page-owned.
- Added page-owned stylesheets for Dashboard and Purchase Review.
- Added `core/PharmacyCore.css` for application-wide toast presentation and retained `core/ApplicationShell.css` for the Pharmacy application shell.
- Removed previously identified unused ClinicFlow modules and scheduling-related assets/controllers as documented in the existing PR416 cleanup reports.
- Preserved mixed stylesheets `ApplicationCore.css` and `Pharmacy.css` because they still contain a mixture of active Pharmacy and legacy rules; they have **not** been fully retired.

## Checks performed for this snapshot

- PostCSS parsed the following stylesheets successfully: `ApplicationCore.css`, `Pharmacy.css`, `core/ApplicationShell.css`, `core/PharmacyCore.css`, `Dashboard/Dashboard.css`, `Purchases/Purchases.css`, and `Billing/PharmacyBillForm.css`.
- Opening and closing CSS brace counts matched for those files.
- Every file under `frontend/` had a byte-identical counterpart under `backend/src/main/resources/static/` (64 matched; 0 missing; 0 different).
- The active Pharmacy `index.html` no longer references the removed `ApplicationFeatureStyles.css`, `Patients.css`, `PatientPage.css`, `Billing/Billing.css`, `LandingPageShell.css`, or `PR70ResponsiveShell.css`.

## Known incomplete work and release blockers

1. `ApplicationCore.css` and `Pharmacy.css` remain loaded by the Pharmacy entry point and still require a complete selector-by-selector ownership migration. Clinic-only selectors and obsolete mixed rules may remain.
2. The complete CSS ownership pass has not been finished. In particular, there has been no full dynamic-class tracing and browser visual regression test.
3. Maven is not installed in this execution environment; no Maven compile/package result is available.
4. PostgreSQL tooling/server is unavailable here; no live schema initialization, migration, persistence, tenant-isolation, or API integration tests were run.
5. No browser-based visual, responsive, zoom, or end-to-end workflow tests were run.
6. The wider PR416 requirements (full Pharmacy-only database isolation, first-run setup security, complete page-level `NONE / VIEW / OPERATE` enforcement, and uniform business/branch authorization) remain incomplete as recorded in the existing PR416 audit reports.

## Delivery status

**Status: CLEANUP SNAPSHOT ONLY — NOT RELEASE APPROVED.**

Do not deploy this archive as a production release. It is provided so the current cleanup work can be reviewed as a single ZIP. The archive preserves the current working-copy state; it does not claim that the entire cleanup or PR416 acceptance criteria are complete.
