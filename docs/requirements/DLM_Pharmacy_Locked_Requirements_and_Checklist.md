# DLM Pharmacy — Locked Product Requirements & Delivery Checklist

**Document status:** Approved product-area baseline — product-owner approval recorded 18 December 2026 for the 17 product areas. This approval does not approve every individual Feature ID for implementation; each Feature ID remains Pending until explicitly selected and approved.
**Purpose:** One canonical project document for the complete feature scope, individual checklists, architecture, API catalogue, database model, branch security, audit controls, deployment modes and release acceptance.

## Requirement lock and change control

- This document is the single source of truth for product scope. The 17 feature areas and every Feature ID in the register are the complete planned scope baseline.
- Work only on the next explicitly selected feature or approved dependency. Do not add unrelated enhancements, redesigns or speculative features mid-PR.
- A feature is not approved merely because it is listed. Product owner must mark its decision as **Approved** before implementation.
- New requirements, changed acceptance criteria, exclusions or scope additions require a written change request with reason, impact, dependencies, API/DB/security effects, estimate and explicit product-owner approval.
- Do not silently remove, reinterpret, split or combine Feature IDs. Preserve traceability; create linked child IDs only after approval.
- Complete one feature (or explicitly approved cohesive slice) end-to-end before moving to the next: UI, API, DB, permissions, branch scope, audit, tests, documentation and acceptance evidence.
- Keep deferred and rejected items visible with rationale. Never mark them complete.
- Every PR must state Feature IDs covered, exclusions, impacted files, API/DB changes, risks, tests and evidence. No merge without explicit user approval.
- Protect populated PostgreSQL data: no reset/drop/truncate/seed/migration against the user database without explicit approval. Use disposable synthetic DBs for destructive tests.
- Preserve page-owned JS/CSS/rendering/state/events/validation/API interactions and existing UI. No page may call another page’s internal functions.

### Feature completion checklist (apply to every Feature ID)

- [ ] Product-owner decision recorded as Approved.
- [ ] Acceptance criteria and dependencies confirmed; scope/exclusions written.
- [ ] UI/page ownership and UX behaviour verified.
- [ ] API request/response/error contracts documented and tested.
- [ ] Database entities, constraints, indexes, migrations and rollback impact reviewed.
- [ ] Business/branch scope and permission checks verified, including negative cross-branch tests.
- [ ] Required audit events and sensitive-data redaction verified.
- [ ] Financial, tax, stock and ledger effects reconciled where applicable.
- [ ] Unit, integration, contract and browser tests pass.
- [ ] Regression and existing workflow checks pass.
- [ ] Documentation updated in the same PR.
- [ ] Evidence, commit SHA, PR number and test results recorded.
- [ ] User accepts the feature; only then mark Complete.

## 1. Complete feature-by-feature register

Use the checkboxes in Section 2 to track every feature. The detailed register below preserves the source catalogue fields and acceptance notes.

### Feature Register

