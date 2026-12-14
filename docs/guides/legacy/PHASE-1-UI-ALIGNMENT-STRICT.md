# DLM Pharmacy — strict ClinicFlow UI alignment

- Header structure is cloned from PR-309 `frontend/index.html`; the product label is the only brand-copy change: `DLMClinicFlow` -> `DLM Pharmacy`.
- Pharmacy navigation reuses ClinicFlow `.dlm-main-nav` / `.dlm-nav-item` classes and the original header/account structure.
- `PatientRegistrationPage.js` and `PatientRegistrationPage.css` are copied byte-for-byte from PR-309. The registration form UI and client-side validation are not rewritten.
- Pharmacy customer persistence uses `/api/v1/pharmacy/customers`; it does not write to `/api/v1/patients`.
- Customer schema columns are added with idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.
