# Project structure and release naming

The canonical project root is `DLM-Pharmacy/`. Open this folder directly in IntelliJ IDEA or VS Code.

- `backend/` — Spring Boot application and database schema
- `frontend/` — browser application assets and feature modules
- `database/` — database setup scripts and notes
- `qa/` — regression and smoke checks
- `scripts/` — helper scripts
- `Release notes/` — historical release notes

The previous archive had `pr313_fix3/pr309project/` because the working project was packaged from an intermediate PR313 fix/staging directory while retaining the original PR309 foundation folder. Neither name is a runtime module or required by Maven. The extra Windows suffix `(1)` is normally added by Windows when a folder with the same name already exists at the extraction destination.

This cleanup removes only the redundant wrapper directories. It preserves the application source tree and historical project notes.

## PR364 — Pharmacy Bills Register
- `Billing/PharmacyBillsRegister.js` and `.css` own the pharmacy sales register UI.
- `Billing/PharmacyBillsApi.js` owns the pharmacy sales list/detail/create HTTP contract.
- The register uses `/api/v1/pharmacy/sales` and never uses ClinicFlow `/api/v1/bills`.
