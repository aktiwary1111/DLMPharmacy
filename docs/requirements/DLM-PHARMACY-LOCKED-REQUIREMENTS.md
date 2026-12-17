# DLM Pharmacy — Locked Requirements & Feature Completion Checklist

**Status:** Proposed baseline. Product-owner approval is required to freeze this scope.
**Purpose:** Keep delivery focused on the agreed DLM Pharmacy product. Work through the checklist one approved feature at a time; do not add unrelated scope.

## 1. Requirement lock rules

1. This document is the project scope baseline. The 17 product areas below define the planned product boundary.
2. A listed item is not automatically approved for implementation. Record an explicit decision: **Approved**, **Deferred**, or **Rejected**.
3. Implement only the next feature or cohesive slice explicitly selected and approved by the product owner.
4. Do not silently add, remove, reinterpret, split, or combine requirements. Preserve Feature IDs and traceability.
5. Any new requirement or acceptance-criteria change needs a written change request: reason, user impact, scope, dependencies, UI/API/database/security effects, risks, estimate, and explicit approval.
6. Complete a feature end-to-end before moving to the next: UI, API, database, permissions, branch scope, audit, tests, documentation, and acceptance evidence.
7. Keep deferred/rejected requirements visible with rationale. Never mark a requirement complete because a screen exists or a unit test passes.
8. Every PR must identify the Feature IDs covered, exclusions, exact impacted files, API/DB changes, security implications, test plan, and evidence.
9. Do not merge without explicit user approval.
10. Never reset, drop, truncate, seed, or migrate the user's populated PostgreSQL database without explicit approval. Use disposable synthetic databases for destructive tests.
11. Preserve existing DLM Pharmacy UI and functionality. Every page owns its JS, CSS, rendering, state, events, validation, and API interactions; pages must not call another page's internal functions.
12. Keep the canonical master feature register, API catalogue, architecture, DB model, and release gates in sync with code in the same PR.

## 2. Definition of done — mandatory for every feature

- [ ] Product-owner decision recorded as Approved.
- [ ] Scope, exclusions, dependencies, and acceptance criteria confirmed.
- [ ] Current source audited; reuse and gaps identified before implementation.
- [ ] UI behaviour implemented and browser-validated.
- [ ] API request, response, error, permission, and versioning contracts documented and tested.
- [ ] Database entities, constraints, indexes, transaction boundaries, and migration/rollback impact reviewed.
- [ ] Business and branch authorization enforced; negative cross-branch tests pass.
- [ ] Required audit events exist; sensitive data is redacted.
- [ ] Stock, tax, payment, accounting, and ledger effects reconcile where applicable.
- [ ] Unit, integration, contract, and browser tests pass as applicable.
- [ ] Existing workflows and regression tests pass.
- [ ] Documentation updated in the same PR.
- [ ] Evidence, commit SHA, PR number, and test results recorded.
- [ ] User acceptance obtained. Only then mark Complete and start the next feature.

## 3. Complete product feature checklist

Each checkbox is a scope-tracking item. Break down implementation into the individual requirements and acceptance criteria in the detailed feature register. Do not mark an area complete until all applicable child requirements pass the definition-of-done gates.

### 1. Dashboard & business overview
- [ ] Sales dashboard: gross/net sales, sales excluding GST, returns/refunds, discounts, payment-mode collections.
- [ ] Purchase, stock, expiry, reorder, margin, cash/bank, receivable/payable and profitability summaries.
- [ ] Date, branch, user and business filters with permission-aware drill-down.
- [ ] Dashboard totals reconcile to source transactions and ledgers.

### 2. Medicine master & product catalogue
- [ ] Brand/generic, salt, strength, dosage form, manufacturer, category and pack configuration.
- [ ] HSN/GST, barcode, MRP, PTR/PTS, unit/pack conversions and effective-dated pricing.
- [ ] Duplicate detection, search, import/export, activation and change history.
- [ ] Medicine master ownership and cross-branch visibility rules approved.