| Feature ID | Product Area | Sub-area | Requirement | Classification | Current Audit Position | Priority | User Decision | Acceptance Evidence / Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-001 |  |  |  |  |  |  |  | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-002 | 1. Dashboard and business overview | 1.1 Sales dashboard | Today's net sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-003 | 1. Dashboard and business overview | 1.1 Sales dashboard | Sales excluding GST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-004 | 1. Dashboard and business overview | 1.1 Sales dashboard | Sales returns and refunds. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-005 | 1. Dashboard and business overview | 1.1 Sales dashboard | Discounts allowed. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-006 | 1. Dashboard and business overview | 1.1 Sales dashboard | Cash collections. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-007 | 1. Dashboard and business overview | 1.1 Sales dashboard | UPI collections. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-008 | 1. Dashboard and business overview | 1.1 Sales dashboard | Card collections. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-009 | 1. Dashboard and business overview | 1.1 Sales dashboard | Bank collections. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-010 | 1. Dashboard and business overview | 1.1 Sales dashboard | Credit sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-011 | 1. Dashboard and business overview | 1.1 Sales dashboard | Outstanding customer dues. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-012 | 1. Dashboard and business overview | 1.1 Sales dashboard | Number of bills. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-013 | 1. Dashboard and business overview | 1.1 Sales dashboard | Average bill value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-014 | 1. Dashboard and business overview | 1.1 Sales dashboard | Hourly sales trends. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-015 | 1. Dashboard and business overview | 1.1 Sales dashboard | Daily, weekly, monthly and yearly sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-016 | 1. Dashboard and business overview | 1.1 Sales dashboard | Comparison with previous periods. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-017 | 1. Dashboard and business overview | 1.1 Sales dashboard | Branch-wise sales. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-018 | 1. Dashboard and business overview | 1.1 Sales dashboard | Cashier-wise and pharmacist-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-019 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Total stock quantity. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-020 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Total stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-021 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Saleable stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-022 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Quarantined stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-023 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Blocked stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-024 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Expired stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-025 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Medicines expiring within 30, 60 and 90 days. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-026 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Out-of-stock medicines. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-027 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Low-stock medicines. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-028 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Overstocked medicines. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-029 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Non-moving stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-030 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Fast-moving stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-031 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Pending purchase receipts. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-032 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Pending supplier returns. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-033 | 1. Dashboard and business overview | 1.2 Inventory dashboard | Stock-count discrepancies. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-034 | 1. Dashboard and business overview | 1.3 Financial dashboard | Cash balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-035 | 1. Dashboard and business overview | 1.3 Financial dashboard | Bank balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-036 | 1. Dashboard and business overview | 1.3 Financial dashboard | UPI clearing balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-037 | 1. Dashboard and business overview | 1.3 Financial dashboard | Customer outstanding. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-038 | 1. Dashboard and business overview | 1.3 Financial dashboard | Supplier outstanding. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-039 | 1. Dashboard and business overview | 1.3 Financial dashboard | Today's expenses. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-040 | 1. Dashboard and business overview | 1.3 Financial dashboard | Gross profit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-041 | 1. Dashboard and business overview | 1.3 Financial dashboard | Net profit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-042 | 1. Dashboard and business overview | 1.3 Financial dashboard | GST payable. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-043 | 1. Dashboard and business overview | 1.3 Financial dashboard | Input tax credit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-044 | 1. Dashboard and business overview | 1.3 Financial dashboard | Pending supplier payments. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-045 | 1. Dashboard and business overview | 1.3 Financial dashboard | Pending customer collections. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-046 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Medicine expiry alerts. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-047 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Reorder alerts. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-048 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Supplier payment due dates. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-049 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Customer collection due dates. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-050 | 1. Dashboard and business overview | 1.4 Alerts and reminders | GST return due dates. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-051 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Drug licence expiry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-052 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Pharmacist registration/credential expiry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-053 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Insurance and other business licence reminders, where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-054 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Backup failure. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-055 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Email failure. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-056 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Unusual discounts or stock adjustments. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-057 | 1. Dashboard and business overview | 1.4 Alerts and reminders | Failed reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-058 | 2. Medicine master and product catalogue | 2.1 Medicine details | Medicine name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-059 | 2. Medicine master and product catalogue | 2.1 Medicine details | Generic name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-060 | 2. Medicine master and product catalogue | 2.1 Medicine details | Brand name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-061 | 2. Medicine master and product catalogue | 2.1 Medicine details | Salt/active ingredient. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-062 | 2. Medicine master and product catalogue | 2.1 Medicine details | Strength and concentration. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-063 | 2. Medicine master and product catalogue | 2.1 Medicine details | Dosage form: tablet, capsule, syrup, injection, ointment, drops, etc. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-064 | 2. Medicine master and product catalogue | 2.1 Medicine details | Manufacturer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-065 | 2. Medicine master and product catalogue | 2.1 Medicine details | Marketer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-066 | 2. Medicine master and product catalogue | 2.1 Medicine details | Category and subcategory. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-067 | 2. Medicine master and product catalogue | 2.1 Medicine details | Therapeutic class. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-068 | 2. Medicine master and product catalogue | 2.1 Medicine details | Prescription-required flag. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-069 | 2. Medicine master and product catalogue | 2.1 Medicine details | Drug schedule classification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-070 | 2. Medicine master and product catalogue | 2.1 Medicine details | Controlled medicine classification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-071 | 2. Medicine master and product catalogue | 2.1 Medicine details | HSN code. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-072 | 2. Medicine master and product catalogue | 2.1 Medicine details | GST classification and rate. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-073 | 2. Medicine master and product catalogue | 2.1 Medicine details | Barcode. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-074 | 2. Medicine master and product catalogue | 2.1 Medicine details | SKU. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-075 | 2. Medicine master and product catalogue | 2.1 Medicine details | GTIN/UPC, where available. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-076 | 2. Medicine master and product catalogue | 2.1 Medicine details | Product image. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-077 | 2. Medicine master and product catalogue | 2.1 Medicine details | Storage instructions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-078 | 2. Medicine master and product catalogue | 2.1 Medicine details | Cold-chain requirement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-079 | 2. Medicine master and product catalogue | 2.1 Medicine details | Product description. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-080 | 2. Medicine master and product catalogue | 2.1 Medicine details | Active/inactive status. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-081 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Purchase unit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-082 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Base stock unit. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-083 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Sale unit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-084 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Pack size. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-085 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Units per strip. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-086 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Strips per box. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-087 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Units per carton. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-088 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Loose tablet sale. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-089 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Loose capsule sale. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-090 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Unit conversion. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-091 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Purchase and sales conversion validation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-092 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Pack-level and unit-level pricing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-093 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Free goods and scheme quantities. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-094 | 2. Medicine master and product catalogue | 2.2 Packaging and unit conversion | Conversion history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-095 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Purchase price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-096 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | PTR. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-097 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | PTS. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-098 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | MRP. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-099 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Selling price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-100 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Maximum permitted retail price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-101 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Wholesale price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-102 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Retail price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-103 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Customer-category pricing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-104 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Distributor pricing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-105 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Discount rules. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-106 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | GST rate. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-107 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | HSN. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-108 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Tax-inclusive or tax-exclusive price configuration. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-109 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Price effective date. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-110 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Historical purchase and selling prices. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-111 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Margin calculation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-112 | 2. Medicine master and product catalogue | 2.3 Pricing and tax | Price change approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-113 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Schedule H/H1/X classification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-114 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Prescription-required status. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-115 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Restricted sale flag. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-116 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Pharmacist supervision requirement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-117 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Patient/prescriber information requirements. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-118 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Batch tracking requirement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-119 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Expiry tracking requirement. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-120 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Recall flag. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-121 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Quarantine flag. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-122 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Cold-chain flag. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-123 | 2. Medicine master and product catalogue | 2.4 Medicine controls | Controlled-stock register requirement. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-124 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Bulk medicine import from Excel. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-125 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Bulk update of prices. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-126 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Bulk update of GST and HSN. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-127 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Barcode label generation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-128 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Duplicate medicine detection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-129 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Duplicate barcode detection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-130 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Manufacturer import. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-131 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Category import. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-132 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Product merge with audit history. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-133 | 2. Medicine master and product catalogue | 2.5 Import and master-data utilities | Product deactivation without deleting historical transactions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-134 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-135 | 3. Supplier management and procurement | 3.1 Supplier master | Legal business name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-136 | 3. Supplier management and procurement | 3.1 Supplier master | Address. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-137 | 3. Supplier management and procurement | 3.1 Supplier master | Contact person. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-138 | 3. Supplier management and procurement | 3.1 Supplier master | Mobile and email. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-139 | 3. Supplier management and procurement | 3.1 Supplier master | GSTIN. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-140 | 3. Supplier management and procurement | 3.1 Supplier master | PAN, where collected and applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-141 | 3. Supplier management and procurement | 3.1 Supplier master | Drug sale licence number. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-142 | 3. Supplier management and procurement | 3.1 Supplier master | Licence type. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-143 | 3. Supplier management and procurement | 3.1 Supplier master | Licence validity. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-144 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier category. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-145 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier bank account. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-146 | 3. Supplier management and procurement | 3.1 Supplier master | Payment terms. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-147 | 3. Supplier management and procurement | 3.1 Supplier master | Credit period. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-148 | 3. Supplier management and procurement | 3.1 Supplier master | Credit limit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-149 | 3. Supplier management and procurement | 3.1 Supplier master | Opening balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-150 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier status. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-151 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier documents. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-152 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier product catalogue. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-153 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier-specific medicine rates. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-154 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier rate history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-155 | 3. Supplier management and procurement | 3.1 Supplier master | Supplier performance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-156 | 3. Supplier management and procurement | 3.2 Purchase requisition | Medicine requirement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-157 | 3. Supplier management and procurement | 3.2 Purchase requisition | Current available stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-158 | 3. Supplier management and procurement | 3.2 Purchase requisition | Minimum stock level. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-159 | 3. Supplier management and procurement | 3.2 Purchase requisition | Reorder quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-160 | 3. Supplier management and procurement | 3.2 Purchase requisition | Expected demand. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-161 | 3. Supplier management and procurement | 3.2 Purchase requisition | Preferred supplier. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-162 | 3. Supplier management and procurement | 3.2 Purchase requisition | Requested quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-163 | 3. Supplier management and procurement | 3.2 Purchase requisition | Requesting branch. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-164 | 3. Supplier management and procurement | 3.2 Purchase requisition | Requested by. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-165 | 3. Supplier management and procurement | 3.2 Purchase requisition | Approval status. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-166 | 3. Supplier management and procurement | 3.2 Purchase requisition | Requisition history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-167 | 3. Supplier management and procurement | 3.3 Purchase order | Purchase order number. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-168 | 3. Supplier management and procurement | 3.3 Purchase order | Supplier. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-169 | 3. Supplier management and procurement | 3.3 Purchase order | Order date. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-170 | 3. Supplier management and procurement | 3.3 Purchase order | Expected delivery date. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-171 | 3. Supplier management and procurement | 3.3 Purchase order | Medicine lines. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-172 | 3. Supplier management and procurement | 3.3 Purchase order | Batch requirements, where known. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-173 | 3. Supplier management and procurement | 3.3 Purchase order | Quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-174 | 3. Supplier management and procurement | 3.3 Purchase order | Free quantity expectations. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-175 | 3. Supplier management and procurement | 3.3 Purchase order | PTR/PTS. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-176 | 3. Supplier management and procurement | 3.3 Purchase order | Discount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-177 | 3. Supplier management and procurement | 3.3 Purchase order | Scheme. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-178 | 3. Supplier management and procurement | 3.3 Purchase order | GST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-179 | 3. Supplier management and procurement | 3.3 Purchase order | Expected total. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-180 | 3. Supplier management and procurement | 3.3 Purchase order | Terms and conditions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-181 | 3. Supplier management and procurement | 3.3 Purchase order | Purchase order approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-182 | 3. Supplier management and procurement | 3.3 Purchase order | Partial order receipt. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-183 | 3. Supplier management and procurement | 3.3 Purchase order | Outstanding order quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-184 | 3. Supplier management and procurement | 3.3 Purchase order | Purchase order cancellation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-185 | 3. Supplier management and procurement | 3.3 Purchase order | Purchase order amendment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-186 | 3. Supplier management and procurement | 3.3 Purchase order | Purchase order history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-187 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Select purchase order. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-188 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Receive full or partial quantities. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-189 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Scan barcode. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-190 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Capture batch number. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-191 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Capture manufacturing date. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-192 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Capture expiry date. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-193 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Capture MRP. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-194 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Capture received quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-195 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Capture free quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-196 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record damaged quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-197 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record short quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-198 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record excess quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-199 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record wrong medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-200 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record rejected quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-201 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record cold-chain condition. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-202 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Record supplier delivery document. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-203 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Attach photographs. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-204 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Inspection and acceptance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-205 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | GRN approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-206 | 3. Supplier management and procurement | 3.4 Goods receipt note (GRN) | Post accepted quantity into inventory. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-207 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Supplier invoice number. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-208 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Invoice date. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-209 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Supplier GSTIN. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-210 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Supplier drug licence information. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-211 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Invoice upload. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-212 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | PDF/JPEG/image upload. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-213 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | OCR extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-214 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Medicine matching. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-215 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Batch extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-216 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Quantity extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-217 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Rate extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-218 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Discount extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-219 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Scheme extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-220 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | GST extraction. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-221 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | HSN extraction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-222 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Invoice total validation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-223 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | GRN matching. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-224 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Purchase order matching. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-225 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Duplicate invoice detection. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-226 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Tax calculation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-227 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Freight and additional charges. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-228 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Other landed-cost charges. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-229 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Invoice posting. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-230 | 3. Supplier management and procurement | 3.5 Supplier purchase invoice | Invoice cancellation with authorization. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-231 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Buy X get Y free. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-232 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Percentage discount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-233 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Fixed discount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-234 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Free quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-235 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Scheme amount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-236 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Manufacturer promotion. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-237 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Distributor promotion. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-238 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Bonus stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-239 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Purchase price variance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-240 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Landed cost. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-241 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Purchase margin. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-242 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Effective cost per unit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-243 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Supplier-wise price comparison. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-244 | 3. Supplier management and procurement | 3.6 Bulk purchase and scheme management | Scheme profitability analysis. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-245 | 3. Supplier management and procurement | 3.7 Supplier payment | Full payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-246 | 3. Supplier management and procurement | 3.7 Supplier payment | Partial payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-247 | 3. Supplier management and procurement | 3.7 Supplier payment | Multiple invoice payment. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-248 | 3. Supplier management and procurement | 3.7 Supplier payment | Advance payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-249 | 3. Supplier management and procurement | 3.7 Supplier payment | Unallocated payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-250 | 3. Supplier management and procurement | 3.7 Supplier payment | Payment allocation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-251 | 3. Supplier management and procurement | 3.7 Supplier payment | Cash payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-252 | 3. Supplier management and procurement | 3.7 Supplier payment | Bank payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-253 | 3. Supplier management and procurement | 3.7 Supplier payment | UPI payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-254 | 3. Supplier management and procurement | 3.7 Supplier payment | NEFT/RTGS/IMPS reference. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-255 | 3. Supplier management and procurement | 3.7 Supplier payment | Cheque payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-256 | 3. Supplier management and procurement | 3.7 Supplier payment | Payment voucher. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-257 | 3. Supplier management and procurement | 3.7 Supplier payment | Payment approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-258 | 3. Supplier management and procurement | 3.7 Supplier payment | Payment cancellation/reversal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-259 | 3. Supplier management and procurement | 3.7 Supplier payment | Supplier outstanding calculation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-260 | 3. Supplier management and procurement | 3.7 Supplier payment | Payment ageing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-261 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Near expiry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-262 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Expired medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-263 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Damaged medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-264 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Recalled medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-265 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Wrong medicine supplied. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-266 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Excess quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-267 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Wrong batch. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-268 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Wrong MRP. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-269 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Incorrect price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-270 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Quality issue. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-271 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Manufacturer/distributor recall. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-272 | 4. Supplier returns and purchase credit notes | 4.1 Return reasons | Other approved reason. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-273 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Select supplier. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-274 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Select original purchase invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-275 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Select original GRN. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-276 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Select medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-277 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Select original batch. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-278 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Show original purchase quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-279 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Show free quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-280 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Show previous returned quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-281 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Show current stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-282 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Enter return quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-283 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Calculate return value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-284 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Calculate tax reversal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-285 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Record reason. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-286 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Upload return evidence. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-287 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-288 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Create return document. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-289 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Create supplier debit/credit-note tracking. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-290 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Print return document. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-291 | 4. Supplier returns and purchase credit notes | 4.2 Return processing | Record supplier acknowledgement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-292 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Supplier-wise return register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-293 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Medicine-wise return report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-294 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Batch-wise return report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-295 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Return reason report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-296 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Pending supplier credit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-297 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Pending replacements. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-298 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | Supplier return reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-299 | 4. Supplier returns and purchase credit notes | 4.4 Return reports | GST adjustment report. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-300 | 5. Retail billing and POS | 5.1 Billing screen | Search by medicine name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-301 | 5. Retail billing and POS | 5.1 Billing screen | Search by generic name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-302 | 5. Retail billing and POS | 5.1 Billing screen | Search by barcode. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-303 | 5. Retail billing and POS | 5.1 Billing screen | Search by SKU. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-304 | 5. Retail billing and POS | 5.1 Billing screen | Search by manufacturer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-305 | 5. Retail billing and POS | 5.1 Billing screen | Scan barcode continuously. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-306 | 5. Retail billing and POS | 5.1 Billing screen | Auto-suggest medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-307 | 5. Retail billing and POS | 5.1 Billing screen | Batch selection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-308 | 5. Retail billing and POS | 5.1 Billing screen | FEFO selection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-309 | 5. Retail billing and POS | 5.1 Billing screen | Show batch expiry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-310 | 5. Retail billing and POS | 5.1 Billing screen | Show available quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-311 | 5. Retail billing and POS | 5.1 Billing screen | Show MRP. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-312 | 5. Retail billing and POS | 5.1 Billing screen | Show selling price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-313 | 5. Retail billing and POS | 5.1 Billing screen | Show purchase rate to authorized staff. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-314 | 5. Retail billing and POS | 5.1 Billing screen | Quantity selection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-315 | 5. Retail billing and POS | 5.1 Billing screen | Loose quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-316 | 5. Retail billing and POS | 5.1 Billing screen | Pack conversion. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-317 | 5. Retail billing and POS | 5.1 Billing screen | Discount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-318 | 5. Retail billing and POS | 5.1 Billing screen | GST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-319 | 5. Retail billing and POS | 5.1 Billing screen | Line total. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-320 | 5. Retail billing and POS | 5.1 Billing screen | Invoice subtotal. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-321 | 5. Retail billing and POS | 5.1 Billing screen | Invoice discount. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-322 | 5. Retail billing and POS | 5.1 Billing screen | Taxable amount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-323 | 5. Retail billing and POS | 5.1 Billing screen | CGST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-324 | 5. Retail billing and POS | 5.1 Billing screen | SGST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-325 | 5. Retail billing and POS | 5.1 Billing screen | IGST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-326 | 5. Retail billing and POS | 5.1 Billing screen | Round-off. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-327 | 5. Retail billing and POS | 5.1 Billing screen | Final bill amount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-328 | 5. Retail billing and POS | 5.2 Customer billing | Walk-in customer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-329 | 5. Retail billing and POS | 5.2 Customer billing | Registered customer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-330 | 5. Retail billing and POS | 5.2 Customer billing | Customer search. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-331 | 5. Retail billing and POS | 5.2 Customer billing | Customer GSTIN. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-332 | 5. Retail billing and POS | 5.2 Customer billing | Customer address. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-333 | 5. Retail billing and POS | 5.2 Customer billing | Customer phone. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-334 | 5. Retail billing and POS | 5.2 Customer billing | Customer credit limit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-335 | 5. Retail billing and POS | 5.2 Customer billing | Customer category. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-336 | 5. Retail billing and POS | 5.2 Customer billing | Customer discount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-337 | 5. Retail billing and POS | 5.2 Customer billing | Customer previous purchase history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-338 | 5. Retail billing and POS | 5.2 Customer billing | Customer outstanding balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-339 | 5. Retail billing and POS | 5.2 Customer billing | Patient name, where required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-340 | 5. Retail billing and POS | 5.2 Customer billing | Doctor/prescriber details, where required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-341 | 5. Retail billing and POS | 5.3 Prescription handling | Prescription image upload. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-342 | 5. Retail billing and POS | 5.3 Prescription handling | Prescription number. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-343 | 5. Retail billing and POS | 5.3 Prescription handling | Doctor name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-344 | 5. Retail billing and POS | 5.3 Prescription handling | Doctor registration details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-345 | 5. Retail billing and POS | 5.3 Prescription handling | Patient name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-346 | 5. Retail billing and POS | 5.3 Prescription handling | Prescription date. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-347 | 5. Retail billing and POS | 5.3 Prescription handling | Medicine and dosage details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-348 | 5. Retail billing and POS | 5.3 Prescription handling | Refill tracking. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-349 | 5. Retail billing and POS | 5.3 Prescription handling | Prescription verification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-350 | 5. Retail billing and POS | 5.3 Prescription handling | Pharmacist approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-351 | 5. Retail billing and POS | 5.3 Prescription handling | Prescription retention and retrieval. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-352 | 5. Retail billing and POS | 5.3 Prescription handling | Prescription-to-sale link. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-353 | 5. Retail billing and POS | 5.4 Payment modes | Cash. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-354 | 5. Retail billing and POS | 5.4 Payment modes | UPI. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-355 | 5. Retail billing and POS | 5.4 Payment modes | Debit card. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-356 | 5. Retail billing and POS | 5.4 Payment modes | Credit card. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-357 | 5. Retail billing and POS | 5.4 Payment modes | Bank transfer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-358 | 5. Retail billing and POS | 5.4 Payment modes | NEFT/RTGS. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-359 | 5. Retail billing and POS | 5.4 Payment modes | Wallet, if offered. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-360 | 5. Retail billing and POS | 5.4 Payment modes | Customer credit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-361 | 5. Retail billing and POS | 5.4 Payment modes | Split payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-362 | 5. Retail billing and POS | 5.4 Payment modes | Partial payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-363 | 5. Retail billing and POS | 5.4 Payment modes | Advance adjustment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-364 | 5. Retail billing and POS | 5.4 Payment modes | Refund. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-365 | 5. Retail billing and POS | 5.4 Payment modes | Payment reference. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-366 | 5. Retail billing and POS | 5.4 Payment modes | Settlement tracking. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-367 | 5. Retail billing and POS | 5.5 Bill management | Save draft. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-368 | 5. Retail billing and POS | 5.5 Bill management | Hold bill. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-369 | 5. Retail billing and POS | 5.5 Bill management | Resume bill. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-370 | 5. Retail billing and POS | 5.5 Bill management | Cancel bill with reason. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-371 | 5. Retail billing and POS | 5.5 Bill management | Reprint invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-372 | 5. Retail billing and POS | 5.5 Bill management | Email invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-373 | 5. Retail billing and POS | 5.5 Bill management | WhatsApp invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-374 | 5. Retail billing and POS | 5.5 Bill management | Duplicate invoice protection. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-375 | 5. Retail billing and POS | 5.5 Bill management | Print thermal receipt. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-376 | 5. Retail billing and POS | 5.5 Bill management | Print A4 tax invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-377 | 5. Retail billing and POS | 5.5 Bill management | Invoice PDF. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-378 | 5. Retail billing and POS | 5.5 Bill management | Credit sale. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-379 | 5. Retail billing and POS | 5.5 Bill management | Customer ledger update. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-380 | 5. Retail billing and POS | 5.5 Bill management | Cashier shift reference. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-381 | 5. Retail billing and POS | 5.5 Bill management | Bill audit history. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-382 | 5. Retail billing and POS | 5.6 Special POS features | Price override approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-383 | 5. Retail billing and POS | 5.6 Special POS features | Discount override approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-384 | 5. Retail billing and POS | 5.6 Special POS features | Negative stock prevention. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-385 | 5. Retail billing and POS | 5.6 Special POS features | Duplicate scan protection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-386 | 5. Retail billing and POS | 5.6 Special POS features | Expired medicine prevention. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-387 | 5. Retail billing and POS | 5.6 Special POS features | Recalled medicine prevention. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-388 | 5. Retail billing and POS | 5.6 Special POS features | Quarantined stock prevention. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-389 | 5. Retail billing and POS | 5.6 Special POS features | Prescription-required medicine warnings. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-390 | 5. Retail billing and POS | 5.6 Special POS features | High-risk medicine warnings. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-391 | 5. Retail billing and POS | 5.6 Special POS features | Cash drawer opening. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-392 | 5. Retail billing and POS | 5.6 Special POS features | Cash drawer closing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-393 | 5. Retail billing and POS | 5.6 Special POS features | Cash shortage/overage. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-394 | 5. Retail billing and POS | 5.6 Special POS features | Offline transaction recovery. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-395 | 5. Retail billing and POS | 5.6 Special POS features | Network failure recovery. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-396 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return against original invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-397 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return without original invoice only under an authorized policy. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-398 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Select original batch. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-399 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Select original sale line. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-400 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return quantity validation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-401 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Partial return. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-402 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Full return. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-403 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return reason. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-404 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return inspection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-405 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return stock quarantine. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-406 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Refund cash. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-407 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Refund UPI/card/bank. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-408 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Refund to customer credit. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-409 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Credit note generation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-410 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | GST adjustment. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-411 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Stock restoration after approval. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-412 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Damaged-return write-off. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-413 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Customer return history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-414 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Refund audit. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-415 | 6. Customer sales returns, refunds and credit notes | 6. Customer sales returns, refunds and credit notes | Return reports. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-416 | 7. Inventory and warehouse management | 7.1 Stock control | Batch-wise stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-417 | 7. Inventory and warehouse management | 7.1 Stock control | Medicine-wise stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-418 | 7. Inventory and warehouse management | 7.1 Stock control | Branch-wise stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-419 | 7. Inventory and warehouse management | 7.1 Stock control | Warehouse-wise stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-420 | 7. Inventory and warehouse management | 7.1 Stock control | Rack/shelf location. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-421 | 7. Inventory and warehouse management | 7.1 Stock control | Opening stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-422 | 7. Inventory and warehouse management | 7.1 Stock control | Purchase receipt. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-423 | 7. Inventory and warehouse management | 7.1 Stock control | Sales deduction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-424 | 7. Inventory and warehouse management | 7.1 Stock control | Customer returns. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-425 | 7. Inventory and warehouse management | 7.1 Stock control | Supplier returns. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-426 | 7. Inventory and warehouse management | 7.1 Stock control | Transfers. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-427 | 7. Inventory and warehouse management | 7.1 Stock control | Adjustments. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-428 | 7. Inventory and warehouse management | 7.1 Stock control | Stock blocking. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-429 | 7. Inventory and warehouse management | 7.1 Stock control | Stock release. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-430 | 7. Inventory and warehouse management | 7.1 Stock control | Stock disposal. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-431 | 7. Inventory and warehouse management | 7.1 Stock control | Expiry tracking. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-432 | 7. Inventory and warehouse management | 7.1 Stock control | Recall tracking. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-433 | 7. Inventory and warehouse management | 7.1 Stock control | Quarantine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-434 | 7. Inventory and warehouse management | 7.1 Stock control | Stock ledger. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-435 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Medicine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-436 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Manufacturer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-437 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Supplier. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-438 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Supplier licence. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-439 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Supplier invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-440 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | GRN. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-441 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Batch number. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-442 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Manufacturing date. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-443 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Expiry date. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-444 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Purchase quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-445 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Free quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-446 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Accepted quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-447 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Purchase price. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-448 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | MRP. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-449 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | GST rate. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-450 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Current quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-451 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Sale history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-452 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Return history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-453 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Recall history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-454 | 7. Inventory and warehouse management | 7.2 Batch-level traceability | Disposal history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-455 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Physical stock count. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-456 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Blind stock count. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-457 | 7. Inventory and warehouse management | 7.3 Stock adjustment | System stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-458 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Counted stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-459 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Variance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-460 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Shortage. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-461 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Excess. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-462 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Damage. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-463 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Expiry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-464 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Theft/loss. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-465 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Write-off. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-466 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Adjustment reason. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-467 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Supporting evidence. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-468 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Supervisor approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-469 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Accounting entry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-470 | 7. Inventory and warehouse management | 7.3 Stock adjustment | Adjustment audit trail. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-471 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | 30-day expiry alert. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-472 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | 60-day expiry alert. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-473 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | 90-day expiry alert. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-474 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Configurable expiry windows. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-475 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Expired stock blocking. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-476 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Near-expiry stock report. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-477 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Supplier return eligibility. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-478 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Batch recall. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-479 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Batch quarantine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-480 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Affected stock identification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-481 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Affected sales identification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-482 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Customer recall notification records. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-483 | 7. Inventory and warehouse management | 7.4 Expiry and recall management | Recall completion report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-484 | 7. Inventory and warehouse management | 7.5 Replenishment | Reorder level. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-485 | 7. Inventory and warehouse management | 7.5 Replenishment | Minimum stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-486 | 7. Inventory and warehouse management | 7.5 Replenishment | Maximum stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-487 | 7. Inventory and warehouse management | 7.5 Replenishment | Reorder quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-488 | 7. Inventory and warehouse management | 7.5 Replenishment | Safety stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-489 | 7. Inventory and warehouse management | 7.5 Replenishment | Lead time. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-490 | 7. Inventory and warehouse management | 7.5 Replenishment | Average daily consumption. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-491 | 7. Inventory and warehouse management | 7.5 Replenishment | Demand forecast. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-492 | 7. Inventory and warehouse management | 7.5 Replenishment | Suggested supplier. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-493 | 7. Inventory and warehouse management | 7.5 Replenishment | Suggested purchase quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-494 | 7. Inventory and warehouse management | 7.5 Replenishment | Purchase requisition creation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-495 | 7. Inventory and warehouse management | 7.5 Replenishment | Reorder report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-496 | 7. Inventory and warehouse management | 7.6 Stock valuation | Purchase cost. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-497 | 7. Inventory and warehouse management | 7.6 Stock valuation | Landed cost. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-498 | 7. Inventory and warehouse management | 7.6 Stock valuation | Weighted average cost. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-499 | 7. Inventory and warehouse management | 7.6 Stock valuation | FIFO valuation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-500 | 7. Inventory and warehouse management | 7.6 Stock valuation | Cost of goods sold. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-501 | 7. Inventory and warehouse management | 7.6 Stock valuation | Closing inventory value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-502 | 7. Inventory and warehouse management | 7.6 Stock valuation | Batch-wise stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-503 | 7. Inventory and warehouse management | 7.6 Stock valuation | Branch-wise stock value. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-504 | 7. Inventory and warehouse management | 7.6 Stock valuation | Expired inventory value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-505 | 7. Inventory and warehouse management | 7.6 Stock valuation | Quarantined inventory value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-506 | 7. Inventory and warehouse management | 7.6 Stock valuation | Damaged inventory value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-507 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Assets. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-508 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Current assets. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-509 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Cash. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-510 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Bank. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-511 | 8. Complete accounting and finance management | 8.1 Chart of accounts | UPI clearing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-512 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Card clearing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-513 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Inventory. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-514 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Customer receivables. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-515 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Supplier advances. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-516 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Liabilities. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-517 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Supplier payables. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-518 | 8. Complete accounting and finance management | 8.1 Chart of accounts | GST payable. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-519 | 8. Complete accounting and finance management | 8.1 Chart of accounts | GST input credit. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-520 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Customer advances. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-521 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Capital. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-522 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Retained earnings. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-523 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Sales income. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-524 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Sales returns. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-525 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Discounts. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-526 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Other income. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-527 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Cost of goods sold. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-528 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Rent. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-529 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Salaries. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-530 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Electricity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-531 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Delivery expenses. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-532 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Bank charges. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-533 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Marketing expenses. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-534 | 8. Complete accounting and finance management | 8.1 Chart of accounts | Other operating expenses. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-535 | 8. Complete accounting and finance management | 8.3 General ledger | Journal register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-536 | 8. Complete accounting and finance management | 8.3 General ledger | General ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-537 | 8. Complete accounting and finance management | 8.3 General ledger | Account ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-538 | 8. Complete accounting and finance management | 8.3 General ledger | Manual journal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-539 | 8. Complete accounting and finance management | 8.3 General ledger | Automatic journal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-540 | 8. Complete accounting and finance management | 8.3 General ledger | Journal approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-541 | 8. Complete accounting and finance management | 8.3 General ledger | Journal reversal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-542 | 8. Complete accounting and finance management | 8.3 General ledger | Journal attachments. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-543 | 8. Complete accounting and finance management | 8.3 General ledger | Journal audit. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-544 | 8. Complete accounting and finance management | 8.3 General ledger | Period lock. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-545 | 8. Complete accounting and finance management | 8.3 General ledger | Opening balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-546 | 8. Complete accounting and finance management | 8.3 General ledger | Closing balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-547 | 8. Complete accounting and finance management | 8.3 General ledger | Account reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-548 | 8. Complete accounting and finance management | 8.4 Customer accounting | Customer ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-549 | 8. Complete accounting and finance management | 8.4 Customer accounting | Opening balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-550 | 8. Complete accounting and finance management | 8.4 Customer accounting | Credit sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-551 | 8. Complete accounting and finance management | 8.4 Customer accounting | Payments received. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-552 | 8. Complete accounting and finance management | 8.4 Customer accounting | Payment allocation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-553 | 8. Complete accounting and finance management | 8.4 Customer accounting | Credit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-554 | 8. Complete accounting and finance management | 8.4 Customer accounting | Refunds. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-555 | 8. Complete accounting and finance management | 8.4 Customer accounting | Customer advances. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-556 | 8. Complete accounting and finance management | 8.4 Customer accounting | Outstanding balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-557 | 8. Complete accounting and finance management | 8.4 Customer accounting | Ageing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-558 | 8. Complete accounting and finance management | 8.4 Customer accounting | Customer statement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-559 | 8. Complete accounting and finance management | 8.4 Customer accounting | Collection reminders. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-560 | 8. Complete accounting and finance management | 8.4 Customer accounting | Bad-debt/write-off approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-561 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Supplier ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-562 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Opening balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-563 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Purchase invoices. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-564 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Supplier payments. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-565 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Supplier returns. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-566 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Credit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-567 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Debit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-568 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Advances. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-569 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Unallocated payments. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-570 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Outstanding balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-571 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Ageing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-572 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Supplier statement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-573 | 8. Complete accounting and finance management | 8.5 Supplier accounting | Supplier reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-574 | 8. Complete accounting and finance management | 8.6 Expense management | Expense categories. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-575 | 8. Complete accounting and finance management | 8.6 Expense management | Rent. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-576 | 8. Complete accounting and finance management | 8.6 Expense management | Salary. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-577 | 8. Complete accounting and finance management | 8.6 Expense management | Electricity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-578 | 8. Complete accounting and finance management | 8.6 Expense management | Internet. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-579 | 8. Complete accounting and finance management | 8.6 Expense management | Transport. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-580 | 8. Complete accounting and finance management | 8.6 Expense management | Delivery. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-581 | 8. Complete accounting and finance management | 8.6 Expense management | Repairs. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-582 | 8. Complete accounting and finance management | 8.6 Expense management | Office supplies. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-583 | 8. Complete accounting and finance management | 8.6 Expense management | Bank charges. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-584 | 8. Complete accounting and finance management | 8.6 Expense management | Marketing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-585 | 8. Complete accounting and finance management | 8.6 Expense management | Insurance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-586 | 8. Complete accounting and finance management | 8.6 Expense management | Professional fees. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-587 | 8. Complete accounting and finance management | 8.6 Expense management | Other operating costs. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-588 | 8. Complete accounting and finance management | 8.6 Expense management | Expense invoice upload. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-589 | 8. Complete accounting and finance management | 8.6 Expense management | GST input eligibility classification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-590 | 8. Complete accounting and finance management | 8.6 Expense management | Approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-591 | 8. Complete accounting and finance management | 8.6 Expense management | Payment recording. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-592 | 8. Complete accounting and finance management | 8.6 Expense management | Expense ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-593 | 8. Complete accounting and finance management | 8.6 Expense management | Expense report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-594 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Opening cash. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-595 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash receipt. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-596 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash payment. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-597 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash transfer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-598 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash deposit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-599 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash withdrawal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-600 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Bank account master. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-601 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Bank statement upload. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-602 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Bank reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-603 | 8. Complete accounting and finance management | 8.7 Cash and bank management | UPI settlement matching. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-604 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Card settlement matching. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-605 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Payment gateway fees. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-606 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Failed transactions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-607 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Reversed transactions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-608 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Closing balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-609 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash denomination count. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-610 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Cash shortage/overage. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-611 | 8. Complete accounting and finance management | 8.7 Cash and bank management | Bank reconciliation report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-612 | 8. Complete accounting and finance management | 8.8 Financial statements | Trial balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-613 | 8. Complete accounting and finance management | 8.8 Financial statements | Profit & Loss. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-614 | 8. Complete accounting and finance management | 8.8 Financial statements | Balance sheet. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-615 | 8. Complete accounting and finance management | 8.8 Financial statements | Cash flow. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-616 | 8. Complete accounting and finance management | 8.8 Financial statements | General ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-617 | 8. Complete accounting and finance management | 8.8 Financial statements | Debtors ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-618 | 8. Complete accounting and finance management | 8.8 Financial statements | Creditors ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-619 | 8. Complete accounting and finance management | 8.8 Financial statements | Inventory control account. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-620 | 8. Complete accounting and finance management | 8.8 Financial statements | GST control accounts. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-621 | 8. Complete accounting and finance management | 8.8 Financial statements | Expense ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-622 | 8. Complete accounting and finance management | 8.8 Financial statements | Fixed assets, if required. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-623 | 8. Complete accounting and finance management | 8.8 Financial statements | Depreciation, if required. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-624 | 8. Complete accounting and finance management | 8.8 Financial statements | Financial year closing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-625 | 9. GST compliance and tax management | 9.1 GST configuration | GSTIN by registration. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-626 | 9. GST compliance and tax management | 9.1 GST configuration | State and place of business. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-627 | 9. GST compliance and tax management | 9.1 GST configuration | GST registration type. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-628 | 9. GST compliance and tax management | 9.1 GST configuration | Composition/regular status, as applicable. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-629 | 9. GST compliance and tax management | 9.1 GST configuration | Taxable supply classification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-630 | 9. GST compliance and tax management | 9.1 GST configuration | Exempt supply classification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-631 | 9. GST compliance and tax management | 9.1 GST configuration | Nil-rated supply classification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-632 | 9. GST compliance and tax management | 9.1 GST configuration | Non-GST supply classification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-633 | 9. GST compliance and tax management | 9.1 GST configuration | HSN mapping. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-634 | 9. GST compliance and tax management | 9.1 GST configuration | GST rate master. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-635 | 9. GST compliance and tax management | 9.1 GST configuration | Effective dates for tax rates. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-636 | 9. GST compliance and tax management | 9.1 GST configuration | CGST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-637 | 9. GST compliance and tax management | 9.1 GST configuration | SGST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-638 | 9. GST compliance and tax management | 9.1 GST configuration | IGST. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-639 | 9. GST compliance and tax management | 9.1 GST configuration | Cess, where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-640 | 9. GST compliance and tax management | 9.1 GST configuration | Reverse charge configuration. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-641 | 9. GST compliance and tax management | 9.1 GST configuration | Place of supply. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-642 | 9. GST compliance and tax management | 9.1 GST configuration | Interstate/intrastate classification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-643 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Supplier legal name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-644 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Supplier address. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-645 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Supplier GSTIN. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-646 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Consecutive invoice number. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-647 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Invoice date. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-648 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Recipient name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-649 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Recipient GSTIN, if registered. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-650 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Recipient address and state details where required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-651 | 9. GST compliance and tax management | 9.2 GST invoice compliance | HSN. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-652 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Description. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-653 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-654 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Unit of measurement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-655 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Total value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-656 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Taxable value. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-657 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Discount. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-658 | 9. GST compliance and tax management | 9.2 GST invoice compliance | GST rate. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-659 | 9. GST compliance and tax management | 9.2 GST invoice compliance | CGST/SGST/IGST amount. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-660 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Place of supply. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-661 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Delivery address, where required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-662 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Reverse charge indicator, where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-663 | 9. GST compliance and tax management | 9.2 GST invoice compliance | Authorized signature/digital signature as required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-664 | 9. GST compliance and tax management | 9.3 GST returns and reports | GSTR-1 sales register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-665 | 9. GST compliance and tax management | 9.3 GST returns and reports | GSTR-1 B2B supplies. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-666 | 9. GST compliance and tax management | 9.3 GST returns and reports | GSTR-1 B2C supplies. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-667 | 9. GST compliance and tax management | 9.3 GST returns and reports | Credit/debit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-668 | 9. GST compliance and tax management | 9.3 GST returns and reports | Amendments. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-669 | 9. GST compliance and tax management | 9.3 GST returns and reports | HSN summary. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-670 | 9. GST compliance and tax management | 9.3 GST returns and reports | GSTR-3B working. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-671 | 9. GST compliance and tax management | 9.3 GST returns and reports | Output tax liability. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-672 | 9. GST compliance and tax management | 9.3 GST returns and reports | Input tax credit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-673 | 9. GST compliance and tax management | 9.3 GST returns and reports | ITC reversals. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-674 | 9. GST compliance and tax management | 9.3 GST returns and reports | Eligible and ineligible ITC. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-675 | 9. GST compliance and tax management | 9.3 GST returns and reports | GSTR-2B import. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-676 | 9. GST compliance and tax management | 9.3 GST returns and reports | GSTR-2B reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-677 | 9. GST compliance and tax management | 9.3 GST returns and reports | Supplier invoice mismatch. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-678 | 9. GST compliance and tax management | 9.3 GST returns and reports | Missing supplier invoices. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-679 | 9. GST compliance and tax management | 9.3 GST returns and reports | Duplicate ITC claims. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-680 | 9. GST compliance and tax management | 9.3 GST returns and reports | GST payment register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-681 | 9. GST compliance and tax management | 9.3 GST returns and reports | GST liability reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-682 | 9. GST compliance and tax management | 9.3 GST returns and reports | GST return filing status. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-683 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | E-invoice applicability assessment. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-684 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | IRN generation, where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-685 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | Acknowledgement number. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-686 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | Signed QR code. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-687 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | Cancellation tracking. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-688 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | IRN status. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-689 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | E-way bill generation, where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-690 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | Transporter details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-691 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | Vehicle number. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-692 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | Dispatch and delivery details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-693 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | E-way bill validity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-694 | 9. GST compliance and tax management | 9.4 E-invoice and e-way bill | E-invoice/e-way bill reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-695 | 9. GST compliance and tax management | 9.5 GST controls | GST rate change effective date. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-696 | 9. GST compliance and tax management | 9.5 GST controls | HSN validation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-697 | 9. GST compliance and tax management | 9.5 GST controls | Tax rounding. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-698 | 9. GST compliance and tax management | 9.5 GST controls | Credit note/debit note linkage. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-699 | 9. GST compliance and tax management | 9.5 GST controls | Duplicate invoice detection. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-700 | 9. GST compliance and tax management | 9.5 GST controls | GSTR-1 versus sales register reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-701 | 9. GST compliance and tax management | 9.5 GST controls | GSTR-2B versus purchase register reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-702 | 9. GST compliance and tax management | 9.5 GST controls | GSTR-3B versus books reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-703 | 9. GST compliance and tax management | 9.5 GST controls | GST payable versus ledger reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-704 | 9. GST compliance and tax management | 9.5 GST controls | Return filing evidence. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-705 | 9. GST compliance and tax management | 9.5 GST controls | Tax-period locking. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-706 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Retail drug licence details. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-707 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Wholesale drug licence details, if applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-708 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Applicable licence forms and categories. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-709 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Licensed premises details. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-710 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Licence validity. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-711 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Renewal reminders. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-712 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Registered pharmacist name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-713 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Pharmacy council registration. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-714 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Registration validity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-715 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Pharmacist shift/attendance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-716 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Pharmacist supervising sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-717 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Authorized person records. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-718 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Licence and registration documents. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-719 | 10. Government of India pharmacy and drug regulatory compliance | 10.1 Drug licences and registered pharmacist | Inspection document repository. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-720 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Drug schedule classification in medicine master. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-721 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Prescription-required flag. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-722 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Prescription capture. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-723 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Prescriber information. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-724 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Patient information. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-725 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Quantity supplied. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-726 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Dispensing pharmacist. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-727 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Prescription verification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-728 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Restricted-sale warnings. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-729 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Separate Schedule H1 register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-730 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Schedule X prescription handling. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-731 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Schedule X duplicate prescription copy retention. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-732 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Audit history. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-733 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Inspection-ready reports. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-734 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Schedule H1 supplies require a separate register with prescriber name and address, patient name, drug name and quantity supplied; the rule specifies retention for three years. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-735 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Schedule X prescriptions require duplicate-prescription handling, with one copy retained for two years under the relevant rule. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-736 | 10. Government of India pharmacy and drug regulatory compliance | 10.2 Schedule H, H1 and X controls | Other relevant prescription, purchase and sale records have their own requirements and retention periods. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-737 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Supplier drug licence number. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-738 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Supplier licence type. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-739 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Supplier licence validity. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-740 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Supplier identity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-741 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Purchase date. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-742 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Drug name. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-743 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-744 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Batch number. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-745 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Manufacturer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-746 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Serially numbered purchase bills. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-747 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Chronological purchase register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-748 | 10. Government of India pharmacy and drug regulatory compliance | 10.3 Purchase records and supplier licence verification | Inspection-ready purchase records. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-749 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Cold-chain medicine classification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-750 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Refrigerator-required stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-751 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Storage condition. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-752 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Temperature log. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-753 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Temperature excursion alert. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-754 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Quarantine after temperature excursion. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-755 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Expiry control. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-756 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Storage inspection record. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-757 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Equipment maintenance log. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-758 | 10. Government of India pharmacy and drug regulatory compliance | 10.4 Schedule N and pharmacy storage | Pharmacist-supervised dispensing records. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-759 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Restricted medicine classification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-760 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Additional authorization/permission details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-761 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Prescription and prescriber details. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-762 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Purchase and receipt records. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-763 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Dispensing records. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-764 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Stock balance. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-765 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Separate controlled-stock register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-766 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Authorized-user restrictions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-767 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Exception reporting. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-768 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Inspection-ready export. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-769 | 10. Government of India pharmacy and drug regulatory compliance | 10.5 NDPS and other restricted medicines | Secure retention. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-770 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Batch recall. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-771 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Manufacturer recall notice. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-772 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Supplier recall notice. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-773 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Affected batch identification. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-774 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Affected branch identification. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-775 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Stop-sale control. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-776 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Quarantine. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-777 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Return/disposal record. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-778 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Customer traceability where available. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-779 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Recall acknowledgement. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-780 | 10. Government of India pharmacy and drug regulatory compliance | 10.6 Drug recall and quality controls | Recall closure report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-781 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Manufacturer/packer/importer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-782 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Product identity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-783 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Net quantity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-784 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Pack size. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-785 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | MRP inclusive of taxes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-786 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Country of origin where required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-787 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Manufacturing/packing/import details where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-788 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Consumer-care information. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-789 | 10. Government of India pharmacy and drug regulatory compliance | 10.7 Legal Metrology | Unit sale price where applicable. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-790 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Purchase register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-791 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Sales register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-792 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Stock register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-793 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Tax invoices. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-794 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Bills of supply. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-795 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Debit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-796 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Credit notes. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-797 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Delivery challans. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-798 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Payment vouchers. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-799 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Receipt vouchers. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-800 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Refund vouchers. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-801 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Input tax credit register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-802 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Output tax register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-803 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Supplier and customer details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-804 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Storage location details. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-805 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Stock losses, destruction and write-offs. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-806 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Advances received and paid. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-807 | 11. Government tax, accounts and record-retention controls | 11.1 GST books and accounts | Tax collected and paid. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-808 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Configurable retention rules. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-809 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Legal hold. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-810 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | No permanent deletion of posted invoices. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-811 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Document retrieval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-812 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Inspection export. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-813 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Data backup. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-814 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Backup restoration. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-815 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Archived financial years. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-816 | 11. Government tax, accounts and record-retention controls | 11.2 Record retention | Retention policy per record category. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-817 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Super Admin. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-818 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Branch Admin. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-819 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Pharmacist. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-820 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Cashier. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-821 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Inventory Manager. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-822 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Purchase Manager. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-823 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Accountant. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-824 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Store Manager. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-825 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Delivery Executive. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-826 | 12. Privacy, cybersecurity and data protection | 12.1 User management | Auditor/read-only user. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-827 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Page-level permissions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-828 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | API-level permissions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-829 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Branch-level permissions. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-830 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | VIEW and OPERATE permissions. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-831 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Price override permission. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-832 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Discount override permission. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-833 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Purchase approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-834 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Return approval. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-835 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Stock adjustment approval. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-836 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Accounting journal approval. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-837 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Financial report access. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-838 | 12. Privacy, cybersecurity and data protection | 12.2 Role-based controls | Audit log access. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-839 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Secure login. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-840 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Password hashing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-841 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Multi-factor authentication option. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-842 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Password reset. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-843 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Session expiry. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-844 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Session revocation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-845 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Login throttling. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-846 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | CSRF protection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-847 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Secure cookies. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-848 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | HTTPS. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-849 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Encryption in transit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-850 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Encryption for sensitive stored information where appropriate. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-851 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Secret management. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-852 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Backup encryption. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-853 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Database least privilege. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-854 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Branch isolation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-855 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Audit logging. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-856 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Failed-login monitoring. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-857 | 12. Privacy, cybersecurity and data protection | 12.3 Security features | Security alerting. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-858 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Privacy notice. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-859 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Purpose-specific data collection. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-860 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Consent records where required. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-861 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Data minimization. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-862 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Customer data correction. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-863 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Access and grievance workflows. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-864 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Data retention. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-865 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Secure deletion when legally permissible. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-866 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Data breach response. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-867 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Access logging. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-868 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Processor/vendor controls. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-869 | 12. Privacy, cybersecurity and data protection | 12.4 Privacy and DPDP | Data export and portability where required by applicable law. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-870 | 13. Reports and analytics | 13.1 Sales reports | Daily sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-871 | 13. Reports and analytics | 13.1 Sales reports | Monthly sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-872 | 13. Reports and analytics | 13.1 Sales reports | Annual sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-873 | 13. Reports and analytics | 13.1 Sales reports | Medicine-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-874 | 13. Reports and analytics | 13.1 Sales reports | Category-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-875 | 13. Reports and analytics | 13.1 Sales reports | Manufacturer-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-876 | 13. Reports and analytics | 13.1 Sales reports | Batch-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-877 | 13. Reports and analytics | 13.1 Sales reports | Branch-wise sales. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-878 | 13. Reports and analytics | 13.1 Sales reports | Cashier-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-879 | 13. Reports and analytics | 13.1 Sales reports | Pharmacist-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-880 | 13. Reports and analytics | 13.1 Sales reports | Customer-wise sales. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-881 | 13. Reports and analytics | 13.1 Sales reports | Discount report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-882 | 13. Reports and analytics | 13.1 Sales reports | Cancelled bill report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-883 | 13. Reports and analytics | 13.1 Sales reports | Sales return report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-884 | 13. Reports and analytics | 13.1 Sales reports | Refund report. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-885 | 13. Reports and analytics | 13.1 Sales reports | Payment-mode report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-886 | 13. Reports and analytics | 13.1 Sales reports | Credit sales report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-887 | 13. Reports and analytics | 13.2 Purchase reports | Purchase register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-888 | 13. Reports and analytics | 13.2 Purchase reports | Supplier-wise purchase. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-889 | 13. Reports and analytics | 13.2 Purchase reports | Medicine-wise purchase. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-890 | 13. Reports and analytics | 13.2 Purchase reports | Batch-wise purchase. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-891 | 13. Reports and analytics | 13.2 Purchase reports | Purchase rate comparison. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-892 | 13. Reports and analytics | 13.2 Purchase reports | Free goods report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-893 | 13. Reports and analytics | 13.2 Purchase reports | Scheme report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-894 | 13. Reports and analytics | 13.2 Purchase reports | Purchase return report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-895 | 13. Reports and analytics | 13.2 Purchase reports | GRN report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-896 | 13. Reports and analytics | 13.2 Purchase reports | Pending purchase order report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-897 | 13. Reports and analytics | 13.2 Purchase reports | Supplier payment report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-898 | 13. Reports and analytics | 13.2 Purchase reports | Purchase variance report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-899 | 13. Reports and analytics | 13.3 Inventory reports | Current stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-900 | 13. Reports and analytics | 13.3 Inventory reports | Batch stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-901 | 13. Reports and analytics | 13.3 Inventory reports | Stock ledger. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-902 | 13. Reports and analytics | 13.3 Inventory reports | Expiry report. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-903 | 13. Reports and analytics | 13.3 Inventory reports | Expired stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-904 | 13. Reports and analytics | 13.3 Inventory reports | Near-expiry stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-905 | 13. Reports and analytics | 13.3 Inventory reports | Blocked stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-906 | 13. Reports and analytics | 13.3 Inventory reports | Quarantined stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-907 | 13. Reports and analytics | 13.3 Inventory reports | Recall stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-908 | 13. Reports and analytics | 13.3 Inventory reports | Reorder report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-909 | 13. Reports and analytics | 13.3 Inventory reports | Stock valuation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-910 | 13. Reports and analytics | 13.3 Inventory reports | Inventory ageing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-911 | 13. Reports and analytics | 13.3 Inventory reports | Non-moving stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-912 | 13. Reports and analytics | 13.3 Inventory reports | Fast-moving stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-913 | 13. Reports and analytics | 13.3 Inventory reports | Slow-moving stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-914 | 13. Reports and analytics | 13.3 Inventory reports | Dead stock. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-915 | 13. Reports and analytics | 13.3 Inventory reports | Stock adjustment. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-916 | 13. Reports and analytics | 13.3 Inventory reports | Stock reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-917 | 13. Reports and analytics | 13.3 Inventory reports | Stock write-off. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-918 | 13. Reports and analytics | 13.3 Inventory reports | Stock transfer. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-919 | 13. Reports and analytics | 13.4 Accounting reports | Trial balance. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-920 | 13. Reports and analytics | 13.4 Accounting reports | General ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-921 | 13. Reports and analytics | 13.4 Accounting reports | Cash book. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-922 | 13. Reports and analytics | 13.4 Accounting reports | Bank book. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-923 | 13. Reports and analytics | 13.4 Accounting reports | Journal register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-924 | 13. Reports and analytics | 13.4 Accounting reports | Customer ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-925 | 13. Reports and analytics | 13.4 Accounting reports | Supplier ledger. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-926 | 13. Reports and analytics | 13.4 Accounting reports | Receivable ageing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-927 | 13. Reports and analytics | 13.4 Accounting reports | Payable ageing. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-928 | 13. Reports and analytics | 13.4 Accounting reports | Expense report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-929 | 13. Reports and analytics | 13.4 Accounting reports | Income report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-930 | 13. Reports and analytics | 13.4 Accounting reports | Profit & Loss. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-931 | 13. Reports and analytics | 13.4 Accounting reports | Balance sheet. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-932 | 13. Reports and analytics | 13.4 Accounting reports | Cash flow. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-933 | 13. Reports and analytics | 13.4 Accounting reports | Gross profit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-934 | 13. Reports and analytics | 13.4 Accounting reports | Net profit. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-935 | 13. Reports and analytics | 13.4 Accounting reports | Product-wise margin. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-936 | 13. Reports and analytics | 13.4 Accounting reports | Branch-wise profitability. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-937 | 13. Reports and analytics | 13.4 Accounting reports | Payment reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-938 | 13. Reports and analytics | 13.4 Accounting reports | Bank reconciliation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-939 | 13. Reports and analytics | 13.5 GST reports | GST sales register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-940 | 13. Reports and analytics | 13.5 GST reports | GST purchase register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-941 | 13. Reports and analytics | 13.5 GST reports | GSTR-1 working. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-942 | 13. Reports and analytics | 13.5 GST reports | GSTR-3B working. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-943 | 13. Reports and analytics | 13.5 GST reports | GSTR-2B reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-944 | 13. Reports and analytics | 13.5 GST reports | ITC register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-945 | 13. Reports and analytics | 13.5 GST reports | ITC reversal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-946 | 13. Reports and analytics | 13.5 GST reports | HSN summary. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-947 | 13. Reports and analytics | 13.5 GST reports | Tax rate summary. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-948 | 13. Reports and analytics | 13.5 GST reports | Credit/debit note register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-949 | 13. Reports and analytics | 13.5 GST reports | GST payable. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-950 | 13. Reports and analytics | 13.5 GST reports | GST paid. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-951 | 13. Reports and analytics | 13.5 GST reports | GST reconciliation. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-952 | 13. Reports and analytics | 13.6 Audit and compliance reports | User activity. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-953 | 13. Reports and analytics | 13.6 Audit and compliance reports | Login history. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-954 | 13. Reports and analytics | 13.6 Audit and compliance reports | Invoice cancellations. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-955 | 13. Reports and analytics | 13.6 Audit and compliance reports | Price overrides. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-956 | 13. Reports and analytics | 13.6 Audit and compliance reports | Discount overrides. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-957 | 13. Reports and analytics | 13.6 Audit and compliance reports | Stock adjustments. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-958 | 13. Reports and analytics | 13.6 Audit and compliance reports | Expired medicine disposal. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. || F-959 | 13. Reports and analytics | 13.6 Audit and compliance reports | Restricted medicine register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-960 | 13. Reports and analytics | 13.6 Audit and compliance reports | Schedule H1 register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-961 | 13. Reports and analytics | 13.6 Audit and compliance reports | Schedule X prescription register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-962 | 13. Reports and analytics | 13.6 Audit and compliance reports | Supplier licence register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-963 | 13. Reports and analytics | 13.6 Audit and compliance reports | Drug licence register. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-964 | 13. Reports and analytics | 13.6 Audit and compliance reports | Pharmacist register. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-965 | 13. Reports and analytics | 13.6 Audit and compliance reports | Inspection export. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-966 | 13. Reports and analytics | 13.6 Audit and compliance reports | Record retention report. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-967 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Multiple branches. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-968 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Multiple GST registrations. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-969 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-specific invoices. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-970 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-specific inventory. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-971 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-wise suppliers. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-972 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-wise customers. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-973 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-specific pricing. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-974 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-to-branch stock transfers. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-975 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Inter-branch accounting. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-976 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-wise tax reports. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-977 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-wise Profit & Loss. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-978 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Central purchase. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-979 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Central inventory. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-980 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-level approval. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-981 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Central management dashboard. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-982 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-specific users. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-983 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Branch-specific audit trail. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-984 | 14. Multi-branch, warehouse and franchise management | 14. Multi-branch, warehouse and franchise management | Central backup and reporting. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-985 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | Barcode scanner. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-986 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | Thermal printer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-987 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | A4 printer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-988 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | Cash drawer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-989 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | Weighing scale where relevant. | Conditional / applicability-dependent | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-990 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | UPS/power recovery. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-991 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | Label printer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-992 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | Customer display. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-993 | 15. Operational, hardware and deployment features | 15.1 Hardware integrations | QR-code payment display. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-994 | 15. Operational, hardware and deployment features | 15.2 Communication | Email invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-995 | 15. Operational, hardware and deployment features | 15.2 Communication | WhatsApp invoice. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-996 | 15. Operational, hardware and deployment features | 15.2 Communication | SMS alerts. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-997 | 15. Operational, hardware and deployment features | 15.2 Communication | Customer payment reminders. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-998 | 15. Operational, hardware and deployment features | 15.2 Communication | Expiry alerts. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-999 | 15. Operational, hardware and deployment features | 15.2 Communication | Supplier payment reminders. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1000 | 15. Operational, hardware and deployment features | 15.2 Communication | Internal approval notifications. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1001 | 15. Operational, hardware and deployment features | 15.2 Communication | Password recovery. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1002 | 15. Operational, hardware and deployment features | 15.2 Communication | Backup alerts. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1003 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Windows installer. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1004 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Main server installation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1005 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Workstation installation. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1006 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Local PostgreSQL. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1007 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Protected file storage. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1008 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Offline/local mode. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1009 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Optional remote access. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1010 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | HTTPS. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1011 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Automatic service start. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1012 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Backup scheduling. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1013 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Restore procedure. | Product capability | Requires source/runtime evidence mapping | Critical | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1014 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Application logs. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1015 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Health monitoring. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1016 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Version upgrades. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1017 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Database migration controls. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1018 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Recovery after power failure. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1019 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Recovery after internet interruption. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1020 | 15. Operational, hardware and deployment features | 15.3 Deployment and reliability | Multiple workstation support. | Product capability | Requires source/runtime evidence mapping | High | Pending decision | Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test. |
| F-1021 | 16. Master compliance matrix for an Indian pharmacy | Drugs and Cosmetics Act, 1940 | Maintain drug licence and sale-control records | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1022 | 16. Master compliance matrix for an Indian pharmacy | Drugs Rules, 1945 | Maintain prescription, purchase, sale, storage and inspection records | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1023 | 16. Master compliance matrix for an Indian pharmacy | Schedule H/H1/X | Support restricted-medicine and prescription controls | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1024 | 16. Master compliance matrix for an Indian pharmacy | Schedule N | Maintain pharmacy storage and equipment compliance evidence | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1025 | 16. Master compliance matrix for an Indian pharmacy | NDPS Act and Rules | Support special controlled-substance permissions and records where applicable | Conditional / applicability-dependent | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1026 | 16. Master compliance matrix for an Indian pharmacy | CGST Act and Rules | Maintain tax invoices, stock, accounts, returns and records | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1027 | 16. Master compliance matrix for an Indian pharmacy | IGST Act | Support interstate tax and place-of-supply treatment | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1028 | 16. Master compliance matrix for an Indian pharmacy | GST invoice rules | Enforce invoice numbering and mandatory invoice fields | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1029 | 16. Master compliance matrix for an Indian pharmacy | GST credit/debit note rules | Link adjustment documents to original transactions | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1030 | 16. Master compliance matrix for an Indian pharmacy | E-invoice/e-way bill rules | Generate and track only when applicable | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1031 | 16. Master compliance matrix for an Indian pharmacy | Legal Metrology Act, 2009 | Preserve packaged commodity information and MRP controls | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1032 | 16. Master compliance matrix for an Indian pharmacy | Legal Metrology (Packaged Commodities) Rules, 2011 | Capture applicable package declarations | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1033 | 16. Master compliance matrix for an Indian pharmacy | Digital Personal Data Protection Act, 2023 | Support personal data protection and user-rights workflows as provisions commence | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1034 | 16. Master compliance matrix for an Indian pharmacy | DPDP Rules, 2025 | Support applicable notice, consent, security and operational controls | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1035 | 16. Master compliance matrix for an Indian pharmacy | Income-tax Act and applicable rules | Support accounting records, supporting documents and tax reporting | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1036 | 16. Master compliance matrix for an Indian pharmacy | Companies Act, if incorporated as a company | Support corporate books, financial statements and retention where applicable | Conditional / applicability-dependent | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1037 | 16. Master compliance matrix for an Indian pharmacy | State Pharmacy Council and State Drug Licensing Authority | Track pharmacist and premises/licence requirements applicable to the state | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1038 | 16. Master compliance matrix for an Indian pharmacy | State Shops and Establishments rules | Support employee and establishment records where applicable | Conditional / applicability-dependent | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1039 | 16. Master compliance matrix for an Indian pharmacy | Applicable biomedical waste rules | Support waste documentation where pharmacy activities fall within scope | Conditional / applicability-dependent | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1040 | 17. Final acceptance checklist | Master data and medicine catalogue | Medicine, generic, brand, manufacturer and category master | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1041 | 17. Final acceptance checklist | Master data and medicine catalogue | Barcode, SKU, HSN and GST mapping | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1042 | 17. Final acceptance checklist | Master data and medicine catalogue | Pack, strip and loose-unit conversion | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1043 | 17. Final acceptance checklist | Master data and medicine catalogue | MRP, PTR, PTS and price history | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1044 | 17. Final acceptance checklist | Master data and medicine catalogue | Drug schedule and prescription flags | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1045 | 17. Final acceptance checklist | Billing and POS | Fast barcode and medicine search | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1046 | 17. Final acceptance checklist | Billing and POS | FEFO batch selection | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1047 | 17. Final acceptance checklist | Billing and POS | Tax invoice and bill of supply | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1048 | 17. Final acceptance checklist | Billing and POS | Split payments and customer credit | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1049 | 17. Final acceptance checklist | Billing and POS | Bill hold, cancel, reprint and recovery | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1050 | 17. Final acceptance checklist | Billing and POS | Customer return, refund and credit note | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1051 | 17. Final acceptance checklist | Purchasing and suppliers | Supplier master and licence tracking | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1052 | 17. Final acceptance checklist | Purchasing and suppliers | Purchase requisition and purchase order | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1053 | 17. Final acceptance checklist | Purchasing and suppliers | GRN and partial receipt | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1054 | 17. Final acceptance checklist | Purchasing and suppliers | Bulk purchase, free goods and schemes | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1055 | 17. Final acceptance checklist | Purchasing and suppliers | Invoice OCR and review | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1056 | 17. Final acceptance checklist | Purchasing and suppliers | Supplier payments and allocations | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1057 | 17. Final acceptance checklist | Purchasing and suppliers | Supplier returns and credit-note settlement | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1058 | 17. Final acceptance checklist | Inventory and batch controls | Batch traceability from receipt to sale | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1059 | 17. Final acceptance checklist | Inventory and batch controls | Expiry, recall and quarantine controls | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1060 | 17. Final acceptance checklist | Inventory and batch controls | Stock transfers and adjustments | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1061 | 17. Final acceptance checklist | Inventory and batch controls | Physical stock count and approval | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1062 | 17. Final acceptance checklist | Inventory and batch controls | Stock valuation and COGS | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1063 | 17. Final acceptance checklist | Inventory and batch controls | Reorder and non-moving stock | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1064 | 17. Final acceptance checklist | Accounting and reconciliation | Automatic double-entry posting | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1065 | 17. Final acceptance checklist | Accounting and reconciliation | General ledger and trial balance | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1066 | 17. Final acceptance checklist | Accounting and reconciliation | Customer and supplier subledgers | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1067 | 17. Final acceptance checklist | Accounting and reconciliation | Expense management | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1068 | 17. Final acceptance checklist | Accounting and reconciliation | Cash and bank books | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1069 | 17. Final acceptance checklist | Accounting and reconciliation | Bank, UPI and card reconciliation | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1070 | 17. Final acceptance checklist | Accounting and reconciliation | Profit & Loss, balance sheet and cash flow | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1071 | 17. Final acceptance checklist | GST and statutory records | GST invoice and credit/debit note compliance | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1072 | 17. Final acceptance checklist | GST and statutory records | GSTR-1 working and reconciliation | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1073 | 17. Final acceptance checklist | GST and statutory records | GSTR-3B working | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1074 | 17. Final acceptance checklist | GST and statutory records | GSTR-2B and ITC reconciliation | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1075 | 17. Final acceptance checklist | GST and statutory records | HSN and GST registers | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1076 | 17. Final acceptance checklist | GST and statutory records | E-invoice/e-way bill where applicable | Conditional / applicability-dependent | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1077 | 17. Final acceptance checklist | GST and statutory records | Drug purchase and prescription registers | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1078 | 17. Final acceptance checklist | GST and statutory records | Required record retention and inspection export | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1079 | 17. Final acceptance checklist | Security and operations | Role and branch-level authorization | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1080 | 17. Final acceptance checklist | Security and operations | Audit trail and approval workflows | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1081 | 17. Final acceptance checklist | Security and operations | DPDP privacy and security controls | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1082 | 17. Final acceptance checklist | Security and operations | Backups and tested restore | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1083 | 17. Final acceptance checklist | Security and operations | Windows installation and workstation support | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1084 | 17. Final acceptance checklist | Security and operations | HTTPS and real email testing | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |
| F-1085 | 17. Final acceptance checklist | Security and operations | Production browser and database verification | Product / acceptance requirement | Target requirement; implementation and evidence must be verified | Critical | Pending decision | Map to API, database, permission, audit event and end-to-end evidence. |

