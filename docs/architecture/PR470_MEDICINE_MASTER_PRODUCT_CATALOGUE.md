# PR470 — Medicine Master & Product Catalogue (F-085–F-133)

## Data ownership contract

**Product-level data describes the medicine definition and rules. Batch-level data describes a specific received lot.** These two scopes must not be collapsed.

### Product-level — Medicine Master / Add Product

- Packaging configuration: units per strip, strips per box, units per carton, base/purchase/sale units, loose tablet/capsule permissions and validated conversion ratios.
- Default/reference pricing and policy: purchase reference, PTR, PTS, MRP reference, maximum retail price, wholesale/retail defaults, customer-category/distributor-specific effective-dated rules, discounts and tax basis.
- Product tax classification: HSN, GST rate/treatment and inclusive/exclusive basis.
- Regulatory/dispensing controls: schedule, prescription-required, restricted sale, pharmacist supervision, patient/prescriber data requirements and controlled-stock register requirement.
- Operational requirements: batch tracking, expiry tracking, recall/quarantine workflow applicability and cold-chain requirement.
- Product identifiers/barcodes, manufacturer/category associations and active/deactivated state.

### Batch-level — Purchase Invoice / Goods Receipt / Inventory

- Actual batch number, manufacturing/expiry dates, received quantity and free quantity.
- Actual purchase invoice/supplier references, purchase cost, printed batch MRP and batch-specific tax/discount facts.
- Batch-specific recall, quarantine, cold-chain verification and controlled-stock movement evidence.
- Stock quantity and movement ledger.

Creating or editing a product must not create a batch, stock balance, purchase line or goods receipt. Product defaults must never overwrite existing batch facts or historical transactions.

## Implementation in this PR

- Additive PR470 migration adds product-level packaging/pricing/control fields, packaging conversion definitions and immutable conversion history.
- Effective-dated price and discount rules (including customer-category and distributor segments) and price history are separated from actual batch purchase cost/MRP. New rules enter an approval queue; indicative margin is calculated from product reference prices.
- Batch compliance data is keyed to an already-existing stock batch; it does not create batches.
- Product deactivation is soft. Product merge records a source snapshot and deactivates/locks the source; it does not delete or rewrite historical transaction references.
- Add Product exposes product-level packaging, pricing and compliance controls and saves them through the dedicated product-configuration API.
- Catalogue maintenance APIs provide bulk price requests (approval-gated), validated bulk HSN/GST changes, manufacturer/category upserts, duplicate candidate review and barcode label data.
- Existing Excel medicine registration remains preview-first and all-or-nothing; no stock/batch records are created.

## API additions

- `PUT /api/v1/pharmacy/medicines/{id}/product-configuration`
- `GET/POST /api/v1/pharmacy/medicines/{id}/packaging-conversions`
- `PUT /api/v1/pharmacy/medicines/{id}/packaging-conversions/{conversionId}`
- `GET /api/v1/pharmacy/medicines/{id}/packaging-conversion-history`
- `GET/POST /api/v1/pharmacy/medicines/{id}/price-rules`
- `PUT /api/v1/pharmacy/medicines/{id}/price-rules/{ruleId}/end-date`\n- `GET /api/v1/pharmacy/medicines/{id}/margin`\n- `GET /api/v1/pharmacy/medicines/{id}/price-history`
- `GET /api/v1/pharmacy/medicine-price-approvals`
- `PUT /api/v1/pharmacy/medicine-price-approvals/{approvalId}`
- `PUT /api/v1/pharmacy/medicines/{id}/status`
- `POST /api/v1/pharmacy/medicines/{sourceId}/merge-into/{targetId}`
- `GET/PUT /api/v1/pharmacy/batches/{batchId}/compliance`
- `POST /api/v1/pharmacy/medicine-catalogue/bulk-prices`
- `POST /api/v1/pharmacy/medicine-catalogue/bulk-tax`
- `POST /api/v1/pharmacy/medicine-catalogue/import-manufacturers`
- `POST /api/v1/pharmacy/medicine-catalogue/import-categories`
- `GET /api/v1/pharmacy/medicine-catalogue/duplicate-candidates`
- `GET /api/v1/pharmacy/medicine-catalogue/barcode-label-data/{medicineId}`

## Required verification before acceptance

- Run migrations against a disposable PostgreSQL database matching the PR469 schema; verify populated synthetic medicine, batch, purchase, sale and audit rows remain unchanged.
- Maven compile and backend tests.
- Validate conversion factors, no zero/negative factors, and immutable conversion history.
- Validate price effective dates, inclusive/exclusive basis, pending approval, approved/rejected decisions and history.
- Verify product configuration does not insert/update batch or stock tables.
- Verify batch compliance only updates an existing batch and preserves its identity/quantity.
- Verify merge/deactivation preserves transaction references and source snapshot.
- Verify duplicate medicine/barcode handling and bulk imports/updates reject invalid rows without partial writes.
- Browser validation of Add Product/Edit Product and Medicine Master, including responsive layout and existing regression pages.
- Mark individual F-085–F-133 items complete only when end-to-end acceptance evidence exists.

## Exclusions / safeguards

- No legal classification is inferred. Drug schedule, HSN/GST, controlled status and regulatory flags require verified product/label/business data.
- No batch number, expiry, purchase cost, MRP, quantity or stock is entered on product creation.
- No destructive database reset, drop, truncate, stock rewrite or transaction-history rewrite.
- No merge of products with automatic reassignment of historical sales/purchases/batches.
- No PR merge without explicit owner approval.