### 3. Supplier management & procurement
- [ ] Supplier master, contacts, GST/licence details, terms and opening balances.
- [ ] Purchase requisitions/orders, approvals, partial receipts and goods-receipt notes.
- [ ] Batch/expiry/quantity/rate/tax capture, invoice attachment and OCR-assisted review.
- [ ] Supplier invoice matching, payable creation, payments, allocations and ledger reconciliation.

### 4. Supplier returns & purchase credit notes
- [ ] Return against eligible supplier invoice/GRN and batch-level quantities.
- [ ] Expired, damaged, recalled and other return reasons with approvals.
- [ ] Stock reversal, supplier credit note, payable adjustment and settlement tracking.
- [ ] Prevent over-return and preserve immutable transaction history.

### 5. Retail billing & POS
- [ ] Walk-in and registered-customer billing; medicine/barcode search.
- [ ] Batch selection using FEFO, stock availability, price and expiry controls.
- [ ] Discounts, GST, round-off, split cash/UPI/card payments and credit policy.
- [ ] Invoice print/PDF, reprint, cancellation controls, cashier shifts and idempotency.
- [ ] Prescription and restricted-drug checks where applicable.

### 6. Customer sales returns, refunds & credit notes
- [ ] Return against original sale with item/batch/quantity validation.
- [ ] Refund to original or approved payment mode; store-credit handling where approved.
- [ ] GST credit-note treatment and accounting/stock reversal.
- [ ] Approval, reason, audit history and prevention of duplicate refunds.

### 7. Inventory & warehouse management
- [ ] Batch-wise stock ledger, FEFO, stock availability and reservation rules.
- [ ] Stock adjustments, counts, write-offs, quarantine, expiry and recall blocks.
- [ ] Inter-branch/warehouse transfers with dispatch and receipt confirmation.
- [ ] Reorder levels, stock alerts, valuation, COGS and reconciliation.
- [ ] Full traceability from purchase/GRN through sale/return/adjustment.

### 8. Accounting & finance
- [ ] Chart of accounts, journal entries, general ledger and trial balance.
- [ ] Automated postings from sales, purchases, returns, payments, expenses and stock events.
- [ ] Cash/bank/UPI/card books, settlement reconciliation and bank reconciliation.
- [ ] Customer receivables, supplier payables, ageing and allocations.
- [ ] Profit & loss, balance sheet, cash flow and audit-ready period close.
- [ ] Posted records corrected through controlled reversal/compensating entries.

### 9. GST compliance & tax management
- [ ] GST registrations, tax configuration, HSN/SAC and effective-dated tax rates.
- [ ] Tax invoices, debit/credit notes, purchase ITC and tax snapshots.
- [ ] GSTR-1, GSTR-3B and GSTR-2B reconciliation workflows.
- [ ] E-invoice/IRN and e-way bill only where legally applicable.
- [ ] GST reports reconcile to sales, purchase, credit-note and ledger data.

### 10. Government of India pharmacy/drug regulatory compliance
- [ ] State/licence profile, registered pharmacist and licence validity tracking.
- [ ] Prescription capture and restricted schedule controls (including H, H1, X and NDPS where applicable).
- [ ] Batch traceability, expiry/recall controls and required registers.
- [ ] Inspection-ready records and exports with access/audit controls.
- [ ] Applicability reviewed against state, licence, business model and medicines handled.

### 11. Tax, accounts & record-retention controls
- [ ] Retention schedule for invoices, prescriptions, purchase/sales/stock records and audit logs.
- [ ] Legal holds, archival, export and controlled disposal workflows.
- [ ] Period locking, tax evidence and immutable posted financial records.
- [ ] Retention rules reviewed by qualified tax/legal/regulatory professionals.

### 12. Privacy, cybersecurity & data protection
- [ ] Authentication, session rotation/expiry, password reset and account recovery.
- [ ] Role/permission model, least privilege, branch switching and access revocation.
- [ ] CSRF, secure cookies, HTTPS, input validation, rate limiting and secret handling.
- [ ] Privacy notices, purpose limitation, access/correction/deletion workflows where applicable.
- [ ] Append-only audit, sensitive-read/export logging, redaction, backup and restore tests.

