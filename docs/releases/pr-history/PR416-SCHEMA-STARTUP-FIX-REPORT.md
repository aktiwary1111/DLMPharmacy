# PR416 Schema Startup Fix – Follow-up Correction

## Verified failure
The user's 2026-12-08 startup log confirms:
- PostgreSQL database `dlm_pharmacy_pr416` exists and application credentials connect successfully.
- Spring Boot still fails at statement #199 while creating `idx_medicine_catalogue_external`.
- PostgreSQL reports `column "catalogue_source" does not exist`.

## Root cause
The prior correction added `catalogue_source` and `external_catalogue_id` to the `CREATE TABLE IF NOT EXISTS medicine_catalogue` definition and retained an `ALTER TABLE` near the end of the SQL script. That does not repair a table already created by an earlier partially completed startup: `CREATE TABLE IF NOT EXISTS` leaves that existing table unchanged, and the late `ALTER TABLE` is never reached because index creation fails first.

## Change made
File modified:
- `backend/src/main/resources/db/pr416-clean-branch-schema.sql`

Added an idempotent `ALTER TABLE medicine_catalogue ADD COLUMN IF NOT EXISTS ...` immediately before `idx_medicine_catalogue_external` is created. This repairs the partially created table before the index statement executes and is safe when the columns already exist.

## Safety
- Does not drop, truncate, or recreate the database.
- Does not remove existing medicine catalogue records.
- Uses `ADD COLUMN IF NOT EXISTS` with defaults for the source field.

## Validation
- Static ordering check: PASS — the compatibility `ALTER TABLE` occurs immediately before the affected index.
- Duplicate/placement check: PASS — exactly one new early repair block was inserted; original later compatibility declaration retained.
- ZIP integrity: to be checked after packaging.
- Full Spring Boot/PostgreSQL runtime: NOT verified in this environment; requires user's local PostgreSQL runtime. Do not treat this package as runtime-certified until startup reaches `Started DlmPharmacyApplication`.
