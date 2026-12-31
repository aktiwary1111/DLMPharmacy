# PR472 — Integrated Procurement and Supplier Financial Architecture

**Status:** LOCKED DESIGN BASELINE  
**Project:** DLM Pharmacy  
**Scope:** PR472 — Purchase Lifecycle (F-156–F-260)  
**Decision type:** Architecture and workflow baseline  
**Implementation status:** Design locked; implementation, runtime acceptance and merge remain separate gates.

> This document is the authoritative design baseline for PR472 procurement and supplier financial management. It supersedes informal brainstorming notes for this scope. Any change to these decisions must be explicitly reviewed and recorded as an approved design change. Locking this document does not mean the implementation is complete or approved for merge.

---

## 1. Architecture objectives

Build one integrated procurement and supplier-financial system that:

1. Supports direct invoice-led purchasing and planned PO-led purchasing.
2. Retains and enhances the existing Supplier Invoice page as the single invoice workspace.
3. Separates physical goods receipt and inventory posting from supplier invoice and payable posting.
4. Maintains one authoritative supplier subledger.
5. Supports payment allocation, reversal, reconciliation and audit history.
6. Enforces business and branch isolation, role-based access and approval controls.
7. Prevents duplicate stock, payable, payment and accounting postings.

## 2. Procurement entry paths

Both paths use shared supplier, medicine, branch and tax master data and converge on the same downstream GRN, invoice, inventory and financial controls.

### 2.1 Direct procurement — invoice first

A purchase requisition and purchase order are not mandatory.

1. Open the existing Supplier Invoice page.
2. Select or identify the supplier.
3. Upload the supplier invoice (PDF/JPEG; supported formats may be extended).
4. Extract invoice fields and line items using OCR.
5. Review and correct extracted information.
6. Validate supplier, invoice number, medicine mapping, quantities, rates, discounts, schemes and taxes.
7. Create a direct GRN or link an existing GRN.
8. Complete physical receipt, inspection and stock acceptance in the dedicated GRN/inspection workflow.
9. Return to the preserved invoice draft and complete GRN matching.
10. Calculate applicable scheme and landed cost.
11. Post the invoice and recognise supplier payable.
12. Record supplier payment and allocation when paid.

The invoice draft may be created before goods arrive. It must not create posted stock or a posted supplier payable until the applicable receipt, matching and posting conditions are satisfied.

### 2.2 Planned procurement — requisition and PO first

1. Purchase Requisition.
2. Requisition Approval.
3. Purchase Order.
4. PO Approval.
5. Goods Receipt Note (GRN).
6. Inspection and Stock Acceptance.
7. Existing Supplier Invoice page — upload, OCR and match invoice to PO and GRN.
8. Scheme and Landed Cost.
9. Invoice Posting.
10. Supplier Payment and Allocation.

Partial receipts and partial invoices must be supported. Outstanding PO quantities remain visible until received, cancelled or otherwise resolved through an authorised action.

## 3. Page architecture and responsibilities

| Page | Responsibility |
|---|---|
| Supplier Master | Supplier identity, GSTIN, drug licences, contacts, bank details, payment terms and active status |
| Purchase Requisition | Branch, requester, medicine, stock position, minimum stock, demand, reorder quantity, preferred supplier and justification |
| Requisition Approval | Review, approve, reject or return requisitions; preserve decision history |
| Purchase Order | Supplier, dates, lines, quantities, free quantities, rates, discounts, schemes, GST, totals and terms |
| PO Approval | Approve, reject, return, amend or cancel POs with authorisation and history |
| Goods Receipt Note | Record physical receipt against an approved PO or direct purchase |
| Inspection and Stock Acceptance | Record batch/expiry/condition checks and accepted, rejected, damaged, short, excess or wrong quantities |
| Supplier Invoice | Existing page enhanced as the common direct and PO-based invoice workspace |
| Scheme and Landed Cost | Manage commercial schemes, discounts, free goods, freight and effective cost |
| Supplier Payments | Payment vouchers, advances, allocations, reversals and payment status |
| Supplier Account Statement | Supplier transaction history, balances and ageing derived from the supplier subledger |
| Procurement Reports | Requisition, PO, GRN, invoice, scheme, payment, variance and reconciliation reporting |

**Page reuse rule:** Do not create separate direct-invoice and planned-invoice pages. Retain and enhance the existing Supplier Invoice page.

Each page must own its own rendering, JavaScript, CSS, state, events, validation and API interactions. A page must not call another page's internal functions. Cross-page workflows must use documented routes and APIs.

## 4. Common Supplier Invoice workspace