### 13. Reports & analytics
- [ ] Sales, purchase, returns, discounts, tax and payment reports.
- [ ] Stock, batch, expiry, reorder, valuation, write-off and reconciliation reports.
- [ ] Supplier/customer ledgers, receivables/payables ageing and staff performance.
- [ ] Trial balance, P&L, balance sheet, cash flow, expenses and margin reports.
- [ ] Export permissions, filters, report audit trail and reconciliation to source records.

### 14. Multi-branch, warehouse & franchise management
- [ ] Business and branch onboarding, configuration and membership.
- [ ] Branch-scoped employees, roles, stock, sales, purchases, cash and reports.
- [ ] Explicit GLOBAL / BUSINESS_SHARED / BRANCH_OWNED data classification.
- [ ] Authenticated branch context, service authorization and PostgreSQL RLS.
- [ ] Cross-branch read/write denial tests for every branch-owned domain.
- [ ] Inter-branch transfer, consolidated reporting and controlled branch switching.

### 15. Operational, hardware & deployment features
- [ ] OFFLINE/Local, ONLINE/Remote and BOTH modes; BOTH is default on fresh install.
- [ ] Main Server installs backend, PostgreSQL (if selected) and protected document storage.
- [ ] Workstation installs client only and connects to configured Main Server.
- [ ] Local POS remains usable when internet/tunnel is unavailable.
- [ ] Optional remote HTTPS/tunnel starts independently; tunnel failure never stops local POS.
- [ ] Printer, barcode scanner, cash drawer and supported POS hardware workflows.
- [ ] Installer, service startup/shutdown, logs, backup/restore, upgrade and rollback.
- [ ] Gmail SMTP/password reset verified without exposing credentials.

### 16. Indian pharmacy master compliance matrix
- [ ] State, licence, GST, entity and medicine-category applicability matrix maintained.
- [ ] Schedule-specific controls and record obligations reviewed and approved.
- [ ] GST/ITC/e-invoice/e-way bill applicability validated.
- [ ] Legal Metrology, privacy, tax and retention obligations reviewed where applicable.
- [ ] No legal-compliance claim without current official-source and professional sign-off.

### 17. Final acceptance & release
- [ ] All approved Feature IDs complete with evidence; deferred items explicitly listed.
- [ ] Latest required CI checks pass on the exact release commit.
- [ ] PostgreSQL integration, RLS, API contract and browser/auth/security suites pass.
- [ ] Backup/restore and upgrade/rollback preserve existing business data.
- [ ] Windows Main Server and Workstation installation/upgrade acceptance passes.
- [ ] OFFLINE and BOTH modes tested with tunnel available and unavailable.
- [ ] Remote HTTPS tested from a separate network when remote access is in scope.
- [ ] SMTP delivery and full password-reset/session-revocation journey verified.
- [ ] Pharmacy, GST, tax and privacy applicability sign-offs recorded.
- [ ] PR review completed and explicit user merge approval received.

## 4. Technical architecture and data rules

- Recommended initial architecture: modular monolith, Spring Boot backend, PostgreSQL system of record, independent page-owned frontend, protected document storage. Do not split into microservices without an approved architecture change.
- Every tenant-owned record must have business ownership. Branch-owned transactions and facts must have branch ownership or an explicitly documented parent ownership path.
- Classify data as GLOBAL, BUSINESS_SHARED, or BRANCH_OWNED; do not mechanically add branch_id to genuinely global reference data.
- Derive active business/branch context from authenticated identity and validated membership. A client-provided branch is a selection request, not authorization.
- Enforce authorization in service logic and PostgreSQL RLS using a non-owner application DB role and transaction-local context. Missing context must fail closed.
- Audit meaningful mutations, sensitive reads, exports, failed authorization, authentication/security events, configuration changes, approvals and background jobs. Include actor, business, branch, action, entity, timestamp, outcome, correlation ID, source and reason; redact secrets/PII as appropriate.
- Use transactions, idempotency keys, concurrency controls, constraints and decimal-safe money. Posted financial/inventory records are corrected through compensating transactions, not silent overwrites.
- Map every API to permission, business/branch scope, service transaction, tables, ledger effects, audit events, idempotency, request/response/error contract and automated tests.
- Generate PDFs on demand unless a specific approved requirement requires retained copies. Store business transactions in PostgreSQL and documents in protected file storage.

