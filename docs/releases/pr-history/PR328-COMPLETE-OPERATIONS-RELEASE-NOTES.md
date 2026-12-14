# DLM Pharmacy PR328 — Operations and Stock-Control Release

Base: user-uploaded `DLM-Pharmacy-PR327-OCR-GST-Corrections (1).zip`

## Confirmed operating decisions
- Single Windows computer; local PostgreSQL, Spring Boot and frontend; no cloud dependency.
- FEFO batch allocation for sales.
- Sales exclude expired, recalled and quarantined stock and fail atomically when eligible stock is insufficient.
- GST supports intra-state CGST + SGST and inter-state IGST.
- Sales returns reverse the original sale-line tax split and put returned stock into quarantine pending inspection.
- Purchase returns now retain taxable value and CGST/SGST/IGST reversal values from the original purchase line.

## Backend operations added
- `POST /api/v1/pharmacy/sales` — atomic sale posting, FEFO batch depletion, stock ledger entries, GST split and payment capture.
- `GET /api/v1/pharmacy/sales` — date-filterable sales list.
- `POST /api/v1/pharmacy/sales/{saleId}/returns` — linked sales credit note, quantity ceiling based on unreturned sold quantity, tax reversal and quarantine of returned stock.
- `POST /api/v1/pharmacy/suppliers/{supplierId}/payments` — supplier payment voucher and optional invoice allocations.
- `POST /api/v1/pharmacy/stock-counts` — draft physical count session.
- `POST /api/v1/pharmacy/stock-counts/{id}/approve` — approved variance adjustments and stock-ledger entries.
- `PUT /api/v1/pharmacy/inventory/batches/{batchId}/quality-status` — record recall/quarantine state and reason.
- Existing purchase-return endpoint now stores tax-component reversals and original supplier invoice reference.

## Database additions
- Sales invoice, sale-line, payment, sales-return and sales-return-line tables.
- Supplier payment vouchers and invoice allocation table.
- Stock-count sessions and lines.
- Batch recall/quarantine flags and reason fields.
- Audit log.
- Purchase-return GST component fields.
- Append-only trigger on `pharmacy_stock_ledger`; use compensating entries rather than editing movement history.

The schema additions are idempotent and are appended to `backend/src/main/resources/db/schema.sql`, which is already configured as the application's schema initialization source.

## Security and local data protection
- Removed the baked-in database password from `application.yml`; set `DB_PASSWORD` in the local process environment.
- Added `.env.example` with placeholders only.
- Added PowerShell PostgreSQL + invoice-file backup and restore scripts under `scripts/`.

## Important limitations / deployment gate
This release is an implementation candidate, not certified production-ready software yet. It still requires a clean Maven build, application startup against a fresh PostgreSQL database, migration/schema validation, API integration tests and Windows UI end-to-end testing. Maven and PostgreSQL client/server tools are not available in the authoring environment, so those runtime checks cannot be honestly reported as passed here.

The frontend has not yet been wired to all new operational endpoints. The APIs and schema are present, but sales return, supplier payment allocation and physical stock-count screens still need UI integration before staff can use those workflows entirely through the application.