The existing Supplier Invoice page is the common invoice workspace for both paths.

### 4.1 Required capabilities

- Invoice source: Direct Upload or Purchase Order.
- Supplier selection and supplier identity validation.
- Invoice number, date, GSTIN and relevant licence details.
- Local invoice document upload and secure document reference.
- OCR extraction, review, correction and confirmation.
- Medicine and catalogue matching.
- Batch, manufacturing date, expiry, MRP, quantity and free quantity.
- Purchase rate, discount, scheme, GST, HSN and other applicable charges.
- PO and GRN references where applicable.
- Ordered, received, accepted, invoiced and outstanding quantity comparisons.
- Duplicate invoice detection.
- Supplier, branch, tax, total and variance validation.
- Draft save and resume.
- Invoice posting and authorised cancellation/reversal.

### 4.2 Navigation to GRN

If a direct invoice has no GRN, the user may initiate GRN creation from the invoice workflow. Inspection and acceptance remain the responsibility of the dedicated GRN/inspection workflow. The invoice draft and its document reference must be preserved while the user navigates to GRN and returns.

The invoice page must not silently mark goods as accepted or post stock.

### 4.3 Matching rules

- Direct invoice: PO matching is optional; GRN matching is required before stock and payable completion.
- GRN source lineage is explicit: `source_type=PO` requires a purchase-order header and a matching purchase-order line on every GRN line; `source_type=DIRECT_INVOICE` requires a supplier-invoice header and a matching supplier-invoice line on every GRN line. The direct-invoice draft may exist before receipt; the GRN is linked to that draft and invoice posting still requires a posted GRN.
- PO-based invoice: match to the relevant PO and one or more GRNs.
- Partial delivery: match invoice quantities to accepted quantities and retain unresolved variances.
- Invoice received before goods: preserve as a draft/pending-receipt item; do not prematurely post inventory or payable.
- Duplicate supplier invoice: prevent duplicate posting using supplier identity and invoice reference, with controlled exception handling for legitimate corrections.
- Variances: require an authorised resolution; do not silently alter source invoice values.

## 5. Requisition, PO and GRN requirements

### 5.1 Purchase Requisition

Capture business and branch, requesting user and request date, medicine and requested quantity, current stock, minimum stock and reorder quantity, expected demand and justification, preferred supplier, approval status, approver, decision and timestamps, and full revision and approval history.

### 5.2 Purchase Order

Capture unique PO number, supplier and branch, order date and expected delivery date, medicine lines, ordered and free quantities, applicable purchase pricing, discount, scheme, GST and expected totals, payment and delivery terms, partial receipt and outstanding quantities, amendment, cancellation, approval and audit history.

Only authorised approved POs may be used as the planned procurement authority for receipt.

### 5.3 Goods Receipt Note and inspection

Support PO-based and direct GRNs.

Capture PO or direct-purchase reference, supplier/business/branch, ordered and received quantities where a PO exists, accepted/rejected/damaged/short/excess/wrong quantities, medicine and batch details, manufacturing and expiry dates, MRP and purchase rate, free quantity, barcode where available, cold-chain checks where applicable, delivery documents and photographs, inspection result, remarks, inspector and approval history.

Only accepted quantities may be posted to available inventory. Rejected or damaged goods must not become saleable stock. Any later change to acceptance must be an authorised, traceable adjustment.

## 6. Scheme and landed-cost engine

Support Buy X Get Y, percentage and fixed discounts, free quantities, manufacturer and distributor schemes, promotional and bonus stock, freight and other attributable landed expenses, purchase price variance, effective cost per unit, supplier price comparison, purchase margin and profitability analysis.

Preserve original supplier invoice commercial values separately from calculated scheme and landed-cost values. Calculations must use accepted quantities and documented cost-allocation rules. Free goods and scheme benefits must be accounted for consistently and must not be counted twice.

## 7. Financial architecture

### 7.1 Core principles

- One authoritative supplier subledger is the source of supplier transaction history and payable balances.
- Posted financial transactions are immutable; corrections use linked reversal entries.
- Invoice payable recognition and inventory receipt are separate events.
- Payment posting and payment allocation are distinct, traceable events.
- Balances and ageing are derived from posted ledger transactions, not independently maintained mutable totals.
- Accounting entries must balance and be traceable to the originating business transaction.

### 7.2 Financial event treatment

| Event | Inventory effect | Financial effect |
|---|---|---|
| Requisition | None | None |
| PO approval | None | None |
| Accepted GRN posting | Increase accepted stock | Recognise GRNI under the configured accrual policy |
| Supplier invoice posting | No duplicate stock increase | Recognise supplier payable and reconcile/clear the corresponding GRNI |
| Payment posting | None | Record cash/bank settlement and payment transaction |
| Payment allocation | None | Link posted payment to invoice payable and reduce invoice outstanding |
| Reversal | Reverse the original effect where applicable | Create linked reversing financial entries |

