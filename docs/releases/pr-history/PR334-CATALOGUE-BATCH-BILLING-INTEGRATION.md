# PR334 — Catalogue, Batch and Billing Integration

## Included
- Retains PR333 catalogue and local medicine-master synchronization.
- Purchase Review captures manufacturing date, PTS and landing cost in addition to existing batch, expiry, PTR, MRP, purchase rate, GST, HSN and scheme fields.
- Goods Receipt copies batch facts, supplier, invoice and source purchase-line provenance into the batch record.
- The posted purchase line is linked to the exact resulting batch.
- Billing validates entered selling price against the MRP of each FEFO-allocated batch.
- Existing batch MRP remains independent; receiving a new batch does not overwrite the previous batch's MRP.
- `application.yml` retains the DB_URL and DB_USERNAME environment overrides and uses the requested DB_PASSWORD fallback.

## Validation performed
- `node --check` passed for Pharmacy.js.
- Source-level checks completed for purchase posting and FEFO billing price validation.
- Maven compilation and live PostgreSQL migration/integration tests were not run in this environment.

## Security note
The supplied database password is present as a local fallback in application.yml as requested. Do not commit this file to a public repository or share this archive. For deployed/shared environments, supply DB_PASSWORD through a secret/environment variable.