## Target Architecture

| Layer / component | Responsibility | Data flow / interface | Mandatory control measures | Storage / implementation |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Client / workstation UI | Independent page-owned JS/CSS, rendering, state, validation and events; no page invokes another page's internals. | HTTPS to same-origin /api/v1; session cookie; CSRF token for mutations. | Never trust client role, branch, price, tax or stock. Server revalidates all commands. | Frontend pages; shared visual tokens only; API client may be shared if it has no page business logic. |  |  |  |
| Identity & access layer | Login, session, password reset, MFA option, role/page/action permissions, active business/branch context. | Authenticated principal + server-resolved businessId/branchId; permission decision. | Deny by default; server-side authorization on every request; no client-supplied tenant authority. | Auth/session tables; user_roles; user_branch_access; role_permissions. |  |  |  |
| API / application layer | REST controllers validate DTOs, idempotency keys, request size, pagination and permission. | Commands/queries; stable JSON envelopes; correlation ID. | Bean validation; allowlists; consistent errors; rate limits; CSRF; safe logs. | Spring Boot modular monolith; controllers delegate to application services. |  |  |  |
| Domain modules | Medicine, procurement, sales/POS, returns, inventory, accounting, GST, pharmacy compliance, reports, admin. | Typed domain commands/events; no direct frontend-to-database access. | Domain invariants centralized in services; transaction boundaries explicit. | Packages/modules with own services, repositories, DTOs and tests. |  |  |  |
| Transactional PostgreSQL | System of record for masters, transactions, batch stock, journals, tax snapshots and audit. | ACID transactions; FK/check/unique constraints; business/branch scope. | Least-privilege DB user; no direct user DB access; immutable posted records; safe migrations. | Existing pharmacy tables retained/refined; normalized domain tables and indexes. |  |  |  |
| Inventory ledger | Append-only movement records; current batch balance is derived/materialized with reconciliation. | Stock receipt/issue/transfer/return/adjustment movement with source references. | FEFO; row locks or optimistic version; no negative available stock; quarantine/recall exclusion. | pharmacy_stock_batches; pharmacy_stock_ledger; blocks; count tables. |  |  |  |
| Accounting subledger + GL | Business event maps to balanced journal lines; source documents and journals reconcile. | Outbox event from committed transaction; posting worker or same-transaction posting service. | Idempotent posting key; debit=credit constraint; reversal not edit; close-period lock. | pharmacy_accounts; pharmacy_journal_entries; pharmacy_journal_lines; subledger tables. |  |  |  |
| GST/tax engine | Effective-dated tax determination; invoice snapshots; return and reconciliation datasets. | Tax quote/preview and final tax snapshot; GST reports consume posted snapshots. | No hard-coded rate list; effective date, HSN, place of supply, exemptions and rounding tests. | GST registrations/mappings; line-level tax snapshots; tax rule version tables. |  |  |  |
| Drug compliance service | Prescription and schedule validation, pharmacist authorization, H1/X registers and licence checks. | Dispense authorization result and append-only statutory register entry. | Block sale where required data/authority absent; immutable logs; state-specific configuration. | Medicine schedule fields; prescription/dispensing records and dedicated register tables. |  |  |  |
| Document service | Invoice PDFs, prescription images, purchase source docs, licence evidence and exports. | Opaque document ID; metadata API; protected file stream/download. | Outside web root; random storage key; content sniffing, AV scan where available, size limit, encryption and access check. | Protected local storage; metadata table; backup policy. |  |  |  |
| Integration adapters | GST portal/e-invoice/e-way bill, email/SMS/WhatsApp, payment gateway, bank statements and OCR. | Outbox/inbox, retries, webhook signature, provider correlation IDs. | Secrets vault/config; idempotent retry; dead-letter queue; no secrets in logs. | Adapter packages; integration_attempts; outbox_events. |  |  |  |
| Reporting / analytics | Read-only query models for operational, statutory and financial reports. | Bounded filters, pagination, asynchronous export job for large files. | Reports reconcile to posted source; branch scope; export permission; timestamped snapshots. | SQL views/materialized views or optimized query services; no write side effects. |  |  |  |
| Operations & deployment | Main server, workstation client, local PostgreSQL, offline mode, optional remote tunnel. | Health/readiness endpoints; config profiles; backup/restore commands. | No auto-reset; backup gate before migration; restore drills; HTTPS and tunnel verification. | Windows installer/scripts; application config; database migration runner. |  |  |  |
| Observability & audit | Structured application logs, business audit events, health metrics, compliance evidence. | Correlation ID, actor, branch, source document and timestamp. | PII masking; tamper-resistant audit; log retention and alerting. | pharmacy_audit_log, security events, operational logs. |  |  |  |