The GRNI and invoice accounting treatment must avoid recognising the same obligation twice. The final accounting policy must define treatment of price, quantity, tax and landed-cost variances, including cases where invoice and GRN values differ.

### 7.3 Direct invoice accounting

A direct invoice can be uploaded and saved as a draft before receipt. Upload or OCR extraction alone creates no posted stock and no posted supplier payable. Once the GRN is accepted and the invoice passes matching and validation, invoice posting recognises the supplier payable and reconciles the applicable GRNI.

### 7.4 Supplier subledger

Every posted supplier transaction must retain unique transaction ID and source reference, supplier/business/branch IDs, transaction type and posting status, invoice/PO/GRN/payment references where applicable, debit and credit amounts and currency, posting and accounting dates, creator/approver and timestamps, reversal reference and reason, and allocation references where applicable.

Supplier outstanding, ageing and statements must be derived from posted subledger entries and valid allocations. Reversed transactions must not contribute to active balances.

### 7.5 Accounting journal

Where the general ledger is enabled, use balanced journal headers and lines with source transaction and reference, accounting date and period, account and branch dimensions, debit and credit amounts, posting status, reversal linkage and audit metadata.

Supplier subledger totals must reconcile to the supplier control account in the general ledger. GRNI must reconcile to open receipt/invoice matching positions. Bank/cash settlement records must reconcile to payment records.

The exact tax, inventory valuation, GRNI and landed-cost policies must be documented and validated before implementation. This document defines workflow and integrity requirements, not jurisdiction-specific accounting advice.

## 8. Supplier payments and allocations

Support full and partial payments; one payment allocated across multiple invoices; one invoice settled through multiple payments; advance payments; unallocated supplier credits; cash, bank, UPI, NEFT, RTGS, IMPS and cheque; unique payment voucher/reference; maker-checker approval where configured; allocation, controlled reallocation and reversal; payment cancellation and reversal; and outstanding and ageing reports.

Enforce that allocation cannot exceed the available posted payment amount or the invoice's current outstanding payable; supplier, business and branch must match; concurrent allocations are protected against over-allocation; reversal releases the corresponding allocation and preserves history; and unallocated advances remain visible as supplier credits rather than being silently treated as invoice settlement.

## 9. Database domain model

The following are logical entities; final physical table names and relationships must follow existing DLM Pharmacy conventions and migration history.

| Domain | Logical entities |
|---|---|
| Supplier | Supplier master, contacts, licences, bank details and terms |
| Requisition | Requisition header, lines, approval and revision history |
| Purchase Order | PO header, lines, approvals, amendments and cancellations |
| GRN | GRN header, receipt lines, inspections, acceptance and attachments |
| Invoice | Invoice header, lines, documents, OCR extraction and matching results |
| Scheme | Scheme master, application, benefit and landed-cost allocation |
| Inventory | Stock batches, stock ledger and inventory movements |
| Supplier financials | Supplier ledger entries, payment vouchers and payment allocations |
| Accounting | Journal headers, journal lines, accounts and accounting periods |
| Audit | Business events, approvals, actor history and reversal references |

### 9.1 Persistence and transaction integrity

- Each posting operation is atomic: all related writes succeed or none do.
- Enforce unique business references and idempotency keys.
- Prevent duplicate posting during retries or concurrent requests.
- Enforce business and branch isolation at API and database levels.
- Use appropriate foreign keys, constraints and indexes.
- Posted financial and inventory transactions are not silently edited or deleted.
- Corrections use authorised compensating/reversal transactions.
- Preserve source documents and references.
- Use concurrency controls for stock, PO receipt, invoice posting and payment allocation.
- Avoid maintaining duplicate independently mutable balance fields.

## 10. Roles, permissions and approvals

Use existing RBAC foundations and enforce authorisation in backend APIs, not only by hiding UI controls.

| Role | Proposed responsibility |
|---|---|
| Super Admin | Global configuration and authorised oversight |
| Admin | Branch-level administration and approvals |
| Pharmacist | Medicine receipt, inspection and acceptance as authorised |
| Inventory Manager | Requisition, PO, GRN and inventory operations |
| Store Manager | Branch requisitions and operational approvals |
| Accountant | Invoice, supplier ledger, payments and reconciliation |
| Delivery Executive | Authorised delivery-related records |