## 5. API and database documentation rules

- The API catalogue must clearly label **Existing**, **Proposed**, **Deprecated** and **Verified**. A proposed endpoint is not an implemented endpoint.
- Any endpoint, schema, migration, RLS, permission, audit event or deployment change updates this document and tests in the same PR.
- Database migrations must be forward/reversible where practical, tested on disposable synthetic data, and must not reset or overwrite populated user data.
- Keep API request/response/error schemas, authorization scope, idempotency, transaction effects and audit mapping traceable to Feature IDs.

## 6. Delivery workflow — one feature at a time

1. Select the next approved Feature ID.
2. Audit current code, tests, routes, schema and runtime use for that feature.
3. Submit a formal PR proposal: scope, exact files, design, snippets where useful, API/DB impact, exclusions, dependencies, risk and validation plan.
4. Wait for user approval before implementation if the proposal changes product behaviour or data.
5. Implement only approved scope; preserve existing flows.
6. Run the agreed tests and browser validation; capture evidence.
7. Update feature status and this document in the same PR.
8. Present results for user review. Do not merge until the user explicitly approves.
9. Mark complete only after acceptance, then move to the next approved Feature ID.

## 7. Feature status template

Copy this block for each Feature ID being worked:

- Feature ID:
- Requirement:
- Decision: Pending / Approved / Deferred / Rejected
- Implementation: Not started / In progress / Blocked / Complete
- Acceptance: Not run / Passed / Failed
- Dependencies:
- UI files:
- API contract:
- Database entities/migrations:
- Permissions and business/branch scope:
- Audit events:
- Tests and evidence:
- PR / commit:
- Product-owner acceptance:
- Notes / change request:

## 8. Audit and regulatory limitations

A source audit is not proof of runtime behaviour. Browser, laptop, live SMTP, external HTTPS, populated-database compatibility, backup/restore and production acceptance require explicit evidence. Indian pharmacy, GST, privacy, Legal Metrology, tax-retention and state-specific requirements depend on the actual business profile and must be reviewed against current official requirements and qualified professionals.


## 9. Approved PR468 implementation slice — WP1 (F-058–F-080) and F-080A

**Feature-ID correction (18 December 2026):** F-134 remains reserved for **Supplier name** in the canonical master feature register. Medicine Substitute & Alternative Mapping is tracked as **F-080A**, an extension adjacent to the medicine catalogue range. This correction changes traceability only; it does not alter the approved functional scope.

**Decision:** Approved by product owner for implementation in PR468.  
**Implementation status:** In progress; do not mark complete until disposable-DB integration tests, browser tests and real-environment acceptance pass.

### WP1 — Medicine family, variant and catalogue (F-058–F-080)

- [ ] F-058 Medicine name — verify and retain.
- [ ] F-059 Generic name — verify and retain.
- [ ] F-060 Brand name — verify and retain.
- [ ] F-061 Active ingredients / composition — normalized active-ingredient signature; preserve ingredient rows.
- [ ] F-062 Strength — normalized strength reference master; preserve display text.
- [ ] F-063 Dosage form — normalized dosage-form reference master; preserve display text.
- [ ] F-064 Manufacturer — retain manufacturer master and family identity.
- [ ] F-065 Marketer — retain.
- [ ] F-066 Category/subcategory — retain current category data; hierarchy remains separately scoped.
- [ ] F-067 Therapeutic class — retain.
- [ ] F-068 Prescription-required flag — retain.
- [ ] F-069 Drug schedule — retain.
- [ ] F-070 Controlled-medicine flag — retain.
- [ ] F-071 HSN — retain.
- [ ] F-072 GST classification — retain existing transaction safeguards.
- [ ] F-073 Barcode — retain identifier validation and uniqueness.
- [ ] F-074 SKU — each independently stocked variant retains its own SKU.
- [ ] F-075 GTIN/UPC — retain package-level identifiers.
- [ ] F-076 Product image — retain.
- [ ] F-077 Storage instructions — retain.
- [ ] F-078 Cold-chain requirement — retain.
- [ ] F-079 Product description — retain.
- [ ] F-080 Active/inactive lifecycle — deactivation must not delete historical transactions.