## Data Flows

| Workflow | Flow sequence | Service behavior / transaction boundary | Controls / invariants | Expected posted outcome |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Purchase-to-pay | Supplier → PO → Invoice/OCR review → GRN → batch stock + purchase tax snapshot → payable → supplier payment → bank reconciliation | Purchase service validates supplier/licence, duplicate invoice, quantities, batch/expiry, HSN/tax and approval. Single DB transaction posts purchase, stock ledger and payable; emits accounting/integration outbox event. | Idempotency key; unique supplier+invoice+FY check; row lock; quantity and price tolerances; maker-checker; immutable posted invoice; no direct stock update outside ledger. | Purchase posted; stock increases; payable increases; ITC candidate recorded; journal balanced; supplier statement updated. |  |  |  |
| Sale-to-cash | POS → prescription/schedule check → tax/price quote → FEFO allocation → invoice → payment → stock ledger → journal | Sales service resolves active branch and GST registration, locks eligible batches in expiry order, calculates tax server-side, writes sale lines/payment/stock movement and outbox event atomically. | MRP cap; schedule restriction; pharmacist authorization; no expired/recalled/quarantined stock; no negative stock; idempotency; invoice sequence; payment total ≤ invoice total. | Invoice posted; stock decreases; revenue/output tax/COGS journals; payment or receivable recorded. |  |  |  |
| Customer return/refund | Original invoice → eligibility → inspect/quarantine → credit note → refund/credit balance → accounting | Return service locks original sale lines, checks unreturned quantity, calculates proportional tax reversal, posts return lines and quarantine movement; refund is separately settled and linked. | No over-return; batch identity; maker-checker refund threshold; duplicate refund key; returned stock unavailable until disposition; reverse journal only. | Credit note posted; tax liability adjusted; refund payable/settlement tracked; stock disposition controlled. |  |  |  |
| Supplier return | Original purchase/GRN → select batch → supplier return → credit note → payable adjustment/refund/replacement | Return service checks received less prior returns, locks batch, records stock issue and supplier credit; accounting and GST event emitted. | Cannot return more than available eligible received qty; block if stock unavailable unless approved exception; original invoice link; supplier credit reconciliation. | Stock decreases; supplier payable/credit and ITC adjustment updated. |  |  |  |
| Stock transfer/count | Transfer/count request → approve → dispatch/count snapshot → receive/variance → ledger movements | Inventory service writes paired branch movements for transfer or approved variance movements for count; no direct quantity overwrite. | Source/destination business scope; in-transit state; dual approval for high variance; row version/locks; immutable ledger. | Branch stock movement and valuation maintained; variance report reconciles. |  |  |  |
| Period close and GST | Posted transactions → tax ledger → reconciliation → exceptions → reviewer approval → return working/export → filing reference | GST reporting reads immutable tax snapshots and reconciles books to purchase/2B data. Period close freezes source set and stores report snapshot/hash. | No report-generated estimates; missing/mismatch exception register; reviewer sign-off; reopen reason; filing snapshot/version retained. | Reproducible GST working, audit evidence and filing status. |  |  |  |
| Backup/restore | Database + protected documents + config/secrets references → encrypted backup → verification → restore drill | Backup coordinator snapshots DB consistently and pairs document manifest; restore into isolated target before switching service. | Encryption; role separation; integrity checksum; retention; no backup overwrite without verification; recovery point/time objectives defined. | Verified backup set, restore report and operational audit event. |  |  |  |

## API Catalogue

