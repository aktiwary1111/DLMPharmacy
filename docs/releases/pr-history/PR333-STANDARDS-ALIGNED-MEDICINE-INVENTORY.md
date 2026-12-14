# PR333 — Standards-Aligned Medicine Catalogue & Inventory

## Baseline
Built on DLM Pharmacy PR332. This release keeps the existing physical `pharmacy_*` tables and compatibility views. It does not require a second database, user, branch, or store.

## What changed
- Extended `medicine_catalogue` with product classification, route, strength metadata, market, lifecycle and catalogue provenance.
- Added normalized ingredient, identifier, alias, packaging and unit tables.
- Extended local medicine settings with default local pricing, supplier, location, currency and price-control metadata.
- Extended batch records with manufacturing date, PTR/PTS, landed cost, receipt provenance, stock status and GS1 raw-scan support.
- Linked purchase lines to their resulting batch where a safe exact match exists.
- Extended stock ledger with unit/cost/MRP snapshots, reason, actor, reversal, idempotency and correlation metadata.
- Added sales-line snapshots for batch number, expiry, MRP, cost, currency, unit conversion and HSN.
- Extended supplier compliance metadata.
- Preserved existing records; no `DROP TABLE`, `TRUNCATE`, or destructive column replacement is included.

## Standards profile
- GS1 identifiers and application-identifier concepts for GTIN, lot, production/expiry and serial data.
- HL7 FHIR R5-compatible product concepts (identifier, code/name, ingredients, strength, dose form, route and packaging).
- UCUM-compatible codes for measurable units, plus controlled pharmacy packaging units with explicit conversion.
- ISO 8601-compatible PostgreSQL `DATE` and `TIMESTAMPTZ` storage.
- ISO 4217 currency code storage (INR default for this deployment).
- India-specific HSN/GST and drug-schedule fields retained as jurisdiction-specific controls.

Use of these mappings does not constitute certification or automatic regulatory compliance. SNOMED CT codes are not made mandatory until terminology licensing and India-specific value sets are established.

## Applying the schema
The existing application bootstraps `db/schema.sql`. The idempotent migration is also supplied separately at:
`backend/src/main/resources/db/PR333_STANDARDS_ALIGNED_MEDICINE_INVENTORY.sql`

1. Stop the application.
2. Take a PostgreSQL backup and verify it is restorable.
3. Apply the migration once to a copy/staging database first, or start the application against the staging database so the normal schema bootstrap runs.
4. Review row counts, warnings, duplicate identifiers and the batch/purchase-line backfill report.
5. Run the regression checklist below before using the updated application against the working database.

No existing data is intentionally deleted. The owner's permission to clear development data is not used because preserving existing purchase, billing and stock history is safer and unnecessary for this additive migration.

## Important scope and verification
This PR adds database structures and migration/backfill logic. It does not yet expose every optional catalogue field in the medicine create/edit UI or add a full GS1 scanner, external catalogue API, SNOMED terminology service, or automatic supplier/manufacturer matching. Those require separate UI/API integrations and authoritative data sources.

The legacy barcode is backfilled as an unverified `LOCAL` identifier; it is not assumed to be a valid GTIN. Existing free-text ingredient details are retained; they are not automatically split into ingredient rows because doing so without review could create incorrect clinical data.

## Regression checklist
- Existing medicine list/create/edit and duplicate detection.
- Purchase invoice OCR review, line mapping and goods receipt.
- Existing medicine selection and inline medicine creation.
- Multiple batches for one medicine with different MRPs.
- FEFO allocation and expiry/recalled/quarantined stock exclusion.
- Billing, sales returns and purchase returns.
- Stock count, adjustment and ledger append-only trigger.
- Supplier ledger and payments.
- Reconciliation: batch on-hand quantities against ledger net movements.

## Verification performed in this packaging environment
- Archive structure and target schema sections inspected.
- Migration is additive and uses `IF NOT EXISTS` for schema objects/columns.
- No destructive data statements included.
- PostgreSQL server/client and Maven were not available in the packaging environment; live migration, SQL execution, Java compilation and UI/browser regression are not claimed as passed.