**Family rules approved:** Brand identity is part of the family key; different brands (for example, Dolo and Crocin) remain separate families even when composition and strength match. Manufacturer and active composition also participate in family identity. Strength, dosage form and pack configuration identify variants/SKUs; pack configurations remain independently saleable only when separately stocked or barcode-tracked. Batch remains authoritative for purchase cost, MRP, PTR and PTS. Catalogue default selling price remains optional; branch/business pricing policy controls permitted selling discounts.

### F-080A — Medicine Substitute & Alternative Mapping

- [ ] A medicine can link to one or more alternative products without merging family, SKU, stock, batch, price or tax identity.
- [ ] Same-composition links are a distinct type; ingredient/strength/form/route compatibility must be explicitly validated and pharmacist-confirmed. Text similarity alone must never create an approved link.
- [ ] Therapeutic alternatives may be manually linked despite different compositions, but begin **PENDING** and cannot be used until a dispensing pharmacist approves them.
- [ ] Rejected/inactive links are not offered.
- [x] Substitute editor availability is calculated from the current authenticated branch's RLS-filtered stock batches, excluding expired and blocked quantities; it is informational only.
- [ ] Billing/POS substitute suggestions and final dispensing-time stock re-check are implemented; no cross-branch stock leakage.
- [ ] Dispensing must re-check product active status, available stock, expiry/quarantine/recall, prescription and restricted-drug controls.
- [ ] A substitution event must preserve original medicine, dispensed medicine, relationship type, reason, actor/approver and timestamp in an immutable audit trail.
- [ ] No automatic substitution or automatic stock/pricing consolidation.

**Explicit exclusions from PR468:** automatic therapeutic equivalence inference; automatic dispensing without pharmacist approval; clinical dose conversion; changes to historical sales/purchase/batch data; bulk catalogue import; full regulatory certification.

**Branch stock handling:** PR416 adds `branch_id` and row-level security to `pharmacy_stock_batches` and `pharmacy_stock_blocks`, with branch context set from the authenticated session. PR468's substitute-list query runs transactionally and reports only branch-visible usable on-hand quantity after expiry and active stock-block deductions. It must fail closed when branch context is absent. Billing/POS substitute suggestions, a final dispensing-time stock re-check and immutable substitution events remain separate acceptance work; the editor's displayed quantity is informational and is never a reservation.

**PR468 API contract (implemented in this branch):**
- `GET /api/v1/pharmacy/medicine-masters/dosage-forms` — active normalized dosage-form references.
- `GET /api/v1/pharmacy/medicine-masters/strengths` — active normalized strength references.
- `GET /api/v1/pharmacy/medicine-masters/families?q=` — searchable family catalogue.
- `GET /api/v1/pharmacy/medicines/{id}/substitutes` — linked medicines, relationship type, approval state and authenticated-branch usable on-hand quantity.
- `POST /api/v1/pharmacy/medicines/{id}/substitutes` — creates a pending relationship; therapeutic alternatives require a reason.
- `PUT /api/v1/pharmacy/medicines/{id}/substitutes/{linkId}/approval` — accepts APPROVE/REJECT and derives the approving staff member from the authenticated principal; only active dispensing pharmacists can approve/reject.

**Approval rules:** all links start PENDING. Same-composition creation requires structured active ingredient names and strengths to match, plus matching dosage form and route. Therapeutic alternatives may differ in composition but require a reason and authenticated dispensing-pharmacist approval. The API does not infer therapeutic equivalence.

### PR468 release gates

- [ ] Guarded additive migration tested against a disposable database containing representative legacy medicines and transactions.
- [ ] PostgreSQL integration tests cover family separation, variant identity, constraints, pending/approved/rejected alternative states, and cross-branch availability isolation.
- [ ] Browser tests cover creating/editing variants and managing both substitute types.
- [ ] Existing medicine master, purchase, billing, stock, returns and reporting regression suites pass.
- [ ] Real-environment test on the user's installation passes after backup and migration review.
- [ ] Product owner reviews the evidence and explicitly approves merge. PR468 remains unmerged until then.