| API ID | Domain | Method | Target endpoint | Purpose | Request contract (summary) | Response contract (summary) | Authorization / scope | Status | Contract notes / validation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A001 | Identity | POST | /api/v1/auth/login | Create authenticated session | {username,password} | {user,roles,branches,activeBranch,csrfToken} | Authenticated + business/branch permission | Proposed target API |  |
| A002 | Identity | POST | /api/v1/auth/logout | Invalidate current session | {} | {success:true} | Authenticated + business/branch permission | Proposed target API |  |
| A003 | Identity | POST | /api/v1/auth/password/forgot | Request one-time reset | {usernameOrEmail} | {accepted:true} | Public, rate-limited | Proposed target API |  |
| A004 | Identity | POST | /api/v1/auth/password/reset | Reset password with token | {token,newPassword} | {success:true} | Authenticated + business/branch permission | Proposed target API |  |
| A005 | Identity | GET | /api/v1/me | Current principal and scope | — | {user,permissions,business,activeBranch} | Authenticated + business/branch permission | Proposed target API |  |
| A006 | Admin | GET | /api/v1/admin/business | Get business profile | — | BusinessProfile | Authenticated + business/branch permission | Proposed target API |  |
| A007 | Admin | PUT | /api/v1/admin/business | Update business profile | BusinessProfileUpdate | BusinessProfile | ADMIN | Proposed target API |  |
| A008 | Admin | GET | /api/v1/admin/branches | List permitted branches | ?status=&page=&size= | Page<Branch> | Authenticated + business/branch permission | Proposed target API |  |
| A009 | Admin | POST | /api/v1/admin/branches | Create branch | BranchCreate | Branch | Authenticated + business/branch permission | Proposed target API |  |
| A010 | Admin | PUT | /api/v1/admin/branches/{id} | Update branch | BranchUpdate | Branch | Authenticated + business/branch permission | Proposed target API |  |
| A011 | Admin | GET | /api/v1/admin/gst-registrations | List GST registrations | ?businessId= | GSTRegistration[] | Authenticated + business/branch permission | Proposed target API |  |
| A012 | Admin | POST | /api/v1/admin/gst-registrations | Add GST registration | GSTRegistrationCreate | GSTRegistration | Authenticated + business/branch permission | Proposed target API |  |
| A013 | Admin | POST | /api/v1/admin/users | Create user and branch assignments | UserCreate | User | Authenticated + business/branch permission | Proposed target API |  |
| A014 | Admin | PUT | /api/v1/admin/users/{id}/roles | Change roles | {roleCodes[],branchIds[],defaultBranchId} | UserAccess | Authenticated + business/branch permission | Proposed target API |  |
| A015 | Medicine | GET | /api/v1/medicines | Search medicine master | ?q=&active=&page=&size= | Page<Medicine> | Authenticated + business/branch permission | Proposed target API |  |
| A016 | Medicine | POST | /api/v1/medicines | Create medicine | MedicineCreate | Medicine | Authenticated + business/branch permission | Proposed target API |  |
| A017 | Medicine | GET | /api/v1/medicines/{id} | Get medicine details | — | MedicineDetail | Authenticated + business/branch permission | Proposed target API |  |
| A018 | Medicine | PUT | /api/v1/medicines/{id} | Update draft/master attributes | MedicineUpdate | Medicine | Authenticated + business/branch permission | Proposed target API |  |
| A019 | Medicine | POST | /api/v1/medicines/{id}/activate | Activate after validation | {reason} | {status} | Authenticated + business/branch permission | Proposed target API |  |
| A020 | Medicine | GET | /api/v1/medicines/{id}/price-history | Price history | ?from=&to= | PriceHistory[] | Authenticated + business/branch permission | Proposed target API |  |
| A021 | Medicine | POST | /api/v1/medicines/import | Bulk import preview | multipart CSV/XLSX | {jobId,rows,errors,warnings} | Authenticated + business/branch permission | Proposed target API |  |
| A022 | Supplier | GET | /api/v1/suppliers | Search suppliers | ?q=&status=&page=&size= | Page<Supplier> | Authenticated + business/branch permission | Proposed target API |  |
| A023 | Supplier | POST | /api/v1/suppliers | Create supplier | SupplierCreate | Supplier | Authenticated + business/branch permission | Proposed target API |  |
| A024 | Supplier | GET | /api/v1/suppliers/{id}/ledger | Supplier ledger | ?from=&to= | LedgerPage | Authenticated + business/branch permission | Proposed target API |  |
| A025 | Procurement | POST | /api/v1/purchase-orders | Create PO | PurchaseOrderCreate | PurchaseOrder | Authenticated + business/branch permission | Proposed target API |  |
| A026 | Procurement | POST | /api/v1/purchase-orders/{id}/submit | Submit for approval | {comment} | {status,approvalId} | Authenticated + business/branch permission | Proposed target API |  |
| A027 | Procurement | POST | /api/v1/purchase-orders/{id}/approve | Approve PO | {decision,reason} | {status} | Authenticated + business/branch permission | Proposed target API |  |
| A028 | Procurement | POST | /api/v1/purchases/ocr-uploads | Upload supplier invoice for OCR | multipart file | {documentId,extractedFields,confidence,reviewStatus} | Authenticated + business/branch permission | Proposed target API |  |
| A029 | Procurement | POST | /api/v1/purchases/ocr-uploads/{id}/confirm | Confirm reviewed OCR fields | PurchaseInvoiceDraft | PurchaseInvoiceDraft | Authenticated + business/branch permission | Proposed target API |  |
| A030 | Procurement | POST | /api/v1/purchase-invoices | Create invoice draft | PurchaseInvoiceCreate | PurchaseInvoice | Authenticated + business/branch permission | Proposed target API |  |
| A031 | Procurement | POST | /api/v1/purchase-invoices/{id}/post | Post invoice/GRN | {expectedVersion,approvalId?} | {purchaseId,grnId,stockMovements,journalStatus} | Authenticated + business/branch permission | Proposed target API |  |
| A032 | Procurement | GET | /api/v1/purchase-invoices | List purchases | ?supplierId=&from=&to=&status=&page=&size= | Page<PurchaseInvoice> | Authenticated + business/branch permission | Proposed target API |  |
| A033 | Procurement | POST | /api/v1/purchase-invoices/{id}/payments | Allocate supplier payment | {paymentId,amount} | SupplierPaymentAllocation | Authenticated + business/branch permission | Proposed target API |  |
| A034 | Procurement | POST | /api/v1/supplier-payments | Record supplier payment | SupplierPaymentCreate | SupplierPayment | Authenticated + business/branch permission | Existing source route observed (verify contract) | Current source uses POST /api/v1/pharmacy/suppliers/{supplierId}/payments. |
| A035 | Procurement | POST | /api/v1/purchase-returns | Create supplier return draft | PurchaseReturnCreate | PurchaseReturn | Authenticated + business/branch permission | Proposed target API |  |
| A036 | Procurement | POST | /api/v1/purchase-returns/{id}/post | Post supplier return/credit | {expectedVersion,creditNoteNo,creditNoteDate} | {returnId,stockMovements,accountingStatus} | Authenticated + business/branch permission | Proposed target API |  |
| A037 | POS | POST | /api/v1/pos/quotes | Validate cart, price, tax and stock without posting | {branchId,customerId?,lines[],prescriptionId?} | {quoteId,lines[],taxSummary,total,stockReservations?,warnings[]} | Authenticated + business/branch permission | Proposed target API |  |
| A038 | POS | POST | /api/v1/sales | Post retail invoice | {quoteId,payments[],customer?,invoiceType,notes?} | {saleId,invoiceNo,status,totals,payments,accountingStatus} | Authenticated + business/branch permission | Existing source route observed (verify contract) | Current source uses POST /api/v1/pharmacy/sales; target path shown here is normalized design. Keep existing route or version migration decision explicit. |
| A039 | POS | GET | /api/v1/sales | Search sales | ?from=&to=&customerId=&status=&page=&size= | Page<SaleSummary> | Authenticated + business/branch permission | Proposed target API |  |
| A040 | POS | GET | /api/v1/sales/{id} | Get invoice details | — | SaleDetail | Authenticated + business/branch permission | Proposed target API |  |
| A041 | POS | POST | /api/v1/sales/{id}/cancel | Cancel with reversal | {reason,approvalId} | {saleId,reversalId,status} | Authenticated + business/branch permission | Proposed target API |  |
| A042 | POS | POST | /api/v1/sales/{id}/reprint | Record reprint event | {format} | {documentId} | Authenticated + business/branch permission | Proposed target API |  |
| A043 | Returns | POST | /api/v1/sales/{id}/returns | Create customer return | {reason,lines:[{saleLineId,quantity,condition}]} | {returnId,creditNoteNo,taxReversal,total,status} | Authenticated + business/branch permission | Existing source route observed (verify contract) | Current source uses POST /api/v1/pharmacy/sales/{saleId}/returns. |
| A044 | Returns | POST | /api/v1/sales-returns/{id}/inspect | Inspect returned stock | {lineId,disposition,notes} | {lineId,stockDisposition} | Authenticated + business/branch permission | Proposed target API |  |
| A045 | Returns | POST | /api/v1/sales-returns/{id}/refunds | Settle refund | {mode,amount,reference,approvalId?} | {refundId,status} | Authenticated + business/branch permission | Proposed target API |  |
| A046 | Inventory | GET | /api/v1/inventory/batches | Search batch stock | ?medicineId=&expiryBefore=&status=&page=&size= | Page<BatchStock> | Authenticated + business/branch permission | Proposed target API |  |
| A047 | Inventory | GET | /api/v1/inventory/ledger | Stock movement ledger | ?medicineId=&batchId=&from=&to= | Page<StockMovement> | Authenticated + business/branch permission | Proposed target API |  |
| A048 | Inventory | POST | /api/v1/stock-counts | Create stock count | {branchId,scope,notes} | StockCount | Authenticated + business/branch permission | Proposed target API |  |
| A049 | Inventory | POST | /api/v1/stock-counts/{id}/submit | Submit count | {lines:[{batchId,countedQty}]} | {status,varianceSummary} | Authenticated + business/branch permission | Proposed target API |  |
| A050 | Inventory | POST | /api/v1/stock-counts/{id}/approve | Approve and post adjustment | {approvalId,reason} | {status,movements[]} | Authenticated + business/branch permission | Proposed target API |  |
| A051 | Inventory | POST | /api/v1/stock-transfers | Create transfer | {fromBranch,toBranch,lines[]} | StockTransfer | Authenticated + business/branch permission | Proposed target API |  |
| A052 | Inventory | POST | /api/v1/stock-transfers/{id}/dispatch | Dispatch transfer | {lines[],dispatchRef} | {status,inTransit[]} | Authenticated + business/branch permission | Proposed target API |  |
| A053 | Inventory | POST | /api/v1/stock-transfers/{id}/receive | Receive transfer | {lines:[{lineId,receivedQty}]} | {status,variance[]} | Authenticated + business/branch permission | Proposed target API |  |
| A054 | Inventory | POST | /api/v1/stock-adjustments | Create adjustment request | {batchId,quantityDelta,reason,evidenceIds[]} | StockAdjustment | Authenticated + business/branch permission | Proposed target API |  |
| A055 | Inventory | POST | /api/v1/stock-adjustments/{id}/approve | Approve adjustment and post | {approvalId} | {movementId,journalId} | Authenticated + business/branch permission | Proposed target API |  |
| A056 | Inventory | GET | /api/v1/inventory/valuation | Stock valuation | ?asOf=&method=&branchId= | ValuationReport | Authenticated + business/branch permission | Proposed target API |  |
| A057 | Accounting | GET | /api/v1/accounting/accounts | Chart of accounts | ?active= | Account[] | ACCOUNTING_VIEW | Proposed target API |  |
| A058 | Accounting | POST | /api/v1/accounting/journals | Create manual journal draft | {date,description,lines[],sourceReference?} | JournalDraft | ACCOUNTING_POST | Proposed target API |  |
| A059 | Accounting | POST | /api/v1/accounting/journals/{id}/post | Validate and post journal | {expectedVersion,approvalId?} | {journalId,status,debitTotal,creditTotal} | Authenticated + business/branch permission | Proposed target API |  |
| A060 | Accounting | POST | /api/v1/accounting/journals/{id}/reverse | Reverse posted journal | {reason,approvalId} | {reversalJournalId,status} | Authenticated + business/branch permission | Proposed target API |  |
| A061 | Accounting | GET | /api/v1/accounting/trial-balance | Trial balance | ?asOf=&branchId= | TrialBalance | Authenticated + business/branch permission | Proposed target API |  |
| A062 | Accounting | GET | /api/v1/accounting/general-ledger | General ledger | ?accountId=&from=&to=&branchId= | Page<LedgerLine> | Authenticated + business/branch permission | Proposed target API |  |
| A063 | Accounting | GET | /api/v1/accounting/profit-and-loss | P&L | ?from=&to=&branchId= | FinancialStatement | Authenticated + business/branch permission | Proposed target API |  |
| A064 | Accounting | GET | /api/v1/accounting/balance-sheet | Balance sheet | ?asOf=&branchId= | FinancialStatement | Authenticated + business/branch permission | Proposed target API |  |
| A065 | Accounting | GET | /api/v1/accounting/cash-flow | Cash flow | ?from=&to=&branchId= | CashFlowStatement | Authenticated + business/branch permission | Proposed target API |  |
| A066 | Accounting | POST | /api/v1/accounting/periods/{period}/close | Close accounting period | {approvalId,checklist} | {period,status,exceptions[]} | Authenticated + business/branch permission | Proposed target API |  |
| A067 | GST | POST | /api/v1/gst/tax/quote | Determine tax for cart/document | {documentDate,fromState,toState,lines[],customerType} | {taxLines[],warnings[],ruleVersion} | Authenticated + business/branch permission | Proposed target API |  |
| A068 | GST | GET | /api/v1/gst/registers/sales | GST sales register | ?from=&to=&gstin=&page=&size= | Page<GSTSalesLine> | Authenticated + business/branch permission | Proposed target API |  |
| A069 | GST | GET | /api/v1/gst/registers/purchases | GST purchase register | ?from=&to=&gstin=&page=&size= | Page<GSTPurchaseLine> | Authenticated + business/branch permission | Proposed target API |  |
| A070 | GST | POST | /api/v1/gst/reconciliation/gstr2b/import | Import GSTR-2B file/data | multipart file | {reconciliationId,summary,exceptions[]} | Authenticated + business/branch permission | Proposed target API |  |
| A071 | GST | GET | /api/v1/gst/reconciliation/gstr2b/{id} | View match results | — | ReconciliationDetail | Authenticated + business/branch permission | Proposed target API |  |
| A072 | GST | POST | /api/v1/gst/returns/gstr1/prepare | Prepare GSTR-1 dataset | {period,gstin,branchIds[]} | {snapshotId,summary,validationErrors[]} | Authenticated + business/branch permission | Proposed target API |  |
| A073 | GST | POST | /api/v1/gst/returns/gstr3b/prepare | Prepare GSTR-3B working | {period,gstin} | {snapshotId,summary,validationErrors[]} | Authenticated + business/branch permission | Proposed target API |  |
| A074 | GST | POST | /api/v1/gst/returns/{id}/approve | Approve filing snapshot | {reviewerComment,approvalId} | {status,approvedAt} | Authenticated + business/branch permission | Proposed target API |  |
| A075 | GST | POST | /api/v1/gst/einvoice/{saleId}/generate | Generate IRN if applicable | {gstin} | {irn,ackNo,ackDate,qrPayload,status} | Authenticated + business/branch permission | Proposed target API |  |
| A076 | GST | POST | /api/v1/gst/eway-bills | Create e-way bill if applicable | {documentId,transportDetails} | {ewayBillNo,validUntil,status} | Authenticated + business/branch permission | Proposed target API |  |
| A077 | Compliance | GET | /api/v1/compliance/licences | List drug licences | ?branchId=&status= | Licence[] | Authenticated + business/branch permission | Proposed target API |  |
| A078 | Compliance | POST | /api/v1/compliance/licences | Register/update licence evidence | LicenceCreate | Licence | Authenticated + business/branch permission | Proposed target API |  |
| A079 | Compliance | POST | /api/v1/prescriptions | Capture prescription | {patient,practitioner,issueDate,lines[],imageDocumentId?} | Prescription | Authenticated + business/branch permission | Proposed target API |  |
| A080 | Compliance | POST | /api/v1/prescriptions/{id}/validate-dispense | Validate dispensing authorization | {branchId,pharmacistId,requestedLines[]} | {allowed,checks[],blockedReasons[]} | Authenticated + business/branch permission | Proposed target API |  |
| A081 | Compliance | POST | /api/v1/dispensings | Record completed dispensing | {prescriptionId?,saleId,pharmacistId,lines[]} | DispensingRecord | Authenticated + business/branch permission | Proposed target API |  |
| A082 | Compliance | GET | /api/v1/compliance/registers/h1 | Schedule H1 register where applicable | ?from=&to=&branchId= | Page<H1RegisterEntry> | Authenticated + business/branch permission | Proposed target API |  |
| A083 | Compliance | GET | /api/v1/compliance/registers/schedule-x | Schedule X register where applicable | ?from=&to=&branchId= | Page<ScheduleXEntry> | Authenticated + business/branch permission | Proposed target API |  |
| A084 | Compliance | POST | /api/v1/compliance/temperature-logs | Record storage temperature | {locationId,deviceId,recordedAt,value,unit} | TemperatureLog | Authenticated + business/branch permission | Proposed target API |  |
| A085 | Compliance | POST | /api/v1/compliance/recalls | Initiate batch recall | {batchIds[],reason,noticeRef} | RecallCase | Authenticated + business/branch permission | Proposed target API |  |
| A086 | Documents | POST | /api/v1/documents | Upload protected document | multipart file + metadata | {documentId,sha256,scanStatus} | Authenticated + business/branch permission | Proposed target API |  |
| A087 | Documents | GET | /api/v1/documents/{id}/download | Authorized document download | — | Binary stream + audit event | Authenticated + business/branch permission | Proposed target API |  |
| A088 | Reports | GET | /api/v1/reports/dashboard | Role-scoped dashboard | ?from=&to=&branchId= | DashboardSnapshot | Authenticated + business/branch permission | Proposed target API |  |
| A089 | Reports | GET | /api/v1/reports/{reportCode} | Generic report query | ?from=&to=&filters=&page=&size= | ReportPage | Authenticated + business/branch permission | Target API; current reports are multiple dedicated endpoints | Do not implement a generic endpoint until report permissions, schemas and query allowlists are defined. |
| A090 | Reports | POST | /api/v1/reports/exports | Create large export job | {reportCode,filters,format} | {jobId,status} | Authenticated + business/branch permission | Proposed target API |  |
| A091 | Reports | GET | /api/v1/reports/exports/{jobId} | Export job status/download metadata | — | {status,documentId,expiresAt} | Authenticated + business/branch permission | Proposed target API |  |
| A092 | Operations | GET | /api/v1/health/live | Liveness probe | — | {status} | Authenticated + business/branch permission | Proposed target API |  |
| A093 | Operations | GET | /api/v1/health/ready | Readiness probe | — | {status,dependencies} | Authenticated + business/branch permission | Proposed target API |  |
| A094 | Operations | POST | /api/v1/operations/backup-jobs | Start authorized backup | {scope,reason} | {jobId,status} | Authenticated + business/branch permission | Proposed target API |  |
| A095 | Operations | POST | /api/v1/operations/restore-preflight | Validate restore package in isolated target | {backupId,targetProfile} | {checks[],safeToProceed} | Authenticated + business/branch permission | Proposed target API |  |

## Contract Standards

| Concern | Contract element | Standard | Control / acceptance rule |  |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Envelope | Success | {data: object\|array, meta?: {page,size,total,asOf}, requestId: string} | Stable response shape; no ORM entities; explicit DTO versions. |  |  |  |  |
| Envelope | Error | {error:{code,message,fieldErrors?},requestId} | No SQL, stack trace, secrets or sensitive values in user-facing errors. |  |  |  |  |
| Pagination | List query | page=0..; size=1..100; sort allowlist; filters allowlist | Server-side pagination; deterministic sort; bounded export. |  |  |  |  |
| Mutation | Idempotency | Idempotency-Key header for checkout, payment, refund, posting, transfer, import | Persist key + request hash + outcome; reject same key with different payload. |  |  |  |  |
| Concurrency | Optimistic version | expectedVersion on draft post/update; row lock for batch allocation | Return 409 on stale state; transaction isolation and lock order documented. |  |  |  |  |
| Authorization | Scope | Resolve businessId and activeBranchId from authenticated server context | Ignore/reject client-supplied tenant scope unless explicit permitted cross-branch action. |  |  |  |  |
| Money | Representation | Decimal strings in JSON; currency INR; scale and rounding rules per tax/accounting policy | Never use binary floating point for money; server computes all totals. |  |  |  |  |
| Dates | Representation | ISO-8601 date for business date; timestamp with offset for event time | Persist timezone policy; use business-local date for invoice numbering and GST period. |  |  |  |  |
| Files | Upload | Multipart with MIME sniffing, extension allowlist, size caps, malware scanning where available | Store outside web root with random key; metadata and download authorization. |  |  |  |  |
| Audit | Mutation trace | actor, business, branch, action, entity, entityId, before/after diff, timestamp, requestId | Mask secrets/PII; append-only; record privileged reads/downloads where required. |  |  |  |  |
| Posting | Transaction | Business document + ledger movement + tax snapshot + outbox in one DB transaction | No partially posted business event; retries idempotent. |  |  |  |  |
| Versioning | API evolution | /api/v1; additive changes only; explicit deprecation policy | Contract tests and compatibility gate before breaking change. |  |  |  |  |

## Control Matrix

| Control ID | Control area | Required control | Implementation / enforcement | Risk priority | Control owner | Verification evidence | Applies to |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C01 | Tenant/branch isolation | Every read/write/report/job/document must resolve business and branch scope from authenticated context. | Negative tests for cross-business and cross-branch access on every API; DB constraints/RLS where appropriate; no trust in client branch ID. | P0 | Security / platform | Automated negative integration tests + query audit | All modules |
| C02 | Role/action authorization | Separate view, operate, approve, export, configure and administer permissions. | Deny by default; server-side permission check at service boundary; privileged action maker-checker. | P0 | Security / platform | Role matrix tests for every endpoint/action | All modules |
| C03 | Atomic transaction posting | Invoice, stock, tax, payment/receivable and accounting event must commit together. | Single transaction; transactional outbox; rollback on any failed invariant; no side effects before commit. | P0 | Backend architecture | Fault injection + DB consistency tests | Sales/purchase/returns |
| C04 | Idempotency | Prevent duplicate checkout, payment, refund, invoice posting, webhook and import. | Idempotency-Key + request hash + persisted result; unique business references. | P0 | Backend architecture | Replay identical request; altered payload with same key rejected | Financial mutations |
| C05 | Concurrency and stock safety | Prevent overselling and double allocation to same batch. | SELECT FOR UPDATE or version checks; stable lock ordering; retry deadlocks safely; available stock excludes blocked/expired/recalled/quarantined. | P0 | Inventory | Parallel checkout tests on last units | POS/inventory |
| C06 | Immutable ledger | Posted stock movements, journals, invoices and statutory register entries are never edited in place. | Correction via linked reversal/credit/debit/adjustment; source references; append-only audit. | P0 | Accounting/inventory | Attempt mutation; verify rejection and reversal path | Ledgers |
| C07 | Tax determination | No fixed rate list embedded in business logic; preserve effective-dated tax snapshot on each transaction. | GST rules versioned, HSN classification, place of supply, exemption, rounding and registration snapshot. | P0 | GST owner + CA review | Independent test vectors and tax reconciliation | Sales/purchases/GST |
| C08 | MRP and consumer pricing | For pre-packaged commodities, do not charge GST over inclusive MRP; respect package declarations. | Batch MRP snapshot; price ceiling server-side; discount approvals; display total clearly. | P0 | POS / compliance | MRP boundary tests and sample bill review | POS |
| C09 | Drug schedule dispensing | Restrict supply based on schedule, prescription and pharmacist authority. | Schedule-aware policy engine; capture required fields; block sale when requirements unmet; audit override only where lawful. | P0 | Pharmacy regulatory owner | Scenario tests for H/H1/X and non-prescription products | Medicine/POS |
| C10 | H1/X statutory registers | Capture required register fields and retention for applicable schedule. | Dedicated structured register; immutable entry; controlled export; schedule-specific retention. | P0 | Pharmacy regulatory owner | Reconcile sample sales to register export | Compliance |
| C11 | Licence validity | Do not permit restricted operations when licence/pharmacist prerequisites are invalid. | Effective-dated licence and pharmacist assignment; expiry alerts; controlled block/override policy. | P0 | Compliance admin | Expired licence and absent pharmacist negative tests | Branch/POS |
| C12 | Document security | Protect prescription, supplier invoice, licence and export files. | Random storage IDs; outside web root; MIME sniffing; size limits; malware scan; encryption; access audit. | P0 | Platform/security | Traversal, spoofed MIME, oversized file, unauthorized download tests | Documents |
| C13 | Privacy lifecycle | Collect minimum data, define purpose, access, retention and grievance/correction processes as applicable. | Notice/consent where applicable; data subject request workflow; retention and legal hold; access logging; privacy-by-design review. | P0 | Privacy owner | Data inventory and privacy workflow review | Customer/patient |
| C14 | Session and API security | Secure session, CSRF, TLS, throttling, secure cookies, CORS and safe reset. | Session rotation; logout invalidation; rate limiting; CSRF coverage; HTTPS tests; no secret in logs. | P0 | Security | OWASP-aligned automated + manual tests | Platform |
| C15 | Accounting integrity | Every posted journal balances; source subledgers tie to control accounts. | Database/service validation; posting map; idempotent event; period lock; reversals only; reconciliation reports. | P0 | Finance/CA | Trial balance and subledger reconciliation on fixture data | Accounting |
| C16 | GST filing integrity | Reports are reproducible from posted tax snapshots and never fabricate missing data. | Period snapshot/hash; exceptions; reviewer approval; amendment history; filing status reference. | P0 | GST owner/CA | Sample GSTR-1/3B/2B reconciliation sign-off | GST |
| C17 | Retention and legal hold | Records retained according to applicable law/policy; legal hold overrides disposal. | Record-class policy, event-based start, scheduled review, deletion approval and audit evidence. | P0 | Compliance/privacy | Retention test with simulated dates and legal hold | Records |
| C18 | Backup/restore | Database and document store backups are consistent, encrypted and restorable. | Backup manifest/checksum; separate credentials; retention; periodic isolated restore; no automatic destructive restore. | P0 | Operations | Successful restore drill with reconciliation | Operations |
| C19 | Migration safety | Schema changes are versioned and non-destructive by default. | Preflight; backup gate; forward-only migration; additive-first; explicit approval for destructive changes; synthetic CI DB. | P0 | Backend/DBA | Migration tests from supported schema versions | Release |
| C20 | Audit evidence | Sensitive master, price, tax, user, stock, financial and document actions traceable. | Actor, scope, timestamp, source, before/after, request ID; tamper-resistant storage and retention. | P1 | Compliance/security | Audit completeness tests | All domains |
| C21 | Report correctness | Reports reconcile to source records and honor branch scope. | As-of timestamp, query filters, bounded pagination/export, row-level scope, total reconciliation. | P1 | Reporting/finance | Golden dataset comparison | Reports |
| C22 | Approval workflow | Discount, refunds, write-offs, manual journals, tax setup and privileged access use maker-checker thresholds. | Configurable thresholds, separation of duties, approver identity, reason and immutable decision. | P1 | Business owner | Unauthorized self-approval tests | Operations |
| C23 | Integration resilience | Provider calls do not break core posting; retries cannot duplicate financial actions. | Outbox/inbox, retry schedule, dead-letter queue, webhook signature, reconciliation dashboard. | P1 | Integration owner | Timeout/retry/duplicate webhook tests | GST/payments/email/OCR |
| C24 | Observability | Operators can diagnose failures without exposing customer secrets. | Structured logs, correlation ID, health/readiness, metrics, alerting, redaction and retention. | P1 | Operations | Fault simulation and diagnostics review | Operations |
| C25 | Release governance | No implementation/merge without agreed scope, tests, review and user approval. | Formal PR proposal, impacted files, exclusions, expected diff, test plan, rollback and no unapproved DB actions. | P0 | Product owner | PR checklist and explicit approval record | Release |

## Data Model