Approval thresholds and maker-checker separation must be configurable. A user must not approve their own transaction where segregation-of-duties policy prohibits it. Every approval, rejection, return, amendment and reversal must record actor, time, reason and prior/new state.

## 11. Reports and reconciliation

Required reports: supplier outstanding; supplier account statement; invoice ageing; unpaid and partially paid invoices; advances and unallocated payments; PO versus GRN variance; GRN versus invoice matching; supplier price comparison; scheme and landed-cost analysis; GRNI outstanding and ageing; bank and cash reconciliation; reversal and audit history.

Traceability must support:

Supplier → Requisition → PO → GRN → Invoice → Supplier Subledger → Payment → Allocation → Reconciliation

For direct procurement, the trace begins with the direct invoice and its GRN. Every link must be navigable by stable transaction identifiers.

## 12. Acceptance and validation scenarios

| Scenario | Expected result |
|---|---|
| Direct invoice without PO | Direct GRN path works; PO is not required |
| PO-based invoice | Invoice matches the correct PO and GRN |
| Partial delivery | Only accepted quantity enters available stock |
| Invoice before GRN | Draft is preserved; no premature stock or payable posting |
| Duplicate invoice | Duplicate posting is prevented |
| Invoice/GRN quantity or value variance | Variance is visible and requires authorised resolution |
| Partial payment | Correct invoice outstanding |
| Multiple invoices in one payment | Correct allocation per invoice |
| Multiple payments for one invoice | Correct cumulative settlement |
| Advance payment | Remains visible as unallocated supplier credit until allocated |
| Payment reversal | Payment and allocation history remain traceable |
| Invoice cancellation | Required inventory and financial effects are reversed through controlled entries |
| Repeated posting request | Idempotent; no duplicate stock, payable or journal |
| Concurrent posting/allocation | No duplicate posting or over-allocation |
| Multiple branches | No cross-business or cross-branch data leakage |
| Ledger reconciliation | Supplier subledger and control account reconcile |
| GRNI reconciliation | Open GRNI corresponds to unresolved receipt/invoice positions |

Mandatory runtime validation remains in force:

1. Use an isolated PostgreSQL database; never use the live database.
2. Apply required preceding and PR472 migrations without automatic reset.
3. Build and start the actual Spring Boot application.
4. Start a second Spring Boot instance for multi-instance verification.
5. Run authenticated Chromium/Playwright browser tests.
6. Verify real API behaviour and persisted database records.
7. Inspect logs, database integrity and branch isolation.
8. Run GitHub Actions and report actual workflow evidence.

No implementation may be called complete based only on syntax checks, mocks or page rendering.

## 13. PR472 implementation milestones

| Milestone | Scope |
|---|---|
| M1 | Procurement/accounting data model, migration and transaction foundations |
| M2 | Purchase requisition and approval |
| M3 | Purchase order and approval |
| M4 | GRN, inspection and stock acceptance |
| M5 | Existing Supplier Invoice page integration for both paths |
| M6 | Scheme and landed-cost engine |
| M7 | Supplier subledger, payments and allocation |
| M8 | Reconciliation, audit and reports |
| M9 | Full end-to-end, security and runtime acceptance |

Each feature must be verified against its complete requirement. A partial or superficially similar existing capability does not count as implemented.

## 14. Locked architecture decisions

1. Direct and planned procurement are both supported.
2. Direct procurement does not require requisition or PO.
3. The existing Supplier Invoice page is the single common invoice workspace.
4. The invoice draft is preserved while the user completes GRN/inspection.
5. GRN acceptance and posting control inventory.
6. Supplier invoice posting controls supplier payable recognition and GRNI reconciliation.
7. Invoice posting must never post the same stock a second time.
8. One authoritative supplier subledger controls supplier transaction history and outstanding balances.
9. Payment posting and invoice allocation are distinct but linked transactions.
10. Advances, unallocated credits, partial payments and multiple allocations are supported.
11. Posted transactions are immutable and corrected through traceable reversals.
12. Reconciliation and audit history are core capabilities, not optional reports.
13. Business/branch isolation, idempotency, atomic posting and maker-checker controls are mandatory.
14. Existing page-level JavaScript/CSS ownership and separation rules remain mandatory.

## 15. Change control and implementation boundary

This document locks the architecture and workflow baseline for PR472. It does not assert that all listed functionality already exists.

Any change to a locked decision must be explicitly proposed, reviewed and approved before implementation. Implementation must proceed in the PR472 workstream and follow the established preview, validation and approval process.

**Design baseline: LOCKED.**  
**Implementation: subject to milestone delivery and acceptance.**  
**Actual PR promotion and merge: require separate explicit approval.**
