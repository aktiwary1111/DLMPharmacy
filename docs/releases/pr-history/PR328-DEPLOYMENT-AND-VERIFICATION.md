# PR328 local deployment and verification

## Target
One Windows workstation, local PostgreSQL, Spring Boot backend, browser frontend served locally. No cloud OCR or cloud database is required.

## Before first startup
1. Install PostgreSQL and Java 21. Install Maven 3.9+ (the backend POM targets Java 21).
2. Create the dedicated database using `database/create-database.sql` as a PostgreSQL administrator.
3. Set the local process environment variables. At minimum:
   - `DB_URL=jdbc:postgresql://127.0.0.1:5433/dlm_pharmacy`
   - `DB_USERNAME=dlmclinicflow_pr17_app`
   - `DB_PASSWORD=<your locally configured database role password>`
   - `DLM_PHARMACY_INVOICE_STORAGE=<local folder for invoice images/PDFs>`
4. Do not put real passwords in the source tree or commit a `.env.local` file.
5. From `backend`, run `mvn clean verify`, then start with `mvn spring-boot:run`.
6. The configured `schema.sql` initializer applies the idempotent PR328 additions on application startup. Take a database backup before upgrading an existing installation.

## OCR
PaddleOCR remains local. Run the existing `backend/ocr/setup-ocr.ps1` on the Windows workstation to create its local virtual environment and install OCR dependencies/models. OCR processing does not call a cloud OCR API. Initial package/model installation may need internet access.

## Backup / restore
- Run `scripts/backup-pharmacy.ps1` to create a PostgreSQL custom-format dump and copy invoice source files, with SHA-256 checksums.
- Run `scripts/restore-pharmacy.ps1 -BackupFolder <backup-folder>` to restore. It requires typing `RESTORE` because the database will be overwritten.
- Test restore on a separate test database before relying on a backup for disaster recovery.

## Verification still required before live use
- `mvn clean verify` on the target Windows workstation.
- Fresh-database schema initialization and upgrade from PR327 database.
- API integration tests for purchase posting/returns, sales, GST, FEFO, insufficient stock rollback, supplier payments, stock-count approval and backup/restore.
- UI end-to-end tests in the actual Windows browser.
- Verify GST treatment and credit-note numbering/format with the pharmacy's accountant and applicable compliance adviser.

The static checks included in `qa/pr328-operations-static-regression.py` do not replace these integration and business acceptance tests.