| Domain | Core entities (logical) | Scope keys | Relationships / ownership | Integrity and security notes |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Identity | Business, Branch, User, Role, Permission, UserBranchAccess, Session | business_id; branch_id; user_id | Business owns branches; user assigned to one or more authorized branches. | Scope derived from authenticated principal; every domain row has business/branch ownership or traceable parent. |  |  |  |
| Medicine | Medicine, Ingredient, Manufacturer, Identifier, Unit, PackConversion, PriceHistory, TaxClassification | business_id (where tenant-specific) | Medicine has ingredients, identifiers, units and effective-dated prices/tax classification. | Avoid duplicate SKU/GTIN within defined scope; maintain change history; inactive products cannot be newly billed. |  |  |  |
| Supplier | Supplier, SupplierLicence, SupplierBankAccount, SupplierContact | business_id; supplier_id | Supplier owns licences, addresses and bank/payment data. | Licence verification, bank detail change approval, sensitive field masking. |  |  |  |
| Procurement | PurchaseOrder, PurchaseOrderLine, PurchaseInvoice, PurchaseLine, GRN, GRNLine, SupplierPayment, PaymentAllocation, PurchaseReturn, SupplierCreditNote | business_id; branch_id; supplier_id | Invoice line references medicine; GRN creates batch; payment allocation references supplier invoice. | Unique invoice key; posted document immutable; batch and tax snapshots retained. |  |  |  |
| Inventory | StockBatch, StockMovement, StockBlock, StockCount, StockCountLine, StockTransfer, StockAdjustment, RecallCase | business_id; branch_id; batch_id; medicine_id | All quantity changes are stock movements linked to source documents. | No direct quantity edits; concurrency lock; FEFO; blocked/expired/recalled stock excluded. |  |  |  |
| Sales | Customer, Prescription, Sale, SaleLine, SalePayment, SalesReturn, ReturnLine, Refund | business_id; branch_id; customer_id | Sale line references batch; return line references original sale line; refund references return. | Unique invoice sequence; no over-return/refund; prescription policy and pharmacist trace. |  |  |  |
| Tax | GSTRegistration, BranchGSTMapping, TaxRuleVersion, TaxSnapshot, GSTReturnSnapshot, GST2BImport, ITCMatch | business_id; GSTIN; branch_id; period | Transactions snapshot tax determination; filing snapshot reads posted tax data. | Effective dates; rule provenance; immutable snapshots; reconciliation exceptions. |  |  |  |
| Accounting | Account, JournalEntry, JournalLine, SubledgerEntry, AccountingPeriod, BankAccount, BankStatement, Reconciliation | business_id; branch_id; source_type; source_id | Source document posts journal; subledger ties to GL control accounts. | Debits equal credits; unique posting key; reverse-only; period close. |  |  |  |
| Compliance | DrugLicence, PharmacistRegistration, PrescriptionRegister, H1Register, ScheduleXRegister, TemperatureLog, RecallEvidence | business_id; branch_id; licence_id; prescription_id | Dispensing event links sale, prescription, pharmacist and statutory register entries. | Schedule-specific controls; access restrictions; retention and export. |  |  |  |
| Documents | Document, DocumentVersion, DocumentAccessEvent, ExportJob | business_id; branch_id; owner_type; owner_id | Documents attached by opaque ID to business records. | Outside webroot; content validation; authorization; integrity hash; retention. |  |  |  |
| Governance | ApprovalRequest, ApprovalDecision, ComplianceRequirement, EvidenceRecord, AuditEvent, OutboxEvent, IntegrationAttempt | business_id; branch_id; actor_id; request_id | Approval and audit events link to target entity and source request. | Maker-checker; append-only audit; retry-safe outbox; evidence retention. |  |  |  |

## Current Audit

| Area | Audit status | Observed evidence / gap | Recommended audit / design action |  |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 Dashboard & business overview | Partial | Current dashboard source was previously reviewed as basic master-data counts; no full financial/compliance KPI model demonstrated. | Build dashboard query model after accounting and operational metrics are reliable. |  |  |  |  |
| 02 Medicine master & catalogue | Substantial | Schema includes catalogue, ingredients, identifiers, packages, images; medicine master includes HSN, GST, prescription and schedule fields. | Audit unit conversions, effective-dated tax/prices, duplicates and UX. |  |  |  |  |
| 03 Supplier & procurement | Substantial | Supplier master, purchase invoices/lines, supplier payments/allocations and OCR upload controller observed. | Verify PO/GRN lifecycle, OCR review, duplicate invoice and supplier advances. |  |  |  |  |
| 04 Supplier returns & credit notes | Substantial | Purchase return tables and operational return flow observed in repository history/source review. | Verify tax credit note, replacement/refund and accounting posting. |  |  |  |  |
| 05 Retail billing & POS | Substantial | POST sales flow includes GST, FEFO batch row locks, MRP check, payments and stock ledger. | Run browser E2E and independent GST, cancellation, split payment and concurrency tests. |  |  |  |  |
| 06 Customer returns/refunds | Partial | Sales return flow posts tax amounts and quarantines returned stock; refund settlement not established. | Complete refund and credit note lifecycle and accounting. |  |  |  |  |
| 07 Inventory & warehouse | Substantial | Batch stock, ledger, blocks, quarantine/recall, stock counts and FEFO observed. | Complete valuation, transfer, ageing, write-off and reconciliation. |  |  |  |  |
| 08 Accounting & finance | Major gap | Chart of accounts, journal entries/lines, manual journal, reversal and trial balance UI/API exist; automated source posting not established. | Build event-to-journal mapping and complete financial statements/subledgers. |  |  |  |  |
| 09 GST compliance | Partial | Business GST registrations/branch mapping and tax-line reporting exist; Reports UI marks GSTR-1 JSON, GSTR-3B, GSTR-2B, ITC reversal and e-invoice planned. | Build filing workbench, reconciliation and tax engine validation. |  |  |  |  |
| 10 Drug regulatory compliance | Partial | Medicine schedule/prescription fields, pharmacist staff flags and supplier drug licence fields exist. | Dedicated prescription, H1/X registers, pharmacist authorization and storage controls need audit/implementation. |  |  |  |  |
| 11 Statutory records & retention | Not evidenced | General audit trail exists; no comprehensive statutory retention/archival workflow established. | Create record-class retention matrix and evidence exports. |  |  |  |  |
| 12 Privacy & cybersecurity | Partial | Authentication, role permissions, sessions, reset token tables and branch authorization foundations exist. | Complete threat model, DPDP workflows, security tests, session and file security. |  |  |  |  |
| 13 Reports & analytics | Major gap | Reports catalogue explicitly marks many accounting, inventory and GST reports planned; live reports include sales/purchase/stock/tax lines/audit subsets. | Implement reports after source ledgers and accounting are correct. |  |  |  |  |
| 14 Multi-branch management | Substantial | Business profile, branches, GST registration mapping, user branch access and permission services observed. | Test every domain and report for cross-branch and cross-business leakage. |  |  |  |  |
| 15 Operations/deployment | Partial | Installer/startup, OCR and offline/remote deployment workstreams exist; full laptop deployment and external HTTPS not fully verified in known history. | Run clean install, workstation, backup/restore, remote HTTPS and upgrade tests. |  |  |  |  |
| 16 Compliance governance | Not evidenced | No complete applicability/evidence/attestation governance workflow demonstrated. | Build compliance register and approval/sign-off workflow. |  |  |  |  |
| 17 Testing/acceptance | Partial | Several PR-specific tests/workflows exist, but no unified 17-area acceptance suite demonstrated. | Create golden test data and full regression/E2E/security/compliance gates. |  |  |  |  |

## Decision Log

| Decision ID | Topic | Decision required | Recommendation / impact | Decision status |  |  |  |
| D00 | Product-area scope baseline | Approval of the 17 product areas | Product owner approved the 17-area DLM Pharmacy product scope on 18 December 2026. This is area-level scope approval only; individual Feature IDs remain Pending until separately selected and approved. | Approved — 2026-12-18 |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D01 | Architecture style | Modular monolith vs microservices | Recommend modular monolith initially; domain boundaries and outbox allow later extraction. | Pending decision |  |  |  |
| D02 | Inventory costing | FIFO vs weighted average vs legally/accounting-approved method | Select accounting policy with CA; keep costing method configurable and versioned. | Needs clarification |  |  |  |
| D03 | Offline mode | Local-first offline operation and sync semantics | Define single-writer local server vs multi-device disconnected writes; avoid unsafe multi-master stock. | Needs clarification |  |  |  |
| D04 | GST integration | Manual upload/export vs portal/API integration | Select integration path based on official portal/provider capability and current eligibility. | Pending decision |  |  |  |
| D05 | Drug compliance scope | Retail only vs retail+wholesale; schedules handled | Confirm licences, state, retail/wholesale and medicine categories before detailed compliance rules. | Needs clarification |  |  |  |
| D06 | Branches | Single branch now vs multi-branch from day one | Keep tenancy/branch model; decide central purchasing and inter-branch transfer policy. | Pending decision |  |  |  |
| D07 | Document storage | Local protected folder vs encrypted object storage | Current preference is separate PostgreSQL + file storage; define encryption and backup requirements. | Pending decision |  |  |  |
| D08 | Approval policy | Thresholds for discount, refunds, write-off, manual journal | Business owner defines amounts/roles and separation of duties. | Needs clarification |  |  |  |
| D09 | Data migration | Existing populated DB migration constraints | No destructive action; additive-first migration and backup/restore proof. | Accepted constraint |  |  |  |
| D10 | API compatibility | Keep /api/v1/pharmacy prefix or normalize route families | Prefer backward-compatible route plan; do not break current frontend integrations without migration. | Pending decision |  |  |  |

## Implementation Stages

| Stage | Workstream | Included scope | Exit / acceptance gate | Safety constraints |  |  |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Stage 0 | Requirements and audit | Feature Register + Current Audit + Decision Log | User selects/clarifies scope; exact API/data/control design approved. | No code changes. |  |  |  |
| Stage 1 | Foundational integrity | Identity/scope, tax configuration, medicine master, document security, audit | Shared invariants and contract tests pass before feature flows. | Additive migrations only; synthetic DB. |  |  |  |
| Stage 2 | Operational transaction completion | Procurement, POS, returns, inventory | Purchase-to-pay, sale-to-cash and return/refund journeys reconcile. | No direct ledger mutation; idempotency and concurrency. |  |  |  |
| Stage 3 | Accounting engine | Subledgers, journal mapping, bank/cash, period close | Every source event posts balanced journal; subledger/GL tie-out. | CA-reviewed posting matrix. |  |  |  |
| Stage 4 | GST and pharmacy compliance | Tax filing workbench, H1/X/prescription, licences, retention | Applicable statutory registers and return working reconciled and approved. | Professional compliance review. |  |  |  |
| Stage 5 | Reporting and dashboard | Financial, GST, inventory, operations reports | Every report traces to source and reconciles. | No estimated/placeholder figures. |  |  |  |
| Stage 6 | Deployment and production acceptance | Installer, offline/remote, backup/restore, security, E2E | Clean install and recovery tests pass; user acceptance recorded. | No merge/deployment without approval. |  |  |  |
| Cross-cutting | Repository and documentation governance | Classify files, identify safe cleanup, establish one master workbook and enforce API/DB documentation sync | Before/alongside implementation; no bulk cleanup |  |  |  |  |
| Cross-cutting | Branch and audit architecture | Finalize business/branch ownership matrix, API authorization, RLS coverage and audit event catalogue | Design approval before feature implementation |  |  |  |  |
| Cross-cutting | Release acceptance | Track CI, DB safety, Windows, SMTP, HTTPS and explicit approval gates | Required before production release |  |  |  |  |

## Readiness Gates

| Gate ID | Gate Group | Verification Requirement | Why this is required | Evidence required | Status | Blocking? | Owner / Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | CI and source verification | Required CI workflows pass on the latest verified commit | Proves the committed source meets the required automated checks | Workflow URLs, commit SHA, logs | Not started | Yes |  |
| A2 | CI and source verification | Real PostgreSQL employee branch RLS test passes | Proves database-enforced isolation for the tested employee scenario | Test output using non-owner DB role | Not started | Yes |  |
| A3 | CI and source verification | Browser, authentication, session and CSRF tests pass | Proves real UI and security flows, not only controller unit tests | Playwright/browser report | Not started | Yes |  |
| A4 | CI and source verification | CI public HTTPS test passes | Proves external HTTPS behaviour in the CI test environment | Workflow evidence and endpoint assertions | Not started | As applicable |  |
| B1 | Database safety and upgrade protection | Remove unsafe historical database defaults where appropriate | Prevents accidental connection to an unintended populated database | Config diff and negative startup tests | Not started | As applicable |  |
| B2 | Database safety and upgrade protection | Verify database identity before application startup | Fail closed if host, port, database or expected identity do not match | Preflight output with secrets redacted | Not started | Yes |  |
| B3 | Database safety and upgrade protection | Flyway remains disabled unless explicitly approved | Prevents unapproved schema mutation | Effective configuration and startup test | Not started | Yes |  |
| B4 | Database safety and upgrade protection | Verify existing schema compatibility without modifying it | Read-only compatibility assessment first | Schema comparison report | Not started | As applicable |  |
| B5 | Database safety and upgrade protection | Safe pre-upgrade database and document backups | Preserves recoverable state before upgrade | Backup manifest, checksum, restore test | Not started | Yes |  |
| B6 | Database safety and upgrade protection | Upgrade reconnects to existing database and preserves configuration | Avoids accidental new DB or loss of operating mode/settings | Upgrade test report | Not started | As applicable |  |
| B7 | Database safety and upgrade protection | Recovery and rollback do not overwrite newer business data | Prevents destructive rollback over live transactions | Restore/rollback scenario evidence | Not started | As applicable |  |
| C1 | Windows local deployment | OFFLINE mode starts without Cloudflare | Local operation must not depend on a public tunnel | Windows laptop test | Not started | As applicable |  |
| C2 | Windows local deployment | BOTH mode starts local access first and handles tunnel failure | Local POS remains usable when remote tunnel fails | Failure-injection test | Not started | As applicable |  |
| C3 | Windows local deployment | ONLINE mode correctly requires remote access | Remote-only mode must report clear failure if tunnel unavailable | Mode acceptance test | Not started | As applicable |  |
| C4 | Windows local deployment | Local HTTPS certificate generation and trust verified | Protects local credentials and sessions in transit | Certificate trust and browser evidence | Not started | As applicable |  |
| C5 | Windows local deployment | Packaged JAR startup and Windows scheduled task verified | Validates real packaged deployment | Install/start/restart logs | Not started | As applicable |  |
| C6 | Windows local deployment | Logs, process shutdown and restart behaviour verified | Ensures diagnosability and reliable service lifecycle | Log rotation and restart test | Not started | As applicable |  |
| D1 | Gmail SMTP and password reset | Gmail configuration checked without exposing credentials | Avoids leaking secrets in logs/configuration | Redacted config review | Not started | As applicable |  |
| D2 | Gmail SMTP and password reset | DPAPI secret decrypts under scheduled-task account | Windows identity must be able to retrieve protected secret | Task-account test | Not started | As applicable |  |
| D3 | Gmail SMTP and password reset | Real email sent through Gmail and received | Confirms actual provider delivery | Redacted delivery evidence and received message | Not started | As applicable |  |
| D4 | Gmail SMTP and password reset | Password-reset flow completes and revokes existing sessions | Prevents old sessions remaining valid after credential reset | Browser/security test | Not started | As applicable |  |
| E1 | Application and branch security | All POST/PUT/PATCH/DELETE endpoints have appropriate CSRF protection | Prevents cross-site request forgery | Endpoint inventory and automated tests | Not started | As applicable |  |
| E2 | Application and branch security | Branch switching validates membership and permissions | Prevents arbitrary branch selection | Positive/negative branch-switch tests | Not started | As applicable |  |
| E3 | Application and branch security | Cross-branch data isolation passes across all domains | Protects customer, stock, purchase, sales, payment, accounting, reports and files | Real PostgreSQL RLS/integration matrix | Not started | Yes |  |
| E4 | Application and branch security | Employee creation and branch permissions verified | Ensures user provisioning follows authorized branch scope | Role/branch test matrix | Not started | As applicable |  |
| E5 | Application and branch security | Login, logout, expiry and access restrictions verified | Validates session lifecycle | Browser/API tests | Not started | As applicable |  |
| F1 | Remote access and HTTPS | Local operation works with no public URL | A public URL is not required for local laptop usage | Local browser test | Not started | As applicable |  |
| F2 | Remote access and HTTPS | Optional Cloudflare Quick Tunnel works when enabled | Remote access is optional and failure must not break local mode | Tunnel-enabled test | Not started | As applicable |  |
| F3 | Remote access and HTTPS | External HTTPS tested from a separate network | Proves reachability outside the local LAN | Independent network evidence | Not started | As applicable |  |
| F4 | Remote access and HTTPS | Certificate, redirects, secure cookies and security headers verified | Ensures secure remote transport and browser policy | TLS scan/header assertions | Not started | As applicable |  |
| F5 | Remote access and HTTPS | Remote access stops when tunnel or application stops | Avoids stale/exposed remote path | Stop/failure test | Not started | As applicable |  |
| G1 | Release approval | GitHub branch protection and required checks reviewed | Ensures repository merge policy is enforced | Settings/check evidence | Not started | As applicable |  |
| G2 | Release approval | Complete PR diff and outstanding comments reviewed | Ensures no unreviewed scope or unresolved feedback | Final PR review checklist | Not started | As applicable |  |
| G3 | Release approval | Windows installation and upgrade acceptance tests pass | Validates supported installation lifecycle | Signed acceptance record | Not started | As applicable |  |
| G4 | Release approval | Backup/restore evidence and production sign-off complete | Proves recovery capability and owner acceptance | Restore report and sign-off | Not started | As applicable |  |
| G5 | Release approval | Explicit user approval obtained before merge | Merge is a controlled release decision | Written approval reference | Not started | Yes |  |

## Operating Modes

| Mode / Capability | Default / Selection | Expected Behaviour | Cloudflare Dependency | Local Access | Remote Access | Failure Behaviour | Acceptance Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OFFLINE / Local | Selectable | Run backend and UI locally/LAN; local database and document store remain on main server | No | Yes | No public remote access | Application remains usable without internet/tunnel; LAN exposure is separately secured | Start with internet disconnected; login, bill, purchase, stock, print and restart |
| ONLINE / Remote | Selectable | Enable remote HTTPS through configured secure tunnel/reverse proxy | Required for this selected tunnel-based remote mode | Local admin access may remain available if configured | Yes | Show clear remote unavailable state; do not silently claim remote service is active | Tunnel start, external network access, HTTPS/cookies/CSRF, tunnel stop |
| BOTH (Recommended) | Preselected on fresh installation | Start local services first; attempt remote tunnel independently | Optional operational dependency | Yes, always first | Yes when tunnel is available | Tunnel failure must not stop local POS; show remote status and retry safely | Start with tunnel available and unavailable; local remains healthy |
| Main Server installation | Installer choice | Installs backend, PostgreSQL (if selected), protected documents, service and local UI | Optional | Yes | Optional | Protect existing DB; no implicit reset/migration | Fresh install in disposable environment and safe upgrade test |
| Workstation installation | Installer choice | Installs client access only; connects to configured Main Server | No local tunnel requirement | Connects over trusted LAN/VPN or configured secure path | Only if server exposes secure remote path | Must not create local DB or start a second backend | Connect/disconnect, server unavailable, branch authorization |
| Local HTTPS | Required target for production-like local operation | Browser connects to localhost using trusted local certificate | No | Yes | No | Fail safely if certificate is invalid; do not downgrade silently to insecure HTTP | Certificate trust, secure cookie, redirect, CSRF tests |
| Cloudflare Quick Tunnel | Optional remote access mechanism | Creates temporary public URL only when ONLINE/BOTH remote access is selected | Yes | Local path remains independent | Temporary remote path | Tunnel failure does not impact local mode; no uptime guarantee assumed | Separate-network HTTPS test and shutdown test |

## Repository Hygiene

| Topic | Finding / Rule | Required Audit Action | Allowed Outcome | Prohibited Action | Evidence |
| --- | --- | --- | --- | --- | --- |
| Why ~700+ files exist | A repository file count alone does not prove bloat. Java source, frontend pages, tests, migrations, static assets, scripts, CI workflows, docs and vendor/config files all count. | Classify every tracked file by purpose, active references, build/runtime usage, duplication and ownership. | Retain required files; consolidate only verified duplicates or obsolete artifacts. | Bulk-delete by age/name/count or delete files without reference analysis. | Tracked-file inventory and classification report |
| Duplicate frontend/static assets | Prior audit identified frontend/ and backend/src/main/resources/static/ copies that may need to stay byte-identical. | Map build/runtime serving path; compare checksums; identify authoritative source; inspect scripts/workflows that copy assets. | One source of truth with deterministic build/copy step, if compatible with current runtime. | Delete one copy before proving packaging/build behaviour. | Asset map, checksums, build verification |
| Generated artifacts | Build outputs, logs, caches, temporary reports and local secrets should not be committed unless intentionally required. | Check .gitignore, tracked status, Maven target, browser reports, logs, local config and generated bundles. | Ignore generated files; remove tracked generated files only after confirming reproducibility. | Delete user documents, DB backups, uploads or needed installer assets as 'cleanup'. | Git status, ignore review, reproducible build |
| Unused source files | A file that appears unused may be loaded reflectively, via route mapping, config, templates or build scripts. | Search references, route registries, reflection, resource paths, packaging and tests. | Remove only after static + build + test proof. | Delete based on IDE 'unused' indication alone. | Reference report and passing tests |
| Documentation sprawl | Multiple docs can become inconsistent if they independently describe APIs, schema and setup. | Move authoritative project status, feature decisions, API catalogue, DB model, controls and change history into one governed master workbook. | One canonical DLM Pharmacy master workbook; other docs either generated, short entry points, or explicitly historical/archived. | Keep competing API/schema truth in several independently edited documents. | Documentation inventory and owner map |
| Page JS/CSS architecture | Each page must own rendering, state, events, validation and API interactions. | Check each page's JS/CSS ownership and cross-page imports/calls; preserve ClinicFlow-style UI. | Independent page modules and styles remain intact. | Reintroduce monolithic Pharmacy.js or cross-page internal function calls. | Page ownership matrix and static checks |
| CSS maintenance | CSS edits must be made against the complete original stylesheet. | Inspect full CSS, identify original rules, remove obsolete/conflicting declarations and edit original rules in place. | Clean cascade with no accidental duplicate overrides. | Append endless overrides without reviewing original rules. | Before/after diff and visual regression |
| Database and user data | Repository cleanup must never be coupled with live DB cleanup. | Keep DB files, uploads, local data, credentials and backups out of destructive cleanup; use disposable synthetic DB for tests. | Non-destructive source cleanup only. | Reset/drop/truncate/seed/migrate populated local DB without explicit permission. | DB identity proof and test DB evidence |
| Cleanup acceptance | Cleanup must preserve application behaviour and all documented operating modes. | Run build, unit/integration, browser, asset parity, packaging and startup tests after each cleanup batch. | Small reviewed cleanup PRs with measured file-count changes. | One massive cleanup PR with unrelated code changes. | Diff summary, removed-file manifest, CI and browser results |

