# PR391 — Configuration and project-root repair

- Restored `backend/src/main/resources/application.yml` byte-for-byte from the supplied PR386 known-working baseline.
- Kept the database URL, username, datasource fallback, JPA validation, SQL schema initialization, server port, management exposure, upload path, SMTP environment configuration, and invoice/OCR settings from that baseline.
- Normalized the archive to one project root: `DLM-Pharmacy-PR391-Business-GST-Branch-UI-Repair/`.
- Kept the backend launcher using a secure PowerShell password prompt and process-scoped `DB_PASSWORD`; it does not print the password.

The credential fallback in the restored baseline is preserved for compatibility as requested. Because the credential was exposed in a screenshot, rotate it in PostgreSQL and update the local environment/secret store before sharing or deploying this archive.
