# DLM Pharmacy — PR387 GTIN / UPIC Identifier Controls

## Scope

This change extends the existing product identity model. It does not replace `medicine_catalogue`, `pharmacy_medicines`, `pharmacy_manufacturers`, or the existing identifier table.

### Database
- Adds `UPIC` to the supported `medicine_catalogue_identifiers.identifier_scheme` values.
- Adds a SQL-language GS1 GTIN check-digit function and `NOT VALID` check constraints. Existing historic rows are not rejected during startup; new or updated GTIN/UPIC rows must pass validation.
- Adds a canonical expression unique index so EAN-13/GTIN-13 and UPC-A/GTIN-12 aliases cannot create duplicate identifiers at the same packaging level. Backend canonicalises EAN/UPC labels before persistence.
- Adds a global unique index for UPIC values because UPIC identifies the product and is not a packaging-level barcode.
- Retains legacy identifier rows and local barcode values; they are not silently reclassified as GTIN or UPIC.
- Existing manufacturer foreign keys in `pharmacy_medicines` and `medicine_catalogue` are retained. Manufacturer display text remains for compatibility.

### Backend
- Canonicalises EAN / UPC aliases before persistence.
- Validates GTIN length and GS1 check digit and validates UPIC length before writing identifiers.
- Includes identifier values in medicine search, including GTIN and UPIC.
- Returns separate `gtin_values` and `upic_values` for UI presentation.

### UI pages
- Add Product: supports GTIN-8/12/13/14, manufacturer UPIC, local barcode and other identifiers; validates GTIN before submit; explains EAN/UPC canonicalisation and legacy barcode handling.
- Medicine & Product Master: adds optional GTIN and Manufacturer UPIC columns (available in Columns; hidden by default to avoid widening the landing grid).
- Inventory product details: displays GTIN and UPIC separately from the legacy/local barcode.
- Billing: search prompt now identifies GTIN and manufacturer UPIC as supported search identifiers. Existing identifier-based matching remains in place.

### Explicitly unchanged
- Purchase Invoice pages, purchase invoice APIs, purchase invoice persistence, purchase line data, batches, stock and stock ledger.
- Existing SKU generation and medicine IDs.
- Existing manufacturer text values and manufacturer master records.

## Deployment

All PR387 database changes are included directly in `backend/src/main/resources/db/schema.sql` and use the existing Spring Boot `spring.sql.init.mode: always` initialization path. There is no custom migration runner and no separate PR387 migration execution path. The GTIN validator is a SQL-language function with no internal semicolons, so Spring's default semicolon statement separator can execute it as one statement.

Take a PostgreSQL backup before deployment. Startup against the target PostgreSQL database is still required to confirm the DDL and indexes execute successfully.

## Verification performed in this workspace

- `node --check` passed for AddProduct, MedicineMaster, Inventory and PharmacyBillForm JavaScript.
- PR387 static contract checks passed (schema.sql-only database DDL, backend validation, UI coverage and frontend/backend static-resource byte parity).
- - Frontend and Spring Boot static copies are byte-identical for all four changed JavaScript files.

## Verification not performed

- Full Maven/Spring Boot build: not run because Maven is not installed in this workspace (`mvn: command not found`). The new migration-runner Java source was syntax-compiled separately against minimal API stubs; this is not a substitute for the full dependency-backed build.
- PostgreSQL migration execution/integration tests: not run; no PostgreSQL client/server is available in this workspace. The SQL-language function avoids the reported dollar-quote splitting defect, but schema initialization must still be confirmed against the user’s PostgreSQL instance.
- Live browser UI verification: not run. The UI changes have static syntax/contract checks only; they are not represented as browser-tested.