## Documentation Governance

**Canonical source of truth:** `docs/requirements/DLM_Pharmacy_Locked_Requirements_and_Checklist.md` (this document). It owns the complete Feature ID register, the 17 product-area checklists, architecture, data flows, API catalogue, contract standards, control matrix, data model, current audit, decision log, implementation stages, readiness gates, operating modes and governance rules.

| Supporting document | Role | Governance |
| --- | --- | --- |
| `README.md` | Project entry point and link to this canonical document. | Must point to this exact file; it is not a second requirements source. |
| `docs/requirements/DLM-PHARMACY-LOCKED-REQUIREMENTS.md` | Short navigation/summary document retained for compatibility. | Must identify this detailed Markdown file as authoritative; no independent or conflicting requirements/status may be maintained here. |
| Optional generated workbook | Convenience export for filtering/reporting only. | Not authoritative. Generate from this Markdown source; never maintain a competing workbook as a second source of truth. |

Any approved Feature ID, API, schema, security, deployment or acceptance change must update this canonical document in the same PR as the relevant code/tests. Preserve Feature IDs and record decision status, evidence and user acceptance. A document being present in the repository is not proof that a feature is implemented or accepted.

## API-DB Change Governance

| Design Area | Target Rule / Contract | Applies To | Enforcement Point | Required Test / Evidence | Implementation Status |
| --- | --- | --- | --- | --- | --- |
| Tenant identity | Every tenant-owned record carries business_id; derive from authenticated principal, never trust caller-supplied business_id. | All tenant-owned tables and APIs | Service authorization + DB constraints/RLS | Cross-business negative tests | Target design; audit current coverage |
| Branch ownership | Every branch-owned record carries branch_id or has an explicit, documented parent ownership path to a branch; branch_id must be present on transaction roots and branch-ledger facts. | Sales, lines, purchases, GRNs, stock, batches where branch-held, payments, returns, expenses, journals, cash, reports, files metadata | Authenticated active branch membership + service guard + transaction-local DB context + RLS | Cross-branch read/write tests for every domain | Target design; classify shared masters separately |
| Shared master data | Define each entity as GLOBAL, BUSINESS_SHARED or BRANCH_OWNED; do not add branch_id mechanically to globally shared reference tables. | Medicine catalogue, manufacturer, categories, supplier/customer masters as selected by business policy | Domain ownership rules and FK relationships | Scope matrix and cross-branch visibility tests | Decision required for selected masters |
| Branch switching | Switching branch is a server-validated context change; invalidate/rebuild scoped caches and ensure subsequent requests use the new authorized context. | Sessions, API requests, UI state | Branch-switch endpoint and request filter | Switch Branch A/B, stale ID and revoked membership tests | Target design |
| Authorization | RBAC plus fine-grained permission and scope checks: VIEW/OPERATE plus action-specific approvals. | All APIs and UI operations | Spring Security method/service authorization | Role × permission × branch matrix | Target design; existing foundation reported |
| RLS | Use non-owner application DB role; transaction-local business/branch context; FORCE ROW LEVEL SECURITY on branch/tenant tables; deny when context missing. | PostgreSQL tenant/branch tables | Database policy | Real PostgreSQL integration tests including bypass/owner cases | Existing foundation reported; broad matrix required |
| API contract | Use versioned APIs, typed request/response DTOs, validation, stable error codes, pagination, deterministic sorting and correlation/request IDs. | All API endpoints | Controller validation + service layer + OpenAPI/contract tests | Contract tests and generated API inventory | Target design |
| Financial mutations | Use idempotency keys, optimistic version checks/row locks, DB transactions and unique business constraints for post/settle operations. | Sales, purchase, payment, return, stock posting, journal posting | Service transaction boundary + DB constraints | Duplicate submission and concurrency tests | Target design |
| Audit | Record actor, business_id, branch_id, action, entity, record_id, timestamp, request_id, source, outcome, reason, and before/after diff where appropriate. | All meaningful user/system operations | Central audit service/event interceptor + DB append-only permissions | Audit completeness and tamper-resistance tests | Target design; current audit foundation reported |
| Audit completeness | Capture reads of sensitive records, authentication/security events, exports/downloads, failed authorization, configuration changes, approvals, data mutations and background jobs according to risk policy. | Application-wide | Security filters + domain events + file gateway + job runner | Audit event coverage matrix | Target design |
| Audit integrity | Application role cannot update/delete audit events; corrections use compensating events; protect audit data with retention, access controls and backup. | Audit tables and exports | DB grants, triggers/policies and restricted admin process | Attempted update/delete test and restore evidence | Target design |
| API-to-DB traceability | Each API operation maps to service use case, transaction tables, ledger effects, audit events and permission checks. | All API catalogue rows | Architecture review and traceability matrix | API-to-table-to-audit mapping completeness | Target design |
| Schema change | Any DB change includes migration, compatibility check, backup/restore plan, rollback/forward recovery plan, and master workbook update. | Liquibase/Flyway and PostgreSQL schema | PR review and deployment preflight | Disposable DB upgrade test; production DB untouched until approval | Mandatory gate |
| API/DB documentation sync | The master workbook API and DB sheets are updated in the same PR as code/schema changes; CI may validate OpenAPI/schema snapshot drift. | API and DB docs | PR checklist and CI drift checks | No undocumented endpoint/schema diff | Mandatory governance |
| Document storage | Store documents outside webroot; metadata records include business_id/branch_id/owner entity; downloads re-authorize current user and branch. | Invoices, prescriptions, attachments, exports | Document service and filesystem ACLs | Cross-branch download denial tests | Target design |
| Offline mode | Local transactions remain on local server DB; define multi-workstation LAN semantics and whether offline means no internet, not disconnected client write replication. | Local server/workstations | Deployment architecture and transaction model | Internet disconnected, LAN outage and restart scenarios | Business decision to confirm |

## 2. Master feature checklist — one-by-one completion tracking

Tick only when evidence exists. “Done” means all completion gates in the header are satisfied; a visible screen or passing unit test alone is insufficient.

- [ ] **F-001** —   
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 1. Dashboard and business overview

- [ ] **F-002** — Today's net sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-003** — Sales excluding GST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-004** — Sales returns and refunds.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-005** — Discounts allowed.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-006** — Cash collections.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-007** — UPI collections.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-008** — Card collections.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-009** — Bank collections.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-010** — Credit sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-011** — Outstanding customer dues.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-012** — Number of bills.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-013** — Average bill value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-014** — Hourly sales trends.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-015** — Daily, weekly, monthly and yearly sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-016** — Comparison with previous periods.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-017** — Branch-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-018** — Cashier-wise and pharmacist-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-019** — Total stock quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-020** — Total stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-021** — Saleable stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-022** — Quarantined stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-023** — Blocked stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-024** — Expired stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-025** — Medicines expiring within 30, 60 and 90 days.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-026** — Out-of-stock medicines.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-027** — Low-stock medicines.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-028** — Overstocked medicines.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-029** — Non-moving stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-030** — Fast-moving stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-031** — Pending purchase receipts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-032** — Pending supplier returns.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-033** — Stock-count discrepancies.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-034** — Cash balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-035** — Bank balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-036** — UPI clearing balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-037** — Customer outstanding.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-038** — Supplier outstanding.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-039** — Today's expenses.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-040** — Gross profit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-041** — Net profit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-042** — GST payable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-043** — Input tax credit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-044** — Pending supplier payments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-045** — Pending customer collections.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-046** — Medicine expiry alerts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-047** — Reorder alerts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-048** — Supplier payment due dates.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-049** — Customer collection due dates.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-050** — GST return due dates.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-051** — Drug licence expiry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-052** — Pharmacist registration/credential expiry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-053** — Insurance and other business licence reminders, where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-054** — Backup failure.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-055** — Email failure.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-056** — Unusual discounts or stock adjustments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-057** — Failed reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 2. Medicine master and product catalogue

- [ ] **F-058** — Medicine name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-059** — Generic name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-060** — Brand name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-061** — Salt/active ingredient.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-062** — Strength and concentration.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-063** — Dosage form: tablet, capsule, syrup, injection, ointment, drops, etc.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-064** — Manufacturer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-065** — Marketer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-066** — Category and subcategory.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-067** — Therapeutic class.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-068** — Prescription-required flag.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-069** — Drug schedule classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-070** — Controlled medicine classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-071** — HSN code.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-072** — GST classification and rate.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-073** — Barcode.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-074** — SKU.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-075** — GTIN/UPC, where available.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-076** — Product image.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-077** — Storage instructions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-078** — Cold-chain requirement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-079** — Product description.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-080** — Active/inactive status.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-081** — Purchase unit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-082** — Base stock unit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-083** — Sale unit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-084** — Pack size.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-085** — Units per strip.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-086** — Strips per box.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-087** — Units per carton.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-088** — Loose tablet sale.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-089** — Loose capsule sale.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-090** — Unit conversion.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-091** — Purchase and sales conversion validation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-092** — Pack-level and unit-level pricing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-093** — Free goods and scheme quantities.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-094** — Conversion history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-095** — Purchase price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-096** — PTR.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-097** — PTS.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-098** — MRP.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-099** — Selling price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-100** — Maximum permitted retail price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-101** — Wholesale price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-102** — Retail price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-103** — Customer-category pricing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-104** — Distributor pricing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-105** — Discount rules.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-106** — GST rate.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-107** — HSN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-108** — Tax-inclusive or tax-exclusive price configuration.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-109** — Price effective date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-110** — Historical purchase and selling prices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-111** — Margin calculation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-112** — Price change approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-113** — Schedule H/H1/X classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-114** — Prescription-required status.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-115** — Restricted sale flag.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-116** — Pharmacist supervision requirement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-117** — Patient/prescriber information requirements.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-118** — Batch tracking requirement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-119** — Expiry tracking requirement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-120** — Recall flag.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-121** — Quarantine flag.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-122** — Cold-chain flag.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-123** — Controlled-stock register requirement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-124** — Bulk medicine import from Excel.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-125** — Bulk update of prices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-126** — Bulk update of GST and HSN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-127** — Barcode label generation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-128** — Duplicate medicine detection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-129** — Duplicate barcode detection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-130** — Manufacturer import.    - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-131** — Category import.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-132** — Product merge with audit history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-133** — Product deactivation without deleting historical transactions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 3. Supplier management and procurement

- [ ] **F-134** — Supplier name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-135** — Legal business name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-136** — Address.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-137** — Contact person.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-138** — Mobile and email.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-139** — GSTIN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-140** — PAN, where collected and applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-141** — Drug sale licence number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-142** — Licence type.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-143** — Licence validity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-144** — Supplier category.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-145** — Supplier bank account.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-146** — Payment terms.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-147** — Credit period.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-148** — Credit limit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-149** — Opening balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-150** — Supplier status.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-151** — Supplier documents.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-152** — Supplier product catalogue.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-153** — Supplier-specific medicine rates.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-154** — Supplier rate history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-155** — Supplier performance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-156** — Medicine requirement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-157** — Current available stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-158** — Minimum stock level.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-159** — Reorder quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-160** — Expected demand.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-161** — Preferred supplier.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-162** — Requested quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-163** — Requesting branch.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-164** — Requested by.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-165** — Approval status.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-166** — Requisition history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-167** — Purchase order number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-168** — Supplier.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-169** — Order date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-170** — Expected delivery date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-171** — Medicine lines.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-172** — Batch requirements, where known.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-173** — Quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-174** — Free quantity expectations.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-175** — PTR/PTS.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-176** — Discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-177** — Scheme.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-178** — GST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-179** — Expected total.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-180** — Terms and conditions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-181** — Purchase order approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-182** — Partial order receipt.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-183** — Outstanding order quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-184** — Purchase order cancellation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-185** — Purchase order amendment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-186** — Purchase order history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-187** — Select purchase order.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-188** — Receive full or partial quantities.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-189** — Scan barcode.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-190** — Capture batch number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-191** — Capture manufacturing date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-192** — Capture expiry date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-193** — Capture MRP.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-194** — Capture received quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-195** — Capture free quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-196** — Record damaged quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-197** — Record short quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-198** — Record excess quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-199** — Record wrong medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-200** — Record rejected quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-201** — Record cold-chain condition.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-202** — Record supplier delivery document.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-203** — Attach photographs.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-204** — Inspection and acceptance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-205** — GRN approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-206** — Post accepted quantity into inventory.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-207** — Supplier invoice number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-208** — Invoice date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-209** — Supplier GSTIN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-210** — Supplier drug licence information.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-211** — Invoice upload.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-212** — PDF/JPEG/image upload.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-213** — OCR extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-214** — Medicine matching.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-215** — Batch extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-216** — Quantity extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-217** — Rate extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-218** — Discount extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-219** — Scheme extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-220** — GST extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-221** — HSN extraction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-222** — Invoice total validation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-223** — GRN matching.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-224** — Purchase order matching.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-225** — Duplicate invoice detection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-226** — Tax calculation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-227** — Freight and additional charges.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-228** — Other landed-cost charges.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-229** — Invoice posting.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-230** — Invoice cancellation with authorization.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-231** — Buy X get Y free.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-232** — Percentage discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-233** — Fixed discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-234** — Free quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-235** — Scheme amount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-236** — Manufacturer promotion.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-237** — Distributor promotion.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-238** — Bonus stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-239** — Purchase price variance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-240** — Landed cost.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-241** — Purchase margin.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-242** — Effective cost per unit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-243** — Supplier-wise price comparison.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-244** — Scheme profitability analysis.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-245** — Full payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-246** — Partial payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-247** — Multiple invoice payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-248** — Advance payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-249** — Unallocated payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-250** — Payment allocation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-251** — Cash payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-252** — Bank payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-253** — UPI payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-254** — NEFT/RTGS/IMPS reference.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-255** — Cheque payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-256** — Payment voucher.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-257** — Payment approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-258** — Payment cancellation/reversal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-259** — Supplier outstanding calculation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-260** — Payment ageing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 4. Supplier returns and purchase credit notes

- [ ] **F-261** — Near expiry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-262** — Expired medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-263** — Damaged medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-264** — Recalled medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-265** — Wrong medicine supplied.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-266** — Excess quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-267** — Wrong batch.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-268** — Wrong MRP.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-269** — Incorrect price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-270** — Quality issue.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-271** — Manufacturer/distributor recall.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-272** — Other approved reason.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-273** — Select supplier.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-274** — Select original purchase invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-275** — Select original GRN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-276** — Select medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-277** — Select original batch.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-278** — Show original purchase quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-279** — Show free quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-280** — Show previous returned quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-281** — Show current stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-282** — Enter return quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-283** — Calculate return value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-284** — Calculate tax reversal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-285** — Record reason.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-286** — Upload return evidence.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-287** — Approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-288** — Create return document.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-289** — Create supplier debit/credit-note tracking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-290** — Print return document.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-291** — Record supplier acknowledgement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-292** — Supplier-wise return register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-293** — Medicine-wise return report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-294** — Batch-wise return report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-295** — Return reason report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-296** — Pending supplier credit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-297** — Pending replacements.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-298** — Supplier return reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-299** — GST adjustment report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 5. Retail billing and POS

- [ ] **F-300** — Search by medicine name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-301** — Search by generic name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-302** — Search by barcode.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-303** — Search by SKU.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-304** — Search by manufacturer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-305** — Scan barcode continuously.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-306** — Auto-suggest medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-307** — Batch selection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-308** — FEFO selection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-309** — Show batch expiry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-310** — Show available quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-311** — Show MRP.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-312** — Show selling price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-313** — Show purchase rate to authorized staff.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-314** — Quantity selection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-315** — Loose quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-316** — Pack conversion.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-317** — Discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-318** — GST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-319** — Line total.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-320** — Invoice subtotal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-321** — Invoice discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-322** — Taxable amount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-323** — CGST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-324** — SGST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-325** — IGST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-326** — Round-off.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-327** — Final bill amount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-328** — Walk-in customer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-329** — Registered customer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-330** — Customer search.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-331** — Customer GSTIN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-332** — Customer address.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-333** — Customer phone.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-334** — Customer credit limit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-335** — Customer category.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-336** — Customer discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-337** — Customer previous purchase history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-338** — Customer outstanding balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-339** — Patient name, where required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-340** — Doctor/prescriber details, where required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-341** — Prescription image upload.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-342** — Prescription number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-343** — Doctor name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-344** — Doctor registration details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-345** — Patient name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-346** — Prescription date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-347** — Medicine and dosage details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-348** — Refill tracking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-349** — Prescription verification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-350** — Pharmacist approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-351** — Prescription retention and retrieval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-352** — Prescription-to-sale link.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-353** — Cash.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-354** — UPI.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-355** — Debit card.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-356** — Credit card.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-357** — Bank transfer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-358** — NEFT/RTGS.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-359** — Wallet, if offered.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-360** — Customer credit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-361** — Split payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-362** — Partial payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-363** — Advance adjustment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-364** — Refund.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-365** — Payment reference.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-366** — Settlement tracking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-367** — Save draft.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-368** — Hold bill.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-369** — Resume bill.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-370** — Cancel bill with reason.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-371** — Reprint invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-372** — Email invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-373** — WhatsApp invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-374** — Duplicate invoice protection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-375** — Print thermal receipt.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-376** — Print A4 tax invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-377** — Invoice PDF.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-378** — Credit sale.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.
- [ ] **F-379** — Customer ledger update.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-380** — Cashier shift reference.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-381** — Bill audit history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-382** — Price override approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-383** — Discount override approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-384** — Negative stock prevention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-385** — Duplicate scan protection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-386** — Expired medicine prevention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-387** — Recalled medicine prevention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-388** — Quarantined stock prevention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-389** — Prescription-required medicine warnings.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-390** — High-risk medicine warnings.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-391** — Cash drawer opening.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-392** — Cash drawer closing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-393** — Cash shortage/overage.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-394** — Offline transaction recovery.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-395** — Network failure recovery.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 6. Customer sales returns, refunds and credit notes

- [ ] **F-396** — Return against original invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-397** — Return without original invoice only under an authorized policy.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-398** — Select original batch.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-399** — Select original sale line.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-400** — Return quantity validation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-401** — Partial return.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-402** — Full return.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-403** — Return reason.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-404** — Return inspection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-405** — Return stock quarantine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-406** — Refund cash.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-407** — Refund UPI/card/bank.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-408** — Refund to customer credit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-409** — Credit note generation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-410** — GST adjustment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-411** — Stock restoration after approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-412** — Damaged-return write-off.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-413** — Customer return history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-414** — Refund audit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-415** — Return reports.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 7. Inventory and warehouse management

- [ ] **F-416** — Batch-wise stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-417** — Medicine-wise stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-418** — Branch-wise stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-419** — Warehouse-wise stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-420** — Rack/shelf location.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-421** — Opening stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-422** — Purchase receipt.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-423** — Sales deduction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-424** — Customer returns.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-425** — Supplier returns.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-426** — Transfers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-427** — Adjustments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-428** — Stock blocking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-429** — Stock release.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-430** — Stock disposal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-431** — Expiry tracking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-432** — Recall tracking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-433** — Quarantine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-434** — Stock ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-435** — Medicine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-436** — Manufacturer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-437** — Supplier.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-438** — Supplier licence.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-439** — Supplier invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-440** — GRN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-441** — Batch number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-442** — Manufacturing date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-443** — Expiry date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-444** — Purchase quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-445** — Free quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-446** — Accepted quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-447** — Purchase price.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-448** — MRP.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-449** — GST rate.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-450** — Current quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-451** — Sale history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-452** — Return history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-453** — Recall history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-454** — Disposal history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-455** — Physical stock count.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-456** — Blind stock count.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-457** — System stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-458** — Counted stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-459** — Variance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-460** — Shortage.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-461** — Excess.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-462** — Damage.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-463** — Expiry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-464** — Theft/loss.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-465** — Write-off.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-466** — Adjustment reason.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-467** — Supporting evidence.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-468** — Supervisor approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-469** — Accounting entry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-470** — Adjustment audit trail.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-471** — 30-day expiry alert.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-472** — 60-day expiry alert.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-473** — 90-day expiry alert.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-474** — Configurable expiry windows.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-475** — Expired stock blocking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-476** — Near-expiry stock report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-477** — Supplier return eligibility.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-478** — Batch recall.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-479** — Batch quarantine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-480** — Affected stock identification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-481** — Affected sales identification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-482** — Customer recall notification records.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-483** — Recall completion report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-484** — Reorder level.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-485** — Minimum stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-486** — Maximum stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-487** — Reorder quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-488** — Safety stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-489** — Lead time.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-490** — Average daily consumption.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-491** — Demand forecast.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-492** — Suggested supplier.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-493** — Suggested purchase quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-494** — Purchase requisition creation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-495** — Reorder report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-496** — Purchase cost.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-497** — Landed cost.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-498** — Weighted average cost.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-499** — FIFO valuation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-500** — Cost of goods sold.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-501** — Closing inventory value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-502** — Batch-wise stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-503** — Branch-wise stock value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-504** — Expired inventory value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-505** — Quarantined inventory value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-506** — Damaged inventory value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 8. Complete accounting and finance management

- [ ] **F-507** — Assets.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-508** — Current assets.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-509** — Cash.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-510** — Bank.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-511** — UPI clearing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-512** — Card clearing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-513** — Inventory.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-514** — Customer receivables.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-515** — Supplier advances.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-516** — Liabilities.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-517** — Supplier payables.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-518** — GST payable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-519** — GST input credit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-520** — Customer advances.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-521** — Capital.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-522** — Retained earnings.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-523** — Sales income.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-524** — Sales returns.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-525** — Discounts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-526** — Other income.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-527** — Cost of goods sold.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-528** — Rent.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-529** — Salaries.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-530** — Electricity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-531** — Delivery expenses.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-532** — Bank charges.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-533** — Marketing expenses.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-534** — Other operating expenses.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-535** — Journal register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-536** — General ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-537** — Account ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-538** — Manual journal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-539** — Automatic journal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-540** — Journal approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-541** — Journal reversal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-542** — Journal attachments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-543** — Journal audit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-544** — Period lock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-545** — Opening balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-546** — Closing balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-547** — Account reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-548** — Customer ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-549** — Opening balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-550** — Credit sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-551** — Payments received.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-552** — Payment allocation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-553** — Credit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-554** — Refunds.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-555** — Customer advances.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-556** — Outstanding balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-557** — Ageing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-558** — Customer statement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-559** — Collection reminders.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-560** — Bad-debt/write-off approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-561** — Supplier ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-562** — Opening balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-563** — Purchase invoices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-564** — Supplier payments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-565** — Supplier returns.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-566** — Credit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-567** — Debit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-568** — Advances.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-569** — Unallocated payments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-570** — Outstanding balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-571** — Ageing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-572** — Supplier statement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-573** — Supplier reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-574** — Expense categories.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-575** — Rent.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-576** — Salary.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-577** — Electricity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-578** — Internet.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-579** — Transport.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-580** — Delivery.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-581** — Repairs.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-582** — Office supplies.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-583** — Bank charges.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-584** — Marketing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-585** — Insurance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-586** — Professional fees.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-587** — Other operating costs.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-588** — Expense invoice upload.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-589** — GST input eligibility classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-590** — Approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-591** — Payment recording.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-592** — Expense ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-593** — Expense report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-594** — Opening cash.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-595** — Cash receipt.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-596** — Cash payment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-597** — Cash transfer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-598** — Cash deposit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-599** — Cash withdrawal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-600** — Bank account master.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-601** — Bank statement upload.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-602** — Bank reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-603** — UPI settlement matching.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-604** — Card settlement matching.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-605** — Payment gateway fees.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-606** — Failed transactions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-607** — Reversed transactions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-608** — Closing balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-609** — Cash denomination count.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-610** — Cash shortage/overage.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-611** — Bank reconciliation report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-612** — Trial balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-613** — Profit & Loss.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-614** — Balance sheet.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-615** — Cash flow.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-616** — General ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-617** — Debtors ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-618** — Creditors ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-619** — Inventory control account.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-620** — GST control accounts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-621** — Expense ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-622** — Fixed assets, if required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-623** — Depreciation, if required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-624** — Financial year closing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 9. GST compliance and tax management

- [ ] **F-625** — GSTIN by registration.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-626** — State and place of business.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.
- [ ] **F-627** — GST registration type.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-628** — Composition/regular status, as applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-629** — Taxable supply classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-630** — Exempt supply classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-631** — Nil-rated supply classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-632** — Non-GST supply classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-633** — HSN mapping.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-634** — GST rate master.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-635** — Effective dates for tax rates.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-636** — CGST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-637** — SGST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-638** — IGST.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-639** — Cess, where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-640** — Reverse charge configuration.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-641** — Place of supply.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-642** — Interstate/intrastate classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-643** — Supplier legal name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-644** — Supplier address.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-645** — Supplier GSTIN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-646** — Consecutive invoice number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-647** — Invoice date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-648** — Recipient name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-649** — Recipient GSTIN, if registered.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-650** — Recipient address and state details where required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-651** — HSN.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-652** — Description.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-653** — Quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-654** — Unit of measurement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-655** — Total value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-656** — Taxable value.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-657** — Discount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-658** — GST rate.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-659** — CGST/SGST/IGST amount.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-660** — Place of supply.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-661** — Delivery address, where required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-662** — Reverse charge indicator, where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-663** — Authorized signature/digital signature as required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-664** — GSTR-1 sales register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-665** — GSTR-1 B2B supplies.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-666** — GSTR-1 B2C supplies.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-667** — Credit/debit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-668** — Amendments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-669** — HSN summary.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-670** — GSTR-3B working.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-671** — Output tax liability.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-672** — Input tax credit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-673** — ITC reversals.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-674** — Eligible and ineligible ITC.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-675** — GSTR-2B import.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-676** — GSTR-2B reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-677** — Supplier invoice mismatch.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-678** — Missing supplier invoices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-679** — Duplicate ITC claims.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-680** — GST payment register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-681** — GST liability reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-682** — GST return filing status.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-683** — E-invoice applicability assessment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-684** — IRN generation, where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-685** — Acknowledgement number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-686** — Signed QR code.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-687** — Cancellation tracking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-688** — IRN status.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-689** — E-way bill generation, where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-690** — Transporter details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-691** — Vehicle number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-692** — Dispatch and delivery details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-693** — E-way bill validity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-694** — E-invoice/e-way bill reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-695** — GST rate change effective date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-696** — HSN validation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-697** — Tax rounding.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-698** — Credit note/debit note linkage.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-699** — Duplicate invoice detection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-700** — GSTR-1 versus sales register reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-701** — GSTR-2B versus purchase register reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-702** — GSTR-3B versus books reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-703** — GST payable versus ledger reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-704** — Return filing evidence.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-705** — Tax-period locking.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 10. Government of India pharmacy and drug regulatory compliance

- [ ] **F-706** — Retail drug licence details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-707** — Wholesale drug licence details, if applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-708** — Applicable licence forms and categories.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-709** — Licensed premises details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-710** — Licence validity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-711** — Renewal reminders.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-712** — Registered pharmacist name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-713** — Pharmacy council registration.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-714** — Registration validity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-715** — Pharmacist shift/attendance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-716** — Pharmacist supervising sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-717** — Authorized person records.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-718** — Licence and registration documents.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-719** — Inspection document repository.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-720** — Drug schedule classification in medicine master.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-721** — Prescription-required flag.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-722** — Prescription capture.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-723** — Prescriber information.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-724** — Patient information.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-725** — Quantity supplied.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-726** — Dispensing pharmacist.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-727** — Prescription verification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-728** — Restricted-sale warnings.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-729** — Separate Schedule H1 register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-730** — Schedule X prescription handling.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-731** — Schedule X duplicate prescription copy retention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-732** — Audit history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-733** — Inspection-ready reports.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-734** — Schedule H1 supplies require a separate register with prescriber name and address, patient name, drug name and quantity supplied; the rule specifies retention for three years.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-735** — Schedule X prescriptions require duplicate-prescription handling, with one copy retained for two years under the relevant rule.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-736** — Other relevant prescription, purchase and sale records have their own requirements and retention periods.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-737** — Supplier drug licence number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-738** — Supplier licence type.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-739** — Supplier licence validity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-740** — Supplier identity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-741** — Purchase date.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-742** — Drug name.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-743** — Quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-744** — Batch number.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-745** — Manufacturer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-746** — Serially numbered purchase bills.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-747** — Chronological purchase register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-748** — Inspection-ready purchase records.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-749** — Cold-chain medicine classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-750** — Refrigerator-required stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-751** — Storage condition.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-752** — Temperature log.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-753** — Temperature excursion alert.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-754** — Quarantine after temperature excursion.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-755** — Expiry control.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-756** — Storage inspection record.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-757** — Equipment maintenance log.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-758** — Pharmacist-supervised dispensing records.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-759** — Restricted medicine classification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-760** — Additional authorization/permission details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-761** — Prescription and prescriber details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-762** — Purchase and receipt records.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-763** — Dispensing records.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-764** — Stock balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-765** — Separate controlled-stock register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-766** — Authorized-user restrictions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-767** — Exception reporting.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-768** — Inspection-ready export.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-769** — Secure retention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-770** — Batch recall.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-771** — Manufacturer recall notice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-772** — Supplier recall notice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-773** — Affected batch identification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-774** — Affected branch identification.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-775** — Stop-sale control.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-776** — Quarantine.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-777** — Return/disposal record.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-778** — Customer traceability where available.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-779** — Recall acknowledgement.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-780** — Recall closure report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-781** — Manufacturer/packer/importer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-782** — Product identity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-783** — Net quantity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-784** — Pack size.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-785** — MRP inclusive of taxes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-786** — Country of origin where required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-787** — Manufacturing/packing/import details where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-788** — Consumer-care information.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-789** — Unit sale price where applicable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 11. Government tax, accounts and record-retention controls

- [ ] **F-790** — Purchase register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-791** — Sales register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-792** — Stock register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-793** — Tax invoices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-794** — Bills of supply.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-795** — Debit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-796** — Credit notes.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-797** — Delivery challans.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-798** — Payment vouchers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-799** — Receipt vouchers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-800** — Refund vouchers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-801** — Input tax credit register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-802** — Output tax register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-803** — Supplier and customer details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-804** — Storage location details.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-805** — Stock losses, destruction and write-offs.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-806** — Advances received and paid.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-807** — Tax collected and paid.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-808** — Configurable retention rules.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-809** — Legal hold.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-810** — No permanent deletion of posted invoices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-811** — Document retrieval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-812** — Inspection export.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-813** — Data backup.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-814** — Backup restoration.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-815** — Archived financial years.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-816** — Retention policy per record category.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 12. Privacy, cybersecurity and data protection

- [ ] **F-817** — Super Admin.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-818** — Branch Admin.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-819** — Pharmacist.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-820** — Cashier.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-821** — Inventory Manager.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-822** — Purchase Manager.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-823** — Accountant.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-824** — Store Manager.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-825** — Delivery Executive.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-826** — Auditor/read-only user.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-827** — Page-level permissions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-828** — API-level permissions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-829** — Branch-level permissions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-830** — VIEW and OPERATE permissions.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-831** — Price override permission.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-832** — Discount override permission.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-833** — Purchase approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-834** — Return approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-835** — Stock adjustment approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-836** — Accounting journal approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-837** — Financial report access.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-838** — Audit log access.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-839** — Secure login.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-840** — Password hashing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-841** — Multi-factor authentication option.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-842** — Password reset.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-843** — Session expiry.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-844** — Session revocation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-845** — Login throttling.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-846** — CSRF protection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-847** — Secure cookies.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-848** — HTTPS.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-849** — Encryption in transit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-850** — Encryption for sensitive stored information where appropriate.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-851** — Secret management.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-852** — Backup encryption.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-853** — Database least privilege.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-854** — Branch isolation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-855** — Audit logging.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-856** — Failed-login monitoring.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-857** — Security alerting.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-858** — Privacy notice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-859** — Purpose-specific data collection.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-860** — Consent records where required.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-861** — Data minimization.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-862** — Customer data correction.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-863** — Access and grievance workflows.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-864** — Data retention.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-865** — Secure deletion when legally permissible.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-866** — Data breach response.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-867** — Access logging.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-868** — Processor/vendor controls.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-869** — Data export and portability where required by applicable law.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 13. Reports and analytics

- [ ] **F-870** — Daily sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-871** — Monthly sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-872** — Annual sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-873** — Medicine-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-874** — Category-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.
- [ ] **F-875** — Manufacturer-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-876** — Batch-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-877** — Branch-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-878** — Cashier-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-879** — Pharmacist-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-880** — Customer-wise sales.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-881** — Discount report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-882** — Cancelled bill report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-883** — Sales return report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-884** — Refund report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-885** — Payment-mode report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-886** — Credit sales report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-887** — Purchase register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-888** — Supplier-wise purchase.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-889** — Medicine-wise purchase.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-890** — Batch-wise purchase.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-891** — Purchase rate comparison.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-892** — Free goods report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-893** — Scheme report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-894** — Purchase return report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-895** — GRN report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-896** — Pending purchase order report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-897** — Supplier payment report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-898** — Purchase variance report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-899** — Current stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-900** — Batch stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-901** — Stock ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-902** — Expiry report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-903** — Expired stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-904** — Near-expiry stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-905** — Blocked stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-906** — Quarantined stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-907** — Recall stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-908** — Reorder report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-909** — Stock valuation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-910** — Inventory ageing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-911** — Non-moving stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-912** — Fast-moving stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-913** — Slow-moving stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-914** — Dead stock.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-915** — Stock adjustment.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-916** — Stock reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-917** — Stock write-off.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-918** — Stock transfer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-919** — Trial balance.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-920** — General ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-921** — Cash book.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-922** — Bank book.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-923** — Journal register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-924** — Customer ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-925** — Supplier ledger.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-926** — Receivable ageing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-927** — Payable ageing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-928** — Expense report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-929** — Income report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-930** — Profit & Loss.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-931** — Balance sheet.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-932** — Cash flow.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-933** — Gross profit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-934** — Net profit.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-935** — Product-wise margin.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-936** — Branch-wise profitability.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-937** — Payment reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-938** — Bank reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-939** — GST sales register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-940** — GST purchase register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-941** — GSTR-1 working.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-942** — GSTR-3B working.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-943** — GSTR-2B reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-944** — ITC register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-945** — ITC reversal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-946** — HSN summary.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-947** — Tax rate summary.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-948** — Credit/debit note register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-949** — GST payable.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-950** — GST paid.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-951** — GST reconciliation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-952** — User activity.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-953** — Login history.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-954** — Invoice cancellations.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-955** — Price overrides.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-956** — Discount overrides.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-957** — Stock adjustments.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-958** — Expired medicine disposal.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-959** — Restricted medicine register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-960** — Schedule H1 register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-961** — Schedule X prescription register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-962** — Supplier licence register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-963** — Drug licence register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-964** — Pharmacist register.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-965** — Inspection export.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-966** — Record retention report.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 14. Multi-branch, warehouse and franchise management

- [ ] **F-967** — Multiple branches.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-968** — Multiple GST registrations.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-969** — Branch-specific invoices.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-970** — Branch-specific inventory.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-971** — Branch-wise suppliers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-972** — Branch-wise customers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-973** — Branch-specific pricing.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-974** — Branch-to-branch stock transfers.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-975** — Inter-branch accounting.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-976** — Branch-wise tax reports.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-977** — Branch-wise Profit & Loss.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-978** — Central purchase.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-979** — Central inventory.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-980** — Branch-level approval.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-981** — Central management dashboard.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-982** — Branch-specific users.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-983** — Branch-specific audit trail.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-984** — Central backup and reporting.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 15. Operational, hardware and deployment features

- [ ] **F-985** — Barcode scanner.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-986** — Thermal printer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-987** — A4 printer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-988** — Cash drawer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-989** — Weighing scale where relevant.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-990** — UPS/power recovery.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-991** — Label printer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-992** — Customer display.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-993** — QR-code payment display.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-994** — Email invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-995** — WhatsApp invoice.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-996** — SMS alerts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-997** — Customer payment reminders.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-998** — Expiry alerts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-999** — Supplier payment reminders.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1000** — Internal approval notifications.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1001** — Password recovery.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1002** — Backup alerts.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1003** — Windows installer.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1004** — Main server installation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1005** — Workstation installation.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1006** — Local PostgreSQL.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1007** — Protected file storage.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1008** — Offline/local mode.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1009** — Optional remote access.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1010** — HTTPS.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1011** — Automatic service start.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1012** — Backup scheduling.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1013** — Restore procedure.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1014** — Application logs.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1015** — Health monitoring.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1016** — Version upgrades.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1017** — Database migration controls.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1018** — Recovery after power failure.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1019** — Recovery after internet interruption.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

- [ ] **F-1020** — Multiple workstation support.  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to UI, API, DB entity, permission, audit event, dependency and end-to-end acceptance test.

### 16. Master compliance matrix for an Indian pharmacy

- [ ] **F-1021** — Maintain drug licence and sale-control records  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1022** — Maintain prescription, purchase, sale, storage and inspection records  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1023** — Support restricted-medicine and prescription controls  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1024** — Maintain pharmacy storage and equipment compliance evidence  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1025** — Support special controlled-substance permissions and records where applicable  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1026** — Maintain tax invoices, stock, accounts, returns and records  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1027** — Support interstate tax and place-of-supply treatment  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1028** — Enforce invoice numbering and mandatory invoice fields  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1029** — Link adjustment documents to original transactions  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1030** — Generate and track only when applicable  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1031** — Preserve packaged commodity information and MRP controls  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1032** — Capture applicable package declarations  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1033** — Support personal data protection and user-rights workflows as provisions commence  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1034** — Support applicable notice, consent, security and operational controls  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1035** — Support accounting records, supporting documents and tax reporting  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1036** — Support corporate books, financial statements and retention where applicable  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1037** — Track pharmacist and premises/licence requirements applicable to the state  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1038** — Support employee and establishment records where applicable  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1039** — Support waste documentation where pharmacy activities fall within scope  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

### 17. Final acceptance checklist

- [ ] **F-1040** — Medicine, generic, brand, manufacturer and category master  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1041** — Barcode, SKU, HSN and GST mapping  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1042** — Pack, strip and loose-unit conversion  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1043** — MRP, PTR, PTS and price history  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1044** — Drug schedule and prescription flags  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1045** — Fast barcode and medicine search  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1046** — FEFO batch selection  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1047** — Tax invoice and bill of supply  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1048** — Split payments and customer credit  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1049** — Bill hold, cancel, reprint and recovery  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1050** — Customer return, refund and credit note  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1051** — Supplier master and licence tracking  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1052** — Purchase requisition and purchase order  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1053** — GRN and partial receipt  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1054** — Bulk purchase, free goods and schemes  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1055** — Invoice OCR and review  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1056** — Supplier payments and allocations  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1057** — Supplier returns and credit-note settlement  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1058** — Batch traceability from receipt to sale  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1059** — Expiry, recall and quarantine controls  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1060** — Stock transfers and adjustments  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1061** — Physical stock count and approval  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1062** — Stock valuation and COGS  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1063** — Reorder and non-moving stock  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1064** — Automatic double-entry posting  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1065** — General ledger and trial balance  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1066** — Customer and supplier subledgers  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1067** — Expense management  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1068** — Cash and bank books  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1069** — Bank, UPI and card reconciliation  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1070** — Profit & Loss, balance sheet and cash flow  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1071** — GST invoice and credit/debit note compliance  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1072** — GSTR-1 working and reconciliation  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1073** — GSTR-3B working  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1074** — GSTR-2B and ITC reconciliation  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1075** — HSN and GST registers  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1076** — E-invoice/e-way bill where applicable  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1077** — Drug purchase and prescription registers  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1078** — Required record retention and inspection export  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1079** — Role and branch-level authorization  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1080** — Audit trail and approval workflows  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1081** — DPDP privacy and security controls  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1082** — Backups and tested restore  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1083** — Windows installation and workstation support  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1084** — HTTPS and real email testing  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

- [ ] **F-1085** — Production browser and database verification  
  - Decision: [ ] Approved [ ] Deferred [ ] Rejected  | Build: [ ] Not started [ ] In progress [ ] Complete  | Acceptance: [ ] Passed
  - Evidence / PR / commit: ____________________  | Notes: Map to API, database, permission, audit event and end-to-end evidence.

## 3. Delivery sequence and control

1. Confirm and lock the baseline requirements with the product owner.
2. Audit the selected feature against current source; identify reuse and gaps before coding.
3. Submit a scoped PR proposal with Feature IDs, exact files, code approach, API/DB impact, exclusions, risks and validation plan.
4. Implement only the approved scope; preserve existing functionality and page ownership.
5. Run backend, PostgreSQL integration, API contract, browser, authorization, branch-isolation and regression tests as applicable.
6. Update this document and attach evidence in the same PR.
7. Obtain user review and explicit merge approval.
8. Mark the Feature ID Complete only after end-to-end acceptance; then select the next feature.

## 4. Baseline interpretation

- The feature register includes 1,085 rows including detailed acceptance/checklist entries; this is not a claim of 1,085 wholly independent modules.
- API catalogue rows must retain their Existing vs Proposed status. Proposed endpoints are not implemented APIs.
- Current audit statements are source-level observations only. Do not claim runtime, live Gmail, HTTPS, populated-database compatibility or production verification without corresponding evidence.
- Regulatory requirements are conditional on the actual state, licence, business model, GST registration and medicines handled; obtain appropriate professional/regulatory review.