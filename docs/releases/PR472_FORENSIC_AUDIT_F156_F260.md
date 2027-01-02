# PR472 Forensic Audit — F-156–F-260

**Audit date:** 2026-12-22  
**Audited implementation head:** `9f2587901803641f5a01b8bee0ba8eeb7ddaf913`  
**Scope:** Work delivered since the PR472 F-156–F-260 implementation began, including the procurement migration, API controller, browser UI, runtime acceptance workflow, and architecture baseline.  
**Method:** Static source inspection plus review of GitHub Actions run #134 and the failed inherited PR471 acceptance run. This is an evidence-based source audit, not a claim that every scenario was exercised at runtime.

## Executive finding

PR472 has a real, successful isolated runtime/browser acceptance run (#134), but that run does **not** prove full completion of all 105 feature IDs. The inspected implementation contains material requirement gaps and several correctness/security risks. The implementation must not be described as fully complete for F-156–F-260.

## Evidence reviewed

- `backend/src/main/resources/db/migrations/PR472_PURCHASE_LIFECYCLE_F156_F260.sql`
- `backend/src/main/resources/db/migrations/PR472_PURCHASE_INVOICE_BRANCH_UNIQUENESS.sql`
- `backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyProcurementController.java`
- `backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyPurchaseController.java`
- `frontend/Procurement/Procurement.js`
- `frontend/Procurement/Procurement.css`
- `docs/architecture/PR472_PROCUREMENT_AND_SUPPLIER_FINANCIAL_ARCHITECTURE.md`
- `verification/pr472/assert-procurement-schema.sql`
- `verification/pr471/runtime-acceptance.mjs`
- `.github/workflows/pr471-runtime-acceptance.yml`
- `.github/workflows/pr472-preview-runtime-acceptance.yml`
- Actions run #134 and PR-triggered PR471 runtime run #80.

## Requirement-by-requirement findings

| Feature range | Area | Evidence-based status | Findings |
|---|---|---|---|
| F-156–166 | Requisitions | **Partial** | Header/line persistence, submit/approve/reject transitions and audit events exist. UI captures one medicine line. Available stock, minimum stock, demand and reorder quantity are accepted from the browser rather than derived from branch stock/reorder/demand sources. Requisition history endpoint exists and UI exposes it. |
| F-167–186 | Purchase orders | **Partial / high risk** | Header/line persistence, submission, approval, draft amendment and cancellation exist. UI captures one medicine line. Amendment is restricted to DRAFT and only exposes expected delivery date/terms. History endpoint exists but the UI does not expose it. Rejection currently maps the database status to CANCELLED while the audit action says REJECTED; the schema status constraint has no REJECTED value. This conflates rejection with cancellation. |
| F-187–206 | GRN and inspection | **Partial** | Direct and PO-based receipt paths, line-level inspection, accepted/rejected/damaged quantities and posting are present. UI creates one receipt line; no demonstrated multi-line entry or hardware/scanner barcode workflow. Short/excess handling is constrained and not a full variance-resolution workflow. |
| F-207–221 | OCR and invoice intake | **Partial / blocked workflow** | OCR payload/document fields and a separate OCR implementation exist, but the inspected purchase API does not establish robust field-by-field OCR confidence review and supplier/catalogue matching acceptance. More importantly, invoice draft creation requires an already-posted GRN, contradicting the architecture's invoice-before-arrival draft requirement. |
| F-222–230 | Invoice matching, validation and posting | **Partial / high risk** | Duplicate branch-scoped invoice number protection and GRN line matching exist. PO is checked only for supplier/business/branch; invoice posting does not reconcile invoice lines against PO lines/ordered/received/outstanding quantities or PO values. No supplier-entered invoice grand-total comparison was found. A posted invoice is limited to one GRN. Cancellation/reversal is deliberately blocked when safe stock/financial reversal is not available, rather than providing the full authorised reversal lifecycle. |
| F-231–244 | Schemes and landed cost | **Partial / high risk** | Scheme records and scheme fields on order/invoice lines exist. The inspected flow does not automatically select/apply eligible supplier schemes to PO/invoice lines. Freight/other charges are added to invoice payable total, but no verified allocation to accepted stock batches/effective unit cost was found. Profitability and supplier price comparison were not evidenced in the inspected UI/API. |
| F-245–260 | Supplier payments | **Partial** | Voucher creation, approval/posting, invoice allocations, reversal endpoint, and supplier outstanding API exist. The inspected UI offers a generic reference field rather than a complete cheque/bank reconciliation workflow. Supplier-wide versus branch-scoped outstanding semantics, maker-checker separation, statement ageing and bank reconciliation were not established by the inspected acceptance evidence. |

## Confirmed defects and risks

### P0/P1 — fix before production

1. **Invoice-before-GRN contradiction.** `PharmacyPurchaseController.create()` rejects invoice draft creation unless a posted GRN already exists. This prevents the documented invoice-first workflow and draft preservation.
2. **PO matching is incomplete.** Invoice creation validates PO ownership, but posting compares invoice lines only with GRN lines. It does not enforce PO-line quantity/value matching.
3. **PO rejection state is inconsistent.** The controller writes `CANCELLED` for a rejected PO while audit records `REJECTED`; the migration status check does not include a rejected state.
4. **Invoice total reconciliation is absent.** No separately captured supplier-entered total versus calculated subtotal/tax/freight/other total validation was found.
5. **Landed-cost inventory valuation is incomplete.** Freight/other charges affect invoice payable but are not shown allocated to accepted batch costs/effective unit costs.
6. **Scheme application is not evidenced.** Scheme master CRUD is not equivalent to scheme eligibility evaluation, application, benefit accounting and audit.
7. **Insufficient feature-level acceptance coverage.** Run #134 proves its scripted happy/negative paths only; it does not demonstrate the complete 105-feature acceptance matrix.

### P2 — completeness and usability

8. Requisition, PO and GRN forms submit one medicine line despite multi-line persistence structures.
9. Requisition stock/minimum/demand/reorder values are manually supplied by the client, so they can be stale or misleading.
10. PO amendment/history and GRN/payment audit history are not fully exposed as user workflows.
11. Barcode is a text field; scanner integration was not evidenced.
12. Supplier payment references, cheque handling, reconciliation, ageing and statement views need explicit end-to-end evidence.

### Security and data-integrity checks still required

13. Verify every procurement endpoint applies both business and branch scope, including nested line IDs and attachments; static inspection alone is not sufficient.
14. Verify child-table RLS policies cannot be bypassed through parent-row lookups and that app-role grants match the production role.
15. Verify attachment upload rollback/cleanup when database insertion fails, file content signatures (not only MIME/extension), and access isolation on downloads.
16. Verify audit events are append-only at the database boundary; the migration creates an audit table but does not itself establish immutable update/delete prevention.
17. Verify supplier ledger balance calculations are correctly scoped and serialized across concurrent postings, and payment allocation cannot over-allocate under concurrency.
18. Verify all posting and reversal operations are atomic and idempotent under retries and concurrent requests.

## Runtime and workflow findings

### PR472 run #134 — passed

The PR472-specific workflow completed successfully on commit `9f2587901803641f5a01b8bee0ba8eeb7ddaf913`. Its job passed:
- isolated PostgreSQL baseline and approved migrations;
- browser-module syntax check;
- Maven build and tests;
- two actual Spring Boot instances;
- authenticated Chromium, cross-instance session and persisted-data acceptance;
- browser preview artifact upload.

This is valid positive evidence for the scenarios in that workflow. It is not proof that all F-156–F-260 acceptance criteria pass.

### Inherited PR471 run #80 — failure diagnosed

The PR-triggered PR471 runtime workflow failed in its browser/API acceptance step. The PostgreSQL log reports:

```
ERROR: relation "pharmacy_purchase_orders" does not exist
INSERT INTO pharmacy_purchase_orders(...)
```

The workflow built the PR471 schema through the PR471 supplier migration, but did not apply the additive PR472 procurement migration before running an acceptance script that exercises purchase orders. This is a test-fixture/schema-baseline defect in the inherited PR471 workflow, not a failure of PR472 run #134.

**Correction committed in this audit:** the PR471 workflow now applies the PR472 lifecycle migration and invoice uniqueness migration to its disposable CI database and runs `verification/pr472/assert-procurement-schema.sql` before starting the application. The workflow must be rerun and pass before this CI integration issue is considered closed.

## Priority remediation plan

| Priority | Required change | Acceptance evidence |
|---|---|---|
| 1 | Repair and rerun inherited PR471 workflow against PR472 merge ref | PR-triggered workflow green; migration/assertion step visible |
| 2 | Allow invoice draft/OCR intake before GRN; defer stock/payable posting until receipt and matching | Invoice-first browser/API test; no stock or payable before posting |
| 3 | Implement complete PO ↔ GRN ↔ invoice line/quantity/value reconciliation and variance resolution | Full/partial/over/short/rejected and mismatch tests with persisted rows |
| 4 | Add supplier-entered invoice totals and tax/charge reconciliation | Rounding, tax, freight, other-charge and mismatch tests |
| 5 | Implement scheme eligibility/application and landed-cost allocation to accepted batches | Effective unit-cost and margin calculation tests; no double-counting |
| 6 | Correct PO rejection lifecycle and expose immutable PO/GRN/payment history | Rejection/cancellation distinction and audit assertions |
| 7 | Complete multi-line requisition, PO and GRN browser workflows; derive stock/reorder data server-side | Multi-line browser tests and source-of-truth DB assertions |
| 8 | Complete payment maker-checker, bank/cheque reference, supplier statement, ageing and reconciliation | Concurrent allocation, reversal, ageing and reconciliation tests |
| 9 | Complete security/RLS/attachment/audit immutability and multi-instance tests | Cross-business/branch negative tests and DB integrity checks |

## Audit conclusion

**PR472 is not yet proven complete for F-156–F-260.** The successful Run #134 is retained as valid evidence. The inherited PR471 workflow failure has a specific schema-fixture cause and a corrective workflow commit has been made; closure depends on the rerun. The functional gaps above remain open until implemented and tested.

No live database was modified. No production migration was run. No PR merge was performed. The PR remains open for review; merge still requires separate explicit approval.


## Revalidation addendum — 2026-12-30

The earlier audit was rechecked against the current branch source at `d2b21fb006def3b5c612596856ee5e388c179ade`. The following earlier findings were stale and are superseded:

- **Invoice-before-GRN draft creation:** not a current defect. The active invoice creation endpoints allow a draft with no GRN. The workflow gap is at posting: the active `/procurement/invoices/{id}/post` endpoint previously posted without requiring a linked posted GRN or complete accepted-quantity allocations.
- **PO rejection status:** corrected. `PR472_PURCHASE_ORDER_REJECTION_STATUS.sql` adds `REJECTED` to the PO status constraint, and the approval endpoint writes `REJECTED` with a required reason.
- **Audit immutability:** corrected for the procurement audit table. `PR472_REQUISITION_AUDIT_IMMUTABILITY_F166.sql` installs a trigger that rejects UPDATE and DELETE.

### Confirmed current remediation

The invoice posting endpoint now requires at least one linked, posted GRN from the same supplier/business/branch and requires every invoice line's billed and free quantities to reconcile exactly to accepted quantities allocated from posted GRN lines. A PO-based invoice may only be linked to a GRN belonging to that same PO. Runtime acceptance now verifies that premature invoice posting is rejected, links the matching posted GRN, and then posts the invoice without changing stock.

### Remaining verified gaps / open evidence

- **PO-line reconciliation remains incomplete:** the invoice-to-GRN allocator matches by medicine, batch and expiry but does not explicitly prove that the invoice line maps to the corresponding PO line or reconcile invoiced rate/value against PO commercial terms.
- **Supplier-declared invoice total:** the current invoice API calculates its own grand total and checks internal arithmetic, but no separate supplier-entered grand total is persisted and compared.
- **Schemes:** scheme master creation exists; automatic eligibility evaluation and application to eligible invoice/PO lines is not established by the inspected flow.
- **Landed cost:** freight and other charges are included in invoice payable, but allocation to accepted stock batches/effective unit cost is not established.
- **Payment concurrency and supplier-wide ledger semantics:** require dedicated concurrent runtime/database evidence; do not infer closure from ordinary happy-path tests.

This addendum supersedes conflicting statements in the original audit table and confirmed-defect list. It does not claim full F-156–F-260 completion.


### Additional verified remediation — PO / invoice commercial reconciliation

The source review confirmed that invoice lines did not previously validate against the linked PO's medicine and commercial terms. The invoice posting guard now checks each invoice line against the corresponding PO medicine line and validates quantity, free quantity, PTR, percentage discount, scheme amount and GST. The runtime fixture now uses the amended PO terms.

The same review found a calculation inconsistency: PO line totals added the scheme amount to the discounted purchase value, while invoice calculations treated the scheme amount as a discount. PO creation and draft amendment now subtract the scheme amount after percentage discount and before GST, rejecting a scheme amount larger than the discounted line value. Runtime acceptance checks the amended PO line total against the corrected calculation.

### Still open

- Supplier-declared invoice total is not separately captured and compared with the calculated invoice total.
- Freight and other landed charges are included in supplier payable but are not allocated to accepted stock batches/effective unit cost.
- Scheme master data exists, but automatic scheme eligibility and application remain unproven.
- Payment allocation concurrency, supplier-wide versus branch ledger semantics, and statement/reconciliation behavior still require dedicated tests.
- OCR extraction is not implemented by the inspected review endpoint; it stores a supplied OCR payload and review timestamp.


## 2026-12-31 — Supplier-declared invoice total reconciliation

The invoice intake API now requires `supplierDeclaredGrandTotal`, stores it separately as `supplier_declared_grand_total`, and rejects a draft when the rounded calculated payable differs by more than ₹0.02. The posting endpoint repeats the comparison as a defence-in-depth check. The invoice register displays calculated and supplier-declared totals separately. Runtime acceptance includes a mismatched-total rejection and a matching ₹97.37 invoice case. This change is pending CI execution; it is not yet accepted as verified until the PostgreSQL/browser workflow passes.

## Revalidation addendum — 2026-12-31 — Supplier ledger serialization

### Confirmed implementation risk

Invoice posting previously read the latest `pharmacy_supplier_ledger.balance_after` and appended a new supplier ledger row without acquiring the supplier-row lock. Payment posting already locks the same supplier row before reading and appending its ledger entry. Concurrent invoice and payment posting for one supplier could therefore race while calculating the running balance.

### Correction committed

Invoice posting now acquires `SELECT id FROM pharmacy_suppliers WHERE id=? FOR UPDATE` before reading the latest supplier ledger balance and inserting the purchase-invoice ledger entry. This uses the same per-supplier serialization point as payment posting and is covered by the invoice posting transaction.

**Verification status:** source correction committed; CI/runtime verification is pending. This change does not establish that every supplier-ledger concurrency scenario is complete. A dedicated concurrent posting acceptance test remains required.



### Additional scheme-master integrity correction

The scheme master already supports optional medicine-specific scope in its schema and API. The UI did not expose that field, and the API's active-medicine check did not constrain the medicine to the current business. The scheme form now exposes an optional medicine selector (blank means supplier-wide), and the API validates a selected medicine against the current business as well as its active status. Runtime acceptance creates and reloads a medicine-specific manufacturer percentage scheme. This closes the scheme-master scoping defect only; automatic scheme eligibility/application, benefit accounting and landed-cost allocation remain open and are not claimed complete.

## Revalidation addendum — 2026-12-31 — Fixed supplier discount line basis

### Locked calculation rule
A FIXED_DISCOUNT supplier scheme applies its configured discount_value **once per eligible medicine purchase line**, independent of the ordered unit quantity. For example, a ₹2 fixed discount on a line ordering 10 units reduces that line by ₹2, not ₹20. The scheme amount remains a monetary line discount and is not multiplied by ordered quantity.

### Implementation
- Purchase-order creation and draft amendment resolve an eligible, active, date-valid fixed scheme by business, supplier, scheme code and optional medicine scope.
- When an eligible FIXED_DISCOUNT code is supplied, the backend takes the scheme's configured discount_value as the line's scheme amount. A non-zero client-entered amount must match the configured amount; the client cannot multiply or override the fixed discount.
- Purchase-invoice intake applies the same line-level fixed amount rule when a fixed scheme code is supplied.
- Existing manually entered scheme amounts and scheme codes that do not resolve to an eligible fixed scheme retain their prior behavior for backward compatibility. This is transitional compatibility, not evidence of automatic application for all scheme types.
- Runtime acceptance adds a 10-unit purchase-order line with a ₹2 fixed scheme and asserts that the persisted scheme amount is ₹2, then cancels the fixture order.

### Scope and verification
This change addresses the fixed-discount basis in F-233. It does **not** complete automatic application of percentage, Buy-X-Get-Y, free-quantity or bonus-stock schemes, scheme stacking, landed-cost allocation, effective unit cost, purchase margin, or scheme profitability. Those remain open for separate implementation and acceptance.

**CI status at this addendum:** runtime workflow has been triggered for the implementation and acceptance-test commits; results are pending. Do not mark F-233 accepted until the PR472 PostgreSQL/browser runtime workflow passes.

## Revalidation addendum — 2026-12-31 — Scheme evaluation and landed-cost analytics

### Supplier scheme application implemented
- Eligible, active and date-valid supplier schemes are resolved within business, supplier, scheme code and optional medicine scope.
- PERCENT_DISCOUNT now supplies the configured percentage to PO creation, draft PO amendment and invoice intake. A conflicting non-zero client value is rejected.
- BUY_X_GET_Y, FREE_QUANTITY and BONUS_STOCK calculate free units by complete qualifying buy-quantity blocks: `floor(purchased quantity / buy quantity) × free quantity`. The calculated benefit is stored as free quantity, not as a monetary discount. Purchases below the threshold are rejected when a scheme code is explicitly applied.
- FIXED_DISCOUNT remains once per qualifying purchase line under the previously accepted Option 1 rule.
- Manufacturer/distributor source remains stored in the scheme master and is surfaced in analytics when a scheme code is linked to an invoice line.
- Invoice line entry now exposes scheme code, and invoice lines persist the scheme code for traceability.

### Landed-cost policy and implementation
- Added incremental migration `PR472_LANDED_COST_ALLOCATION.sql`; no existing data is reset.
- At invoice posting, freight and other landed charges are allocated to invoice lines in proportion to each line's net taxable merchandise value after line discounts/schemes. If all line net values are zero, accepted quantity is the fallback allocation weight.
- Allocation uses accepted paid plus accepted free quantities from posted GRN matching. Each invoice line stores allocated freight, other costs, total allocated charges, allocation basis and effective pre-GST cost per accepted unit.
- Rounding uses two decimal places for charge allocations; the final line receives the remaining cents so allocated charges reconcile exactly to the invoice header. Effective unit cost is stored to six decimal places.
- Added branch-scoped landed-cost retrieval and medicine procurement analytics for purchase-price history/variance, supplier-wise latest price comparison, effective-cost-based purchase margin and scheme benefit values.

### Acceptance and remaining status
- Runtime acceptance now exercises percentage discount, Buy-X-Get-Y, fixed discount line basis, persisted freight/other allocations, effective unit cost and procurement analytics.
- These changes are committed but the latest PR472 runtime workflow is pending. Do not mark F-231–F-244 accepted until the migration, backend and PostgreSQL/browser runtime acceptance pass.
- Scheme stacking, mixed schemes on one line, manufacturer reimbursement/claim settlement, and jurisdiction-specific recoverable-tax treatment remain outside this implementation. Landed cost is explicitly pre-GST; invoice GST remains separately recorded.


## Revalidation addendum — 2026-12-31 — Supplier payment controls F-253–F-260

### Implemented in the current branch; runtime verification pending
- **F-253 UPI and F-254 electronic transfers:** payment creation now accepts only the explicit modes CASH, BANK, UPI, NEFT, RTGS, IMPS and CHEQUE. BANK/UPI/NEFT/RTGS/IMPS require a transaction reference or UTR; unsupported modes are rejected.
- **F-255 cheque:** CHEQUE mode requires a dedicated cheque number. The payment voucher UI exposes a cheque-number field only for cheque mode and makes it mandatory.
- **F-256–F-258 voucher lifecycle:** voucher creation remains pending approval; approval posts the supplier ledger debit; rejection requires a reason; posted-payment reversal requires a reason and records a separate reversal ledger entry. Existing invoice allocation history is retained.
- **F-259 outstanding:** the outstanding endpoint now verifies that the supplier is active for the authenticated business and branch before returning data. Branch outstanding is calculated from posted invoices less allocations belonging to posted payment vouchers. The endpoint separately labels the latest supplier-wide ledger balance.
- **F-260 ageing:** the payment screen now displays current, 1–30, 31–60, 61–90 and over-90-day buckets, as well as branch outstanding and supplier-wide ledger balance. Invoice age is currently calculated from invoice date, not contractual due date; no due-date ageing policy is claimed.

### Additional acceptance coverage added
- Negative tests for missing UPI/electronic reference, missing cheque number and unsupported payment mode.
- Positive voucher persistence tests for UPI, NEFT, RTGS and IMPS references, with rejected test vouchers to avoid ledger postings.
- Supplier outstanding endpoint branch/business scope rejection.
- All ageing bucket fields asserted.
- Concurrent voucher creation test attempts allocations of ₹60 and ₹50 against the same ₹97.37 outstanding invoice; exactly one request must succeed and the other must be rejected, proving invoice-row serialization prevents aggregate over-allocation.
- Browser checks cover the conditional cheque-number field and mandatory electronic transaction reference.

### Remaining limitations / evidence boundaries
- Supplier-wide ledger balance is a supplier-level running balance, while invoice outstanding and ageing are branch-scoped. They are intentionally exposed as separate values and must not be treated as interchangeable.
- Unallocated voucher amounts are supplier advances in the ledger; they do not reduce a particular invoice's ageing unless explicitly allocated.
- Contractual due-date ageing, bank statement import/matching, cheque clearance/bounce lifecycle and formal reconciliation are not implemented by these changes.
- Maker-checker separation (preventing the voucher creator from approving their own voucher) still requires a dedicated authorization decision and runtime evidence.
- The concurrent allocation test is newly added; no concurrency result is claimed until the PR472 PostgreSQL/browser workflow completes successfully.

**Current acceptance status:** source and test changes committed; F-253–F-260 remain pending runtime acceptance until the updated workflow passes.


### Follow-up correction — pending voucher reservation

The first concurrency-test review exposed a second-order issue: the invoice row was locked, but the balance query counted only POSTED vouchers. A concurrently created PENDING_APPROVAL voucher therefore did not reserve its allocation after the first transaction committed. The allocation query now counts both PENDING_APPROVAL and POSTED vouchers during creation and approval validation. The outstanding endpoint exposes posted allocations and pending reservations separately, and its available-to-allocate outstanding amount subtracts both. Rejected and reversed vouchers release their reservation because their statuses are excluded. This correction is committed; runtime acceptance remains pending.


## Revalidation addendum — 2026-12-31 — Latest runtime evidence and OCR intake gap

### Latest verified CI head

The branch head `94ef07e6f6bb877af8a7920bffc3601817b45c32` completed the PR472 Procurement Preview Runtime Acceptance workflow successfully (run [52832735752](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52832735752)). The job log confirms the exact-invoice UI selector matched one row and passed. The same commit also passed the inherited PR471 runtime workflow and all other branch workflows. The PR remains open and unmerged.

The runtime log includes positive evidence for:
- 117 focused requisition assertions, including branch-derived stock/demand and append-only requisition audit;
- multi-line GRN inspection and accepted-stock posting;
- invoice/GRN matching, declared-total reconciliation and no duplicate stock posting;
- landed-cost allocation and medicine procurement analytics;
- supplier payment modes, partial/full multi-invoice settlement, advance treatment, reversal, ageing and concurrent allocation protection;
- concurrent supplier-ledger writer serialization.

This evidence supersedes earlier addenda that described these particular tests as pending. It does not establish completion of every F-156–F-260 requirement.

### Focused F-207–F-221 source review — OCR workflow is not end-to-end

The branch contains a local PaddleOCR runner and an upload endpoint at `POST /api/v1/pharmacy/purchases/ocr-upload`. The runner can extract candidate invoice number/date/GSTIN/total and candidate medicine rows with limited quantity, rate, discount, GST, batch and expiry values. It marks candidates for human review and caps confidence.

However, the active Supplier Invoice UI in `frontend/Procurement/Procurement.js` does not call the OCR upload endpoint. Its submit handler calls the generic `uploadAttachment(..., 'SUPPLIER_DOCUMENT')` path and creates a draft from manually entered fields. The invoice review endpoint only stores an `ocrPayload` supplied by the caller and timestamps the review; it does not itself perform extraction or field-level review.

Consequently:
- F-207–F-212: invoice identity fields and document upload are present in the active invoice form and the latest browser workflow exercises invoice creation/upload paths, but supplier drug-licence snapshot handling needs separate field-level verification.
- F-213: local OCR engine exists, but active invoice UI integration and an end-to-end extraction acceptance test are missing.
- F-214: candidate medicine names are emitted by the parser, but the active invoice UI does not present candidates for explicit Medicine Master matching.
- F-215–F-218: parser heuristics can emit batch/expiry/quantity/rate/discount candidates when row layout permits; these are not wired into an operator review-and-apply workflow and are not accepted as complete.
- F-219: scheme code extraction is not implemented by the inspected parser.
- F-220: GST rate candidates may be emitted from numeric row positions, but confidence/column mapping is heuristic and not validated through the active review UI.
- F-221: HSN extraction is not implemented by the inspected parser.

**Status:** F-213–F-221 remain partial/unaccepted as an end-to-end workflow. Do not mark OCR feature IDs complete based solely on the presence of the Python runner. Next implementation should connect OCR upload to the existing invoice form, show raw text/confidence and editable candidate values, require explicit medicine-master selection, and preserve the original uploaded document. Add isolated runtime/browser coverage for successful extraction, engine-unavailable fallback, correction and draft persistence. No live database changes were made.


## Follow-up implementation — 2026-12-31 — Invoice OCR UI integration

The OCR gap identified above has now been addressed in source:

- The existing Supplier Invoice form has an explicit **Extract Invoice Fields (OCR)** action. It uploads through the local OCR endpoint and stores the source file as a branch-scoped `SUPPLIER_DOCUMENT` attachment in the same attachment store used by invoice intake.
- The OCR endpoint now requires the authenticated `PURCHASE_INVOICES/CREATE` operation and uses the authenticated business and active branch when recording the attachment. It no longer writes an untracked second copy to a separate invoice folder.
- Detected invoice number, date, supplier GSTIN and declared total are copied into editable form fields. The operator must review/correct them.
- Medicine-row candidates show raw OCR text and confidence. A candidate cannot be added until the operator explicitly selects a Medicine Master record. Batch, expiry, quantity, free quantity, rate, MRP, discount and GST candidates remain editable before being added to the invoice lines.
- If the OCR runner is missing or cannot start, the uploaded document remains stored and the UI reports the engine-unavailable condition so the operator can continue manual entry. OCR failure does not post an invoice or change stock.
- The existing Supplier Invoice page and its page-owned JavaScript remain in use; the packaged static asset was synchronized.

A browser acceptance case now mocks the local OCR response and checks header population, candidate visibility, explicit medicine selection, editable quantity transfer and removal of the unused blank line when the first OCR candidate is applied.

**Still open:** the current OCR parser does not extract supplier scheme codes or HSN codes. GST and other row values remain heuristic OCR candidates and require human verification. This is not a claim that F-213–F-221 are all accepted. Backend/Browser CI for this integration is running; acceptance remains pending until the current PR472 runtime workflow passes.


## Follow-up implementation — 2026-12-31 — Draft invoice cancellation (F-230)

The existing Supplier Invoice register now exposes **Cancel** for DRAFT and REVIEW invoices. The action opens a mandatory-reason prompt and calls the existing branch-scoped cancellation endpoint, which records the actor, timestamp, reason and procurement audit event. The packaged static asset is synchronized. Runtime/browser acceptance now creates a draft invoice, cancels it through the UI and verifies the persisted cancellation reason and status.

**Boundary:** posted invoices remain deliberately non-cancellable through this endpoint. The backend rejects a posted-invoice cancellation until an approved stock/GRN and finance/payment reversal workflow exists; this prevents a ledger-only reversal from leaving stock or supplier balances inconsistent. Therefore F-230 is only partially implemented for pre-posting drafts; do not mark the full posted-invoice cancellation lifecycle complete. Current PR472 runtime acceptance is pending.


## Follow-up implementation — 2026-12-31 — GRN excess quantity authorization (F-198)

The source audit found that the GRN form captured an excess quantity, but the backend rejected every non-zero excess value. This made the field non-functional. The validation now requires the recorded excess to equal exactly the quantity received above the PO line's remaining outstanding quantity. At GRN posting, any excess line requires a separate non-empty `excessApprovalReason`; the reason is retained in the GRN POSTED audit event. The existing GRN approval UI detects excess lines and prompts for that reason before posting. Normal receipts continue through the existing approval path.

Runtime acceptance now creates an excess receipt against a partially received PO, verifies the exact excess amount, verifies posting is rejected without the separate reason, then approves with a reason and asserts accepted excess quantity is written to stock exactly once and the reason is preserved in audit history.

**Verification status:** source and test changes committed; PR472 PostgreSQL/browser acceptance is pending. This does not grant an unapproved excess receipt permission to post.


## Forensic revalidation — 2026-12-31 — branch head e8970fd

**Audited head:** `e8970fd33f749c4bb2fac31802f056e31e375ed0`  
**PR:** #19, open and unmerged.  
**Runtime evidence:** [PR472 Procurement Preview Runtime Acceptance run 52838840936](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52838840936) — success. The job passed isolated PostgreSQL migrations/schema, JavaScript syntax, Maven build/tests, two Spring Boot instances, authenticated Chromium and persisted-data acceptance. The browser test reports **126 assertions**. This is meaningful integration evidence, not full feature certification.

### Current status by feature family

| Feature IDs | Area | Current status | Verified evidence | Remaining gaps / limits |
|---|---|---|---|---|
| F-156–F-166 | Purchase requisition | **Implemented for the tested core; acceptance passed** | 126-assertion runtime includes server-derived branch stock, minimum, 60-day net sales less posted returns, reorder quantity, multi-line requisition, revision, approval/return/reject reasons, actor/timestamps, history and append-only audit trigger. | Need broader authorization/negative tests for role separation and cross-branch child-line access; forecast adjustment policy and edge cases need explicit tests beyond the exercised fixtures. |
| F-167–F-186 | Purchase orders | **Core implemented; partial** | Multi-line PO creation, approved requisition quantity ceilings, commercial fields, scheme calculations, rejection with reason and distinct REJECTED state, amendment/history and approval are exercised. | No return-for-correction PO decision is exposed; amendment is draft-only. Cancellation is blocked after a posted GRN, with no post-receipt PO variance/closure workflow. Full UI coverage for all lifecycle/exception paths is not established. |
| F-187–F-206 | GRN and inspection | **Core implemented; partial** | Multi-line GRN, PO-line reconciliation, short/excess quantity, per-line accepted/rejected/damaged inspection, accepted-only stock posting, history and reason-authorized excess posting passed. | Scanner/hardware barcode integration is not evidenced; barcode is a data field. Cold-chain and inspection-photo upload paths lack equivalent end-to-end acceptance. No complete post-posting GRN correction/reversal workflow. |
| F-207–F-221 | OCR and invoice intake | **Partial; not fully accepted** | OCR upload is wired into the active invoice form. Runtime browser test verifies mocked OCR response, editable header candidates, raw text/confidence, explicit medicine-master selection and line application. Attachment is branch-scoped. | Runtime test mocks OCR; it does not prove the installed PaddleOCR engine can extract a real supplier document on supported Windows deployment. Parser does not extract scheme code or HSN. GST/row extraction remains heuristic. Supplier licence snapshot and OCR accuracy/low-confidence correction need dedicated tests. |
| F-222–F-230 | Invoice matching, validation and posting | **Core implemented; partial** | Duplicate supplier invoice check, supplier-declared total reconciliation (₹0.02 tolerance), invoice-to-posted-GRN accepted paid/free quantity matching, PO commercial checks, no duplicate stock on invoice posting, payable ledger creation, draft cancellation with reason all passed. | F-230 posted invoice cancellation/reversal is intentionally unsupported; it returns conflict until linked stock and payment allocations can be reversed safely. Multi-GRN/partial invoice combinations and PO price/quantity variance authorisation need broader tests. |
| F-231–F-244 | Supplier schemes and landed cost | **Core calculation/analytics implemented; partial** | Percentage, Buy-X-Get-Y/free quantity, fixed discount once per line, medicine-specific scheme scope, manufacturer source, landed-cost allocation, effective pre-GST unit cost, price comparison and indicative margin/scheme analytics passed. | Invalid/expired/unmatched scheme codes currently fall back to entered manual values for compatibility instead of always failing closed. Scheme stacking/mixed schemes, manufacturer reimbursement/claim settlement and tax-inclusive/recoverable GST landed-cost policy are not implemented. Profitability is indicative, not full accounting margin. |
| F-245–F-260 | Supplier payments | **Core voucher, allocation and ageing implemented; partial** | Cash/bank/electronic/UPI/cheque validation, mandatory UTR/cheque number, pending approval, posting, rejection, partial and multi-invoice allocation, advance, reversal, ageing buckets, concurrent allocation reservation and concurrent supplier-ledger serialization passed. | Maker-checker segregation is not enforced: current approval endpoint does not prevent the voucher creator from approving their own voucher. Ageing uses invoice date, not contractual due date. Bank statement matching, cheque clearance/bounce and formal supplier statement reconciliation are absent. Supplier-wide ledger balance is not the same measure as branch invoice outstanding. |

### Specific source-level findings confirmed at this head

1. **Invoice OCR evidence boundary:** the Playwright acceptance stubs the OCR endpoint. It proves the active form integration and operator review controls, not OCR model accuracy or real PDF/image extraction. The runner's no-engine fallback is implemented but is not proven by the current passing mocked browser test.
2. **OCR extraction omissions:** `ocr/paddle_invoice_ocr.py` does not populate scheme code or HSN. Those fields require manual entry.
3. **Payment maker-checker:** `approvePayment` requires APPROVE permission and pending status but does not compare `created_by` with the approving actor. A user with both permissions can self-approve unless an external RBAC rule independently prevents it. No such guarantee is demonstrated by this endpoint or current acceptance.
4. **Invoice cancellation:** draft/review cancellation is supported and tested. Posted cancellation remains blocked by design; the full F-230 lifecycle is therefore not complete.
5. **Scheme compatibility fallback:** `eligibleScheme` returns no match for an invalid, inactive or expired code; the resolver methods may then retain manually entered discount/free-quantity values. This means the code does not consistently enforce that a supplied scheme code is valid.
6. **GRN inspection evidence:** accepted/rejected/damaged quantities and excess approval are exercised. Barcode is currently a stored field rather than a demonstrated scanner integration; cold-chain and photo workflows need dedicated browser and persistence assertions.
7. **Audit immutability:** the procurement audit table's UPDATE/DELETE trigger is exercised. This does not establish immutability for supplier ledger, invoice, GRN, payment or stock-ledger rows; those rely on controlled application workflows and need separate database-level checks.
8. **Security scope:** the latest run proves the configured isolated schema and selected branch-isolation scenarios. It is not a complete adversarial matrix for every endpoint, nested identifier, attachment download and every RLS child table.
9. **Idempotency and reversal:** ordinary repeated-state guards and selected concurrency tests pass. There is no complete cross-domain idempotency/reversal acceptance matrix for invoice, GRN, stock, supplier ledger, payment allocation and retries.

### Priority remaining work — not yet closed

| Priority | Work | Reason |
|---|---|---|
| P1 | Enforce maker-checker on payment approval and add self-approval negative test | Prevent same user creating and approving a supplier payment |
| P1 | Make supplied scheme codes fail closed when invalid/inactive/expired or wrong supplier/medicine | Prevent silent manual fallback from masquerading as an approved scheme |
| P1 | Exercise real local OCR runner with representative PDF/JPG/PNG fixtures on the target Windows package; test engine-unavailable fallback | Current OCR browser test is mocked |
| P1 | Complete posted invoice cancellation/reversal design across GRN/stock, payment allocations and supplier ledger | F-230 only supports pre-posting cancellation |
| P2 | Add full GRN cold-chain/photo, barcode-device and post-posting correction acceptance | Fields and partial workflows are not equivalent to complete operation |
| P2 | Add due-date ageing and supplier statement/bank/cheque reconciliation, or explicitly defer those features in the approved scope | Current ageing is invoice-date-based and reconciliation is absent |
| P2 | Expand security tests for every procurement endpoint, child IDs, attachments and RLS boundaries | Current runtime evidence is selective |
| P2 | Add mixed/stacked scheme and invalid-scheme test matrix; define tax and manufacturer claim accounting | Current scheme engine has documented boundaries |
| P2 | Expand partial/multiple-GRN invoice matching and authorised PO/GRN/invoice variance tests | Current tests prove core matching paths, not the complete exception matrix |

### Final audit verdict

- **Not accurate:** “All F-156–F-260 are complete.”
- **Accurate:** “The core procurement lifecycle and supplier-payment paths are implemented, and the current isolated PostgreSQL/Chromium acceptance passed 126 assertions. Multiple feature families remain partial for the specific reasons listed above.”
- The current successful runtime run does not close the explicit gaps in this addendum.
- No live database migration was run and PR #19 was not merged.



## Accountability and closure assessment — 2026-12-31

### Why gaps remained

The gaps are primarily a delivery and verification-process failure, not a failure by the requester to provide the locked scope.

1. The 105 feature IDs were not converted at the start into a maintained requirement-to-UI/API/database/permission/audit/test traceability matrix. The master checklist still carries generic “Pending decision / Requires source/runtime evidence mapping” labels, so it was not functioning as a release gate.
2. Implementation was delivered incrementally and runtime tests concentrated on the main happy paths and selected negative/concurrency cases. Several requirements were represented by fields or backend paths but did not receive independent end-to-end acceptance tests.
3. Some tests mocked dependencies. In particular, OCR browser tests mock the OCR response; they do not validate the actual local OCR engine against representative supplier documents.
4. Some workflow boundaries were implemented conservatively without completing the full business lifecycle. Posted invoice cancellation is blocked because the linked stock and finance reversal is not yet implemented.
5. Some broad architecture capabilities (for example bank statement reconciliation and cheque clearance) were mixed into the gap discussion even though they are not separately enumerated as F-156–F-260 feature IDs. These must be tracked as architecture backlog, not incorrectly counted as failed F-IDs unless the scope is formally expanded.
6. The assistant reported successful runtime milestones too close to “feature completion” and should have made the distinction between core-flow acceptance and complete per-feature acceptance explicit. That reporting and audit discipline is the assistant's responsibility.

### Responsibility

The assistant owns the failure to establish and maintain the per-feature acceptance matrix, to identify the mocked-versus-real OCR evidence boundary earlier, and to avoid presenting milestone success as broad feature completion. The requester is not responsible for those process failures.

Some remaining decisions or test inputs may require product-owner input (for example, the exact accounting treatment and a representative redacted supplier invoice), but that does not transfer responsibility for the gaps already identifiable from the repository.

### How close are we?

There are 105 IDs in F-156–F-260 inclusive. The current evidence supports the core requisition path and substantial working functionality in the other six feature families. It does **not** support a defensible completion percentage because several families mix implemented fields, implemented business logic, missing edge cases and missing real-environment evidence. A percentage would imply a precision the current traceability data does not provide.

The remaining work is not a wholesale rebuild. It is a bounded closure programme:
- P1 control corrections: payment self-approval protection and strict validation of explicitly supplied scheme codes.
- OCR completion: real-engine PDF/JPG/PNG fixture tests, Windows package path, engine-unavailable fallback, low-confidence/manual correction, and explicit handling or documented manual entry for scheme/HSN.
- Invoice reversal: design and implement an authorised, atomic reversal that coordinates invoice status, GRN/stock effects, supplier ledger and payment allocations; do not merely remove the current POSTED guard or write a ledger-only reversal.
- Remaining feature acceptance: independently test F-189, F-201–F-203, F-210, F-219–F-221, F-230 and the relevant PO/GRN/invoice variance and branch-security cases. Where the requirement is already implemented, add evidence rather than rewrite it.
- Update the master checklist so every F-ID is marked Implemented + tested, Implemented + test pending, Partial, Not implemented, or Explicitly deferred, with a direct evidence link and owner.

**Planning estimate (not a delivery guarantee):** approximately 6–10 focused engineering days for the identified F-156–F-260 closure work, assuming a representative redacted invoice fixture is available and accounting/reversal rules can be confirmed promptly. Real OCR model limitations or a more complex stock/finance reversal policy could extend this. The estimate excludes broader bank statement reconciliation and cheque clearance if those are added as new scope.

### Closure gates

No feature ID will be marked complete merely because a field exists or a broad workflow is green. Closure requires:
1. Requirement mapped to its UI and API behavior, persisted data and permission.
2. Positive and relevant negative/edge-case tests.
3. Runtime/browser evidence using the real dependency where applicable (not only mocks).
4. Audit and branch-isolation evidence for state-changing operations.
5. The exact feature ID updated in the master checklist with the test/run and commit references.

Until those gates are met, PR472 remains implementation-in-progress for F-156–F-260. Do not merge on the basis of the previous core runtime pass alone.


## Revalidation addendum — 2026-12-31 — Payment maker-checker and strict scheme selection

Rechecked against branch head `4bc286cbfb32ae653b3f89cd471054517213cbae` and the passing PR472 runtime run #517.

- **Payment maker-checker:** the active `approvePayment` endpoint compares the authenticated approver with the voucher's `created_by` and rejects self-approval with HTTP 409. The runtime acceptance creates a voucher, attempts approval as its creator, verifies rejection and then posts it through a distinct authorized approver. This closes the previously listed self-approval control gap for the exercised workflow.
- **Explicit scheme-code validation:** the shared scheme resolver rejects a supplied code when no single active, date-valid scheme matches the business, supplier and medicine. The runtime suite verifies unknown-code rejection and rejects a percentage value combined with a fixed-discount scheme. The code path is present for expired and medicine-scope mismatches, but dedicated runtime cases for those two boundaries are being added in this revalidation; they are not yet claimed passed.
- These corrections supersede the earlier “still open” status for payment self-approval, but do not close bank/cheque reconciliation, invoice reversal, OCR real-engine validation, or the other documented limitations.


## Follow-up implementation — 2026-12-31 — OCR runner path and upload fallback

The OCR controller previously resolved the runner only from `ocr/paddle_invoice_ocr.py`, which worked when the backend directory was the process working directory but returned NOT_INSTALLED when the application was launched from the repository root. Runner resolution now checks both the backend working-directory path and the repository-root `backend/ocr` path. If the attachment database insert fails after the file is written, the controller attempts to delete the newly stored file to avoid an orphaned local document.

Runtime acceptance now calls the real authenticated multipart OCR upload endpoint with a controlled fixture document before installing the mocked successful OCR response used for UI candidate-review testing. It asserts that the endpoint returns a controlled `ENGINE_ERROR`/`NOT_INSTALLED` fallback and that the uploaded source document remains recorded against the authenticated business and branch. This proves the upload and unavailable-engine fallback path; it does not prove PaddleOCR extraction accuracy or a fully installed Windows OCR engine.

**Verification status:** source and acceptance test changes committed; current CI run is pending. The latest run must pass before this fallback correction is accepted.


## CI forensic addendum — Run #522 — 2026-12-31

- Commit tested: `3f544b78e2821bd14b8d4d6a94dddca34c5dc364`.
- Workflow: PR472 Procurement Preview Runtime Acceptance, run #522; conclusion: **failure**.
- Steps 1–11 passed: clean PostgreSQL schema and migrations, JS syntax, Maven clean verify, browser dependencies, and both Spring Boot instances.
- Authenticated Chromium progressed through the procurement tests including supplier scheme validation (including the newly added expired and wrong-medicine checks), F-156–F-166 requisition calculation/revision/approval/audit checks, PO/GRN/invoice flows, landed-cost analytics and supplier payment checks. Invoice UI and cost analysis checks passed.
- The first failing assertion was the newly added real OCR multipart upload at `verification/pr472/requisition-runtime-acceptance.mjs:482`. It returned HTTP 403 before reaching the OCR runner. Inspection showed the test called the protected multipart endpoint without obtaining and sending the session CSRF token. The controller's authorization/CSRF protections must remain enabled.
- Corrective test-only change committed as `1fa5dc39d55fb91e7834d52c96040722b8004503`: obtain the CSRF token using the existing `csrf()` helper and include the returned header name/token in the multipart request. No security control was relaxed.
- The corrected run is pending and must be observed before marking OCR fallback acceptance verified. This failure was a test harness defect; it did not establish an OCR engine failure or an application endpoint defect.


## Superseding feature-family status matrix — 2026-12-31

This matrix supersedes earlier status rows above where later source changes and runtime evidence provide stronger proof. The latest completed PR472 runtime before the CSRF test-harness correction is Run #522 on commit `3f544b78e2821bd14b8d4d6a94dddca34c5dc364`. It passed the migration/schema, syntax, Maven and two-instance startup stages and then passed the following procurement acceptance groups before the OCR test harness failed with 403. The 403 was caused by the test omitting the CSRF token, not by a demonstrated application OCR failure. A test-only correction was committed in `1fa5dc39d55fb91e7834d52c96040722b8004503`; Run #524 on the subsequent audit commit is in progress.

| Feature family | Current evidence-backed status | Implemented and exercised | Still open / not proven |
|---|---|---|---|
| **F-156–F-166 — Requisition** | **Core implemented; runtime checks passed in #522** | Server-derived branch stock and 60-day net sales (posted returns deducted, cancelled sales excluded, expired/blocked stock excluded); minimum/reorder calculation; multiple requisition lines; generated number; required-by date; requester/branch; draft/submit/return/revise/resubmit/approve/reject; mandatory decision reasons; revision and actor/timestamp history; append-only procurement audit trigger. | Full role separation and cross-branch/nested-child adversarial matrix; broader demand-adjustment and date/quantity boundary cases; feature-by-feature traceability for every ID rather than range-level assertions. |
| **F-167–F-186 — Purchase order** | **Core implemented; runtime checks passed in #522** | Multi-line PO; approved-requisition quantity ceiling; supplier/branch association; ordered/free quantities; PTR/PTS, GST, discount and scheme commercial snapshot; submission/approval/rejection with mandatory reason and distinct REJECTED state; draft amendment, amendment reason/history; replacement PO after rejection. | No complete return-for-correction PO workflow; amendment is draft-only; post-receipt cancellation/closure and authorised PO/GRN variance resolution remain incomplete; full browser coverage of all lifecycle states not established. |
| **F-187–F-206 — GRN and inspection** | **Core implemented; runtime checks passed in #522** | One multi-line GRN header; multiple PO-linked medicine lines; ordered/outstanding/received/short/excess quantities; batch, barcode value, manufacturing/expiry dates, MRP; line inspection with accepted/rejected/damaged quantities; mandatory excess approval reason; accepted stock posted once; PO received/outstanding updates; audit history. | Barcode is stored as a value; hardware scanner integration is not proven. Cold-chain and inspection-photo end-to-end flows lack dedicated acceptance. No complete post-posting GRN correction/reversal workflow. |
| **F-207–F-221 — OCR and invoice intake** | **Partial; real OCR fallback test pending Run #524** | Active invoice UI upload and mocked extraction review; editable header fields; raw OCR text/confidence; explicit medicine-master selection before applying candidate; local attachment persistence. Runner path now resolves from backend or repository-root working directory; failed DB attachment insert attempts file cleanup. | Real PaddleOCR extraction against representative PDF/JPG/PNG supplier documents on supported Windows setup is unverified. The real endpoint fallback acceptance was blocked in #522 by missing CSRF header in the test and has been corrected for #524. OCR parser's scheme code and HSN extraction remain absent; field extraction is heuristic and requires manual review. |
| **F-222–F-230 — Invoice matching/posting** | **Core implemented; runtime checks passed in #522, with lifecycle gaps** | Duplicate supplier invoice protection; calculated vs supplier-declared grand total with ₹0.02 tolerance; invoice-to-posted-GRN accepted and free quantity reconciliation; PO commercial matching; no duplicate stock on invoice posting; one supplier payable ledger entry; landed cost detail; draft cancellation with mandatory reason. | Posted invoice cancellation/reversal is intentionally blocked; full F-230 cross-domain reversal is not implemented. Broader multiple-GRN/partial-invoice combinations and authorised PO/GRN/invoice price/quantity variance workflow remain open. |
| **F-231–F-244 — Schemes and landed cost** | **Core calculations/analytics implemented; runtime checks passed in #522** | Scheme master with supplier/medicine scope and promotion source; percentage discount; Buy-X-Get-Y free quantity; fixed discount once per eligible medicine line; explicit invalid, expired and wrong-medicine scheme code rejection; freight/other charge allocation across accepted units; effective pre-GST landed unit cost; supplier price comparison and indicative margin/scheme benefit analytics. | Scheme stacking/mixed-scheme policy; manufacturer reimbursement/claim settlement; tax-inclusive/recoverable GST accounting and full accounting profitability are not implemented/proven. Margin is explicitly indicative and excludes operating overheads/final tax treatment. |
| **F-245–F-260 — Supplier payments** | **Core voucher, allocation and ageing implemented; runtime checks passed in #522** | Cash/bank/UPI/NEFT/RTGS/IMPS/cheque validation; UTR and cheque number rules; pending approval; maker-checker self-approval rejection; posting; partial and multi-invoice allocation; unallocated advance; over-allocation rejection; payment reversal with separate ledger trace; concurrency protection; supplier ageing buckets and totals. | Bank statement matching, cheque clearance/bounce lifecycle and formal statement reconciliation are not implemented/proven. Ageing basis and contractual due-date treatment require policy/acceptance clarification. Full cross-branch supplier-ledger vs invoice outstanding reconciliation is not established by these tests. |

### Run #522 exact CI outcome

- Passed: schema/migrations, JavaScript syntax, Maven build/tests, both Spring Boot instances, authentication and shared session.
- Passed: scheme creation and invalid/expired/wrong-medicine checks; requisition demand calculation and full tested revision/decision/audit sequence; PO commercial and rejection/amendment tests; multi-line GRN and inspection/excess posting; invoice total reconciliation, GRN matching, payable posting, landed-cost allocation/analytics; payment modes, maker-checker, allocation, reversal, concurrency and ageing; invoice register and cost-analysis UI.
- Failed only at the newly added real OCR multipart upload acceptance because the test omitted the session CSRF token and received 403. The application security controls were not weakened. The test was corrected to use the existing CSRF helper; Run #524 is the required confirmation.

### What this means for completion

The core path across all seven feature families is substantially implemented. It is not defensible to call all 105 IDs fully complete yet. In particular, the posted-invoice reversal lifecycle and real-engine OCR validation are genuine unfinished/untested areas; scanner hardware, cold-chain/photo acceptance, formal bank/cheque reconciliation and advanced scheme/accounting behavior are not demonstrated as complete. Some broad architecture items are not necessarily individual F-IDs and must not be counted as failed IDs without the authoritative feature-to-requirement mapping.

The next audit deliverable must map each individual F-156 through F-260 to: exact requirement text; UI control/page; API method; database table/constraint; permission/business-branch scope; positive and negative test; latest commit/run evidence; and final status. This family-level matrix is an interim engineering status, not a substitute for that 105-row traceability matrix.


## Final CI and source revalidation — 2026-12-31 — head 299eea6

### Latest PR head and CI

**PR #19 head:** `299eea662d5a2861e85ee49698358381ef112000`  
**PR state:** open, not merged.

The previously failing PR472 runtime was corrected without weakening security. The latest run on the current head is:

- **PR472 Procurement Preview Runtime Acceptance — Run #530: SUCCESS.**
- Clean PostgreSQL baseline and all approved migrations: passed.
- JavaScript syntax checks: passed.
- Maven clean verify: passed.
- Two actual Spring Boot instances and shared session: passed.
- Authenticated Chromium and persisted-data acceptance: passed.
- Browser evidence artifact upload: passed.
- The runtime script reports **136 assertions** in its requisition-focused summary and the job log contains the broader procurement acceptance checks.

Additional latest-head workflow results:
- PR471 Runtime and Browser Acceptance — Run #498: success.
- PR471 Runtime and Browser Acceptance (PR event) — Run #499: success.
- PR464 Windows Startup Script Validation — Run #342: success.
- PR471 Business and Branch Foundation — Run #377: success.
- PR468 Medicine Family, Variants and Substitutes — Run #382: success.
- PR459/PR460 Backend and Safety CI — Run #539: success.
- DLM Pharmacy Windows package build — Run #508: success.
- PR460 PostgreSQL, Browser, SMTP and HTTPS Verification — Run #438: success.

**CI conclusion:** all observed required workflows for this head completed successfully. This is a green integration baseline, not proof that all 105 feature IDs are complete.

### Additional source defects fixed and verified in Run #530

1. **Direct GRN cross-business medicine reference:** the direct supplier receipt path previously checked only that the medicine ID existed. It now requires an active medicine belonging to the authenticated business. A runtime negative test creates a medicine under a second business and verifies that the direct GRN request is rejected.
2. **Invoice scheme over-discount:** invoice intake previously capped the combined discount at the gross line value, which could silently swallow an invalid fixed scheme amount greater than the discounted line value. It now rejects the scheme amount explicitly, consistent with PO calculation rules. A runtime negative test verifies rejection.
3. **OCR CSRF acceptance:** the real multipart OCR upload test now obtains and sends the session CSRF token. The real endpoint fallback test passed and verified that the uploaded source document remains stored against the authenticated business and branch. This proves the controlled engine-unavailable path, not real OCR extraction accuracy.

### Additional unresolved requirement gap — GRN source type

The locked GRN source-type requirement is **not fully implemented** in the inspected branch:

- The current GRN UI exposes a select with `ORDER` and `DIRECT`, not the agreed explicit PO vs Direct Supplier Invoice source-type control.
- The API accepts optional `orderId`; it does not persist an explicit `source_type`.
- The GRN schema does not persist the required `supplier_invoice_id` and `supplier_invoice_line_id` lineage for the direct-invoice source.
- Therefore the database cannot independently enforce the agreed invariant: PO source requires PO header/line references; direct-invoice source requires supplier invoice header/line references.

This is a real implementation gap even though multi-line PO-based and direct supplier GRNs work. It needs a schema/API/UI change and dedicated negative/positive tests before the GRN source-type requirement can be marked complete.

### Invoice draft / GRN sequencing decision must be reconciled

The current architecture document describes preserving an invoice draft before physical receipt and linking posted GRNs before invoice posting. Earlier locked project notes also state that a GRN is mandatory for supplier-invoice creation, while allowing a draft against an existing unposted GRN. These are not the same rule. Current API behavior permits invoice draft creation without a GRN and enforces posted-GRN matching only at invoice posting. Do not silently label this as complete against both statements; the authoritative product decision must be reconciled in the architecture and acceptance test before changing behavior.

### Final evidence-based status

- **Green CI:** yes, including PR472 Run #530 and the inherited PR471/PR460/PR464/PR468/Windows checks listed above.
- **Core lifecycle implementation:** substantial and exercised across requisition, PO, GRN, invoice, scheme/landed cost and payment families.
- **Fully complete F-156–F-260:** not established.
- **Confirmed remaining implementation gap:** explicit GRN source type and direct invoice/line lineage.
- **Confirmed unfinished lifecycle:** posted supplier invoice reversal across GRN/stock and payment/ledger effects.
- **Real OCR engine accuracy:** the local PaddleOCR runtime and generated-invoice extraction are verified by Run #570; supplier-layout diversity and representative real supplier invoices remain unverified.
- **Other unproven/partial areas:** scanner hardware integration, cold-chain/photo acceptance, complex PO/GRN/invoice variance resolution, multi-GRN edge combinations, mixed/stacked scheme policy, formal bank/cheque statement reconciliation, and full adversarial RLS/child-ID/attachment security matrix.
- **Traceability gap:** the repository's architecture groups F-156–F-260 into seven feature families, but it does not contain an authoritative 105-row requirement-text-to-UI/API/schema/permission/audit/test matrix. Exact per-ID completion must not be inferred from family-level green checks.

No production database was modified and PR #19 was not merged.


## GRN source-lineage remediation — 2026-12-31 — CI pending

The explicit GRN source-type gap has now been addressed in the branch source (not yet accepted by CI):

- Added additive migration `PR472_GRN_EXPLICIT_SOURCE_LINEAGE.sql`. It persists `source_type` and `supplier_invoice_id` on the GRN header, and `supplier_invoice_line_id` on each GRN line. Existing direct GRNs are preserved as `LEGACY_DIRECT`; existing PO GRNs are backfilled as `PO`. No historical receipt or stock row is deleted or rewritten.
- Added a database trigger that rejects a PO GRN line without a matching line from its selected PO, and rejects a direct-invoice GRN line without a matching line from its selected supplier invoice.
- API creation now requires exactly `PO` or `DIRECT_INVOICE`. PO requires a valid approved/partially received PO and PO line references. Direct-invoice requires an editable draft/review invoice for the same supplier/business/branch and exact invoice-line references. The API derives the medicine and purchase rate from the referenced invoice line rather than accepting an unrelated medicine/rate from the browser.
- The existing Procurement page now presents explicit radio choices for “Linked to Purchase Order (PO)” and “Direct Supplier Invoice (Without PO)”, and direct-invoice GRN lines are selected from the chosen invoice.
- Runtime acceptance now includes missing-source and missing-invoice negative cases and a positive draft-invoice-to-direct-GRN header/line linkage case. Schema assertions check the new columns and trigger.

**Important:** the new source-lineage code has not yet passed the clean PostgreSQL/Maven/Chromium workflow. Do not mark this gap complete until the run on the resulting branch head succeeds. Existing legacy direct receipts remain distinguishable and are not silently represented as invoice-linked records. The architecture's invoice-before-receipt rule remains intact: invoice draft creation precedes GRN; invoice posting still requires a posted GRN.

## Follow-up implementation — 2026-12-31 — F-230 guarded posted supplier-invoice reversal

A dedicated POST /api/v1/pharmacy/procurement/invoices/{id}/reverse endpoint and a Reverse action in the existing Supplier Invoices register have been added. This is a source implementation update; runtime acceptance is pending.

The reversal is transactional and preserves the original invoice, GRN, payment allocation and ledger history. It:
- Locks active linked payment vouchers before locking the invoice, matching the payment-approval lock order. Any pending, approved or posted payment allocation blocks invoice reversal; a voucher allocated across multiple invoices must be reversed as a whole first.
- Requires a posted invoice and a mandatory reversal reason.
- Derives stock quantities only from the invoice's persisted invoice-line-to-posted-GRN-line allocations, including accepted free quantity.
- Requires every allocated stock batch to be traceable and the complete allocated quantity to remain physically available after active stock blocks. If stock has been sold, transferred, blocked or otherwise become unavailable, reversal is rejected without changing inventory or finance records.
- Decrements the exact batch quantity and appends a PURCHASE_INVOICE_REVERSAL stock-ledger quantity-out record.
- Appends one PURCHASE_INVOICE_REVERSAL supplier-ledger credit for the invoice payable and marks the invoice CANCELLED with actor, timestamp and reason.
- Uses the database transaction so a failure in any stock or ledger step rolls back all changes. Repeated reversal is rejected by the posted-state guard.

Runtime acceptance was extended to cover a shared payment voucher blocking invoice reversal, reversal of that voucher before invoice reversal, independent reversal of two invoices allocated to separate lines of one GRN, exact stock quantity reductions, supplier-ledger credit entries, and duplicate-reversal rejection.

**Evidence boundary:** these changes are not accepted until the PR472 clean PostgreSQL/Maven/Chromium workflow passes on the commit containing this implementation. No production database was modified; PR #19 remains unmerged.

## Verification addendum — 2026-12-31 — F-230 reversal accepted in Run #558

The F-230 implementation described above is now runtime-verified on branch head `b055225441db2db19fbe05a383ee2454afd600ce`.

- PR472 Procurement Preview Runtime Acceptance **Run #558** completed successfully: https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52958257053
- Clean PostgreSQL schema and approved migrations, JavaScript syntax, Maven build/tests, two Spring Boot instances, authenticated Chromium acceptance, cross-instance session and persisted-data checks all passed.
- The browser/API acceptance log explicitly passed: shared active payment voucher blocks invoice reversal; payment voucher reversal is retained; posted invoice reversal records CANCELLED status and mandatory reason; duplicate reversal is rejected; exactly five accepted units are reversed from the first GRN batch; one supplier payable credit and one stock-ledger reversal entry are created; actively blocked stock prevents reversal without supplier-ledger changes; and a second invoice independently reverses exactly three accepted units with its own payable credit.
- The inherited PR471 runtime integration workflow **Run #548** also completed successfully: https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52958257029. Its clean-install schema, backend tests, two Spring Boot instances, authenticated browser/session and persisted-data checks passed.

**Updated status:** F-230 posted supplier-invoice reversal is implemented and accepted for the tested cases. This does not close the wider F-222–F-230 family: broader multi-GRN/partial invoice and variance-resolution cases remain open. Real PaddleOCR now passes a generated-invoice acceptance fixture in Run #570, including invoice number/date/GSTIN/grand total and medicine candidate, batch, expiry, paid quantity, free quantity and mandatory human-review flag. This proves the installed local engine can extract the controlled fixture; it does not establish accuracy across real supplier invoice layouts.

PR #19 remains open and unmerged. No production database was modified.


## Verification addendum — 2026-12-31 — local PaddleOCR generated-invoice acceptance passed in Run #570

The local PaddleOCR runtime and generated-invoice extraction test now pass on branch head `c8ddcb42d6483c1c528a627b6803d0b977acf23a`.

- PR472 Procurement Preview Runtime Acceptance **Run #570** completed successfully: https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52964393241
- Both jobs passed: isolated PostgreSQL/runtime/browser acceptance and real PaddleOCR generated-invoice acceptance.
- The OCR job installed the pinned PaddleOCR dependencies and executed the actual local OCR engine against a generated invoice image. Its log records **10 passing assertions**: invoice number, invoice date, GSTIN, grand total, medicine candidate, batch number, expiry date, quantity, free quantity and human-review flag.
- The failure preceding this run was caused by PaddleOCR returning invoice columns as separate text boxes, while the parser expected one combined text line. The parser now groups text boxes by visual row and page before line-item parsing. A deterministic split-column regression test was added. A no-discount invoice-tail mapping was also added.
- All inherited checks on the same commit completed successfully: PR459/PR460 backend and safety, PR468 medicine family/variants/substitutes, PR471 business/branch foundation, PR471 runtime/browser acceptance, PR460 PostgreSQL/browser/SMTP/HTTPS, PR464 Windows startup validation and Windows package build.

**Evidence boundary:** this verifies the local OCR engine on a controlled generated invoice, not on a representative set of supplier-issued invoices. Supplier-specific layout accuracy, noisy scans, rotated pages, multi-page invoices and broader field extraction remain to be validated with representative samples. OCR values continue to require human review; the test does not authorize automatic invoice posting.

PR #19 remains open and unmerged. No production database was modified.

## Revalidation addendum — 2026-12-31 — cumulative PO partial-invoice quantity guard

A further source review found a gap in PO-based partial invoice posting. The previous posting guard compared each invoice line independently with the PO line's ordered/free quantities. It did not aggregate quantities from already-posted invoices for the same PO and medicine. Consequently, two individually valid partial invoices could cumulatively exceed the PO quantity if sufficient accepted GRN stock existed (for example, through an authorised excess receipt).

The branch now:
- Locks the linked PO header before evaluating PO invoice quantities, serializing concurrent invoice posts against the same PO.
- Matches each invoice line to at least one PO line with the same medicine and exact PTR, discount, scheme and GST terms.
- Aggregates current invoice quantities by medicine and adds quantities from prior posted invoices for the same PO/business/branch.
- Rejects paid or free quantities that would exceed the aggregate ordered/free quantities across the PO's lines for that medicine.
- Retains draft invoice and GRN allocation when the cumulative posting guard rejects the invoice; no payable is posted.

A runtime regression was added to create a second partial invoice after an earlier invoice for the same PO medicine has posted, receive and post an additional authorised excess GRN, fully allocate the new invoice to that GRN, and assert that invoice posting is rejected because cumulative invoicing exceeds the PO ordered quantity.

**Status:** implementation and regression test committed; acceptance is pending the new GitHub Actions run. Do not mark the guard accepted until the isolated PostgreSQL/Chromium workflow passes.

### Corrections to earlier family-level gap statements

The current branch source also contains capabilities that were described as missing in earlier audit text:
- PR472_LANDED_COST_ALLOCATION.sql persists per-invoice-line landed-cost allocation, including accepted quantity, net merchandise value, freight, other charges, total landed cost, effective pre-GST unit cost and allocation basis.
- Invoice posting calls allocateInvoiceLandedCosts; the existing runtime suite verifies a single invoice line's freight/other allocation and effective unit cost.
- The invoice-to-GRN schema is many-to-many, and /invoices/{invoiceId}/link-grn can be called for multiple posted GRNs while allocating remaining line quantities. The current runtime fixture verifies one invoice against one GRN and separate invoices against a shared multi-line GRN; it does not yet prove one invoice line split across multiple GRNs.

Therefore, landed-cost allocation is implemented and has single-line runtime evidence, not an open implementation gap. Remaining evidence includes multi-line proportional allocation/rounding and one-invoice-to-multiple-GRNs acceptance. The cumulative PO quantity guard above is a separate correctness fix and remains pending CI.
## Revalidation addendum — 2026-12-31 — supplier invoice GRN-link UI

Run #574 on commit d8af2c966a2f396a2207589de8df003fb730a098 completed successfully. Its isolated PostgreSQL/Chromium job passed clean schema and migration setup, JavaScript syntax, Maven build/tests, two Spring Boot instances and authenticated browser acceptance. The real PaddleOCR generated-invoice acceptance job also passed. The procurement runtime log records the cumulative PO partial-invoice guard rejection and 150 focused F-156–F-166 assertions. The artifact includes requisition, procurement register, approval-tracking and supplier-invoice screenshots.

Source review then found that invoice-to-GRN matching existed in the API but was not exposed in the existing Supplier Invoices register. This was a real UI discoverability/workflow gap, not a missing backend capability.

Remediation committed on the existing Procurement page (no duplicate page or frontend module):
- Added a Link GRN action for DRAFT and REVIEW supplier invoices.
- Lists only posted GRNs for the same supplier and, when the invoice is PO-linked, the same purchase order.
- Shows invoice line quantities, free quantities, remaining quantities, and existing GRN allocations.
- Supports linking additional posted GRNs sequentially to allocate remaining quantities.
- Invoice detail responses now include branch-scoped GRN allocation rows for display.
- The browser acceptance replaces the previous direct API link with the actual Supplier Invoices UI workflow and verifies persisted allocation quantities.

Commits: 2211d280167ef1a54f23a7dd39838b77acfa587a (UI), 830b74feacd8c35dc095818fae7bd8aba2bd18f2 (invoice detail allocation data), 2efc77159d2070226c75a77380eacb9028d7050a (browser regression).

**Status:** UI implementation and browser regression are committed. Run #576 is the current PR472 runtime acceptance for the latest test commit; do not mark the UI workflow accepted until that run completes successfully.


## Current-head forensic revalidation — 2026-12-31 — Run #581

**Audited head:** \`f9732d0cc28a1197dc41fdebebd729f068e4ea07\`  
**PR:** [#19](https://github.com/aktiwary1111/DLMPharmacy/pull/19), OPEN and UNMERGED  
**PR472 runtime:** [Run #581](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52966872592), SUCCESS  
**Inherited PR-triggered checks on the same head:** PR459/460 backend and safety, PR464 Windows startup, PR471 business/branch, PR471 runtime/browser, PR460 PostgreSQL/browser/SMTP/HTTPS, PR468 catalogue, Windows package build — all SUCCESS.

The Run #581 job logs were inspected, not just the run summary. Both jobs completed successfully:
- \`real-paddleocr-invoice-acceptance\`: pinned PaddleOCR dependencies installed; actual PaddleOCR ran on the generated invoice image; all 10 assertions passed.
- \`isolated-postgres-runtime-browser\`: isolated PostgreSQL and approved migrations, JS syntax, Maven build/tests, two actual Spring Boot instances, authenticated Chromium/two-instance session and persisted-data acceptance, and browser artifact upload all passed.
- The browser log records **152 focused F-156–F-166 assertions passed**. It also records PO/requisition lifecycle, multi-line GRN inspection/posting, excess-receipt approval, invoice total/duplicate/GRN matching, scheme and landed-cost analytics, payment modes/allocations/reversal/ageing, concurrent allocation and supplier-ledger serialization, invoice reversal, and the actual Supplier Invoice UI Link GRN flow.
- The previously failing Link GRN browser assertion now waits for the Existing GRN Allocations table, not the invoice-line table. The actual UI action and persisted allocation both passed.

### Feature-by-feature evidence register (105 IDs)

Status labels describe evidence on the audited head, not product-owner acceptance. “Verified” means a named runtime assertion exists in Run #581; “Partial” means code exists but a material part of the requirement or edge coverage is absent; “Source only” means implementation is present but this run did not prove the complete requirement.

| ID | Locked requirement | Current evidence status | Audit note |
|---|---|---|---|
| F-156 | Medicine requirement | Verified | Multi-line requisition creation and reload. |
| F-157 | Current available stock | Verified | Branch-scoped stock estimate and read-only UI field. |
| F-158 | Minimum stock level | Verified | Medicine reorder master value displayed read-only. |
| F-159 | Reorder quantity | Verified | Server-derived and recalculated on revision. |
| F-160 | Expected demand | Verified | Branch sales-based demand calculation, with adjustment/revision assertions. |
| F-161 | Preferred supplier | Verified | Captured and persisted on requisition line. |
| F-162 | Requested quantity | Verified | Positive line quantity and multi-line persistence. |
| F-163 | Requesting branch | Verified | Authenticated branch context persisted and asserted. |
| F-164 | Requested by | Verified | Authenticated requester persisted and rendered. |
| F-165 | Approval status | Verified | Submit/approve/reject/return reason and decision metadata exercised. |
| F-166 | Requisition history | Verified | Before/after revision, actor, reason and append-only DB trigger tested. |
| F-167 | Purchase order number | Verified | Generated/supplied PO reference persisted in tested lifecycle. |
| F-168 | Supplier | Verified | Supplier/branch ownership and PO supplier tested. |
| F-169 | Order date | Source + runtime | Date persisted; no independent date-boundary/time-zone test. |
| F-170 | Expected delivery date | Verified | Create and draft amendment date persisted. |
| F-171 | Medicine lines | Verified | Multi-line PO persisted and reloaded. |
| F-172 | Batch requirements, where known | Verified | Batch requirement saved and shown in PO history fixture. |
| F-173 | Quantity | Verified | Ordered quantities and requisition ceiling tested. |
| F-174 | Free quantity expectations | Verified | PO scheme/free quantity persisted; Buy-X-Get-Y calculation tested. |
| F-175 | PTR/PTS | Verified | Both commercial values persisted and amendment tested. |
| F-176 | Discount | Verified | Percentage discount and fixed scheme line basis tested. |
| F-177 | Scheme | Verified | Eligible fixed/percentage/quantity schemes applied; invalid/expired/wrong-medicine rejected. |
| F-178 | GST | Source + runtime | GST rate and invoice tax arithmetic exercised; broad intra/inter-state tax cases remain untested. |
| F-179 | Expected total | Verified | Amended PO total checked against corrected discount/scheme-before-GST calculation. |
| F-180 | Terms and conditions | Verified | Draft PO terms amended and persisted. |
| F-181 | Purchase order approval | Verified | Approval, rejection reason, distinct REJECTED status and actor history tested. |
| F-182 | Partial order receipt | Verified | Partial multi-line GRN receipt and subsequent outstanding state tested. |
| F-183 | Outstanding order quantity | Verified | Per-line outstanding quantities reconciled after receipt/rejection/damage. |
| F-184 | Purchase order cancellation | Partial | Draft cancellation is used in fixture cleanup; cancellation after partial receipt and its supplier/stock consequences are not proven. |
| F-185 | Purchase order amendment | Verified | Draft amendment updates delivery, terms and multiple commercial lines; history records reason. |
| F-186 | Purchase order history | Verified | Rejection, amendment and approval actor/reason history endpoints tested; full user-facing history navigation coverage is narrower. |
| F-187 | Select purchase order | Verified | PO selector and source-line linkage tested; explicit PO vs DIRECT_INVOICE source lineage migration passed. |
| F-188 | Receive full or partial quantities | Verified | Multi-line partial receipt and per-line short/accepted quantity reconciliation tested. |
| F-189 | Scan barcode | Partial | Barcode is captured as a field; physical scanner/hardware workflow and scanner-specific acceptance are not tested. |
| F-190 | Capture batch number | Verified | Batch stored through GRN inspection and stock posting. |
| F-191 | Capture manufacturing date | Verified | GRN line field and inspection request persist date; no date-boundary matrix. |
| F-192 | Capture expiry date | Verified | GRN line expiry persisted; OCR generated fixture also parsed expiry. |
| F-193 | Capture MRP | Verified | GRN line MRP persisted in the multi-line fixture. |
| F-194 | Capture received quantity | Verified | Each GRN line's received quantity persisted and reconciled. |
| F-195 | Capture free quantity | Source + runtime | Field and stock/PO model exist; broad partial-free-receipt combinations not proven. |
| F-196 | Record damaged quantity | Verified | Damaged units excluded from accepted stock in multi-line GRN test. |
| F-197 | Record short quantity | Verified | Short quantity recalculated from PO outstanding and persisted. |
| F-198 | Record excess quantity | Verified | Excess requires a separate reason; authorized excess posts once and records reason. |
| F-199 | Record wrong medicine | Source only | API supports wrong-medicine flag and zero accepted quantity; dedicated negative runtime assertion not evidenced in Run #581 log. |
| F-200 | Record rejected quantity | Verified | Rejected units excluded from saleable stock in multi-line GRN test. |
| F-201 | Record cold-chain condition | Partial | Header status is captured; breach evidence, temperature readings, corrective action and release approval are not proven. |
| F-202 | Record supplier delivery document | Source + runtime | Attachment reference and secure business/branch storage path exist; complete download/access negative matrix remains open. |
| F-203 | Attach photographs | Source only | Photo-path support exists; actual image upload, retrieval, file-signature and branch-isolation acceptance are not proven. |
| F-204 | Inspection and acceptance | Verified | Per-line inspection and accepted/rejected/damaged quantity reconciliation tested. |
| F-205 | GRN approval | Verified | Approval and posting of inspected multi-line GRN tested. |
| F-206 | Post accepted quantity into inventory | Verified | Stock ledger and batch balance match accepted quantity; rejected/damaged excluded. |
| F-207 | Supplier invoice number | Verified | Invoice number stored and duplicate detection tested. |
| F-208 | Invoice date | Verified | Invoice date persisted; OCR date extraction tested on generated fixture. |
| F-209 | Supplier GSTIN | Verified | GSTIN snapshot persisted; OCR GSTIN extraction tested on generated fixture. |
| F-210 | Supplier drug licence information | Verified for invoice snapshot | PR472 run #53154505968 asserts invoice persistence of supplier drug-licence number, licence type and validity snapshot, plus exact uploaded document reference and branch-scoped download. OCR extraction of licence details from invoice images is not claimed. |
| F-211 | Invoice upload | Source + runtime | Attachment upload and controlled OCR-engine fallback preserve document under business/branch. |
| F-212 | PDF/JPEG/image upload | Verified for structural validation matrix; real supplier-document OCR remains partial | PR472 run #53154505968 passed nine `PharmacyInvoiceOcrControllerPdfValidationTest` cases covering valid PNG/JPEG, extension/MIME mismatches, undecodable signature payloads, valid PDF, truncated/header-only PDF, MIME mismatch, zero-page PDF and the 100/101-page boundary. Multi-page synthetic PDF OCR also passed six assertions. This does not prove extraction accuracy on the actual photographed supplier invoice. |
| F-213 | OCR extraction | Partial | Run #585 passed 15 actual PaddleOCR assertions on one generated PNG. Header and selected line fields parse; real supplier-issued layout accuracy is not established. |
| F-214 | Medicine matching | Partial | OCR candidate requires explicit Medicine Master selection; fuzzy/ambiguous/duplicate catalogue matching matrix not tested. |
| F-215 | Batch extraction | Partial | Generated fixture batch extraction passed; real supplier batch formats not tested. |
| F-216 | Quantity extraction | Partial | Generated fixture quantity extraction passed; decimal/locale/column variation not tested. |
| F-217 | Rate extraction | Verified on generated fixture | Actual PaddleOCR generated fixture parsed purchase rate 1.50; real supplier layout and numeric-column variation remain unverified. |
| F-218 | Discount extraction | Partial / fail-safe | PaddleOCR merged the printed zero discount into the MRP token; parser returned null rather than inventing zero. This is an observed extraction limitation, retained as a human-review gap. |
| F-219 | Scheme extraction | Partial — explicit-label parser verified | `parse_scheme_metadata` extracts explicitly labelled Scheme/Offer Code and Scheme/Offer Type (including Buy X Get Y, percentage and fixed discount); unknown discount-only text fails closed. The OCR acceptance script asserts these cases and document-level propagation. PR472 run #53154505968 passed these assertions. Actual photographed-invoice scheme extraction and unlabelled/free-quantity interpretation remain unverified; human review remains mandatory. |
| F-220 | GST extraction | Verified on generated fixture | Actual PaddleOCR parsed GST rate 5% and header GSTIN; real supplier layouts and CGST/SGST/IGST column extraction remain unverified. |
| F-221 | HSN extraction | Partial — parser implemented | The Indian distributor-layout parser now extracts 4–8 digit HSN tokens and the page-1/page-2 deterministic regressions assert HSN values. Actual PaddleOCR extraction from the uploaded photographs remains unverified until the image fixtures are run through the OCR engine. |
| F-222 | Invoice total validation | Verified | Supplier-declared total is separately stored and compared with calculated total using ₹0.02 tolerance; mismatch rejected. |
| F-223 | GRN matching | Verified for tested split case | Run #584/#585 allocated one invoice line across two posted GRNs, matched a second line, posted the invoice and verified allocation totals. Other batch/expiry and free-quantity combinations remain open. |
| F-224 | Purchase order matching | Verified with edge gap | Medicine/commercial terms and cumulative paid/free quantity limits are checked; repeated medicine lines with differing PO terms and split allocations need additional adversarial cases. |
| F-225 | Duplicate invoice detection | Verified | Duplicate supplier invoice number rejected within supplier/business/branch scope. |
| F-226 | Tax calculation | Source + runtime | Taxable value and GST totals reconcile in tested case; broader tax types, rounding and place-of-supply combinations remain open. |
| F-227 | Freight and additional charges | Verified | Freight included in declared/calculated payable and persisted landed-cost allocation. |
| F-228 | Other landed-cost charges | Verified | Other charges included and allocated in tested single-line case. |
| F-229 | Invoice posting | Verified | Posting requires posted GRN and full paid/free quantity allocation; creates one payable and no duplicate stock. |
| F-230 | Invoice cancellation with authorization | Verified for tested cases | Draft cancellation reason and posted reversal tested, including payment-voucher block, blocked stock, duplicate reversal rejection, and a split-GRN invoice reversed with exact batch-level stock and payable ledger totals. |
| F-231 | Buy X get Y free | Verified | Ten purchased units at 5+1 scheme produce two free units. |
| F-232 | Percentage discount | Verified | Active eligible 5% scheme applied to PO line; wrong/expired scope rejected. |
| F-233 | Fixed discount | Verified | Fixed ₹2 discount applied once per eligible line, not multiplied by unit quantity. |
| F-234 | Free quantity | Verified | Buy-X-Get-Y free quantity calculation persisted. |
| F-235 | Scheme amount | Verified | Fixed amount persisted and cannot exceed discounted line value. |
| F-236 | Manufacturer promotion | Verified | Promotion source persisted and included in tested profitability output. |
| F-237 | Distributor promotion | Verified | Distributor scheme source exercised by fixed and quantity scheme fixtures. |
| F-238 | Bonus stock | Partial | BONUS_STOCK shares the free-quantity resolver; separate bonus-stock lifecycle/accounting and stock-ledger acceptance is not proven. |
| F-239 | Purchase price variance | Verified with limits | Purchase-price history and prior-rate variance are returned; multi-currency/time-period and outlier handling not tested. |
| F-240 | Landed cost | Verified for tested cases | Multi-line net-value allocation reconciles ₹10.01 freight and ₹5.01 other charges exactly; residual cents are assigned to the final line. Zero-value fallback remains a separate edge case. |
| F-241 | Purchase margin | Verified, indicative | Margin calculated from MRP less pre-GST effective landed cost; it explicitly excludes overhead and final tax treatment. |
| F-242 | Effective cost per unit | Verified for tested cases | Effective pre-GST unit costs asserted for two invoice lines with proportional landed-cost allocation; free-unit valuation variants remain open. |
| F-243 | Supplier-wise price comparison | Verified for fixture | Supplier comparison returned; broader historical comparable-product and date filters not tested. |
| F-244 | Scheme profitability analysis | Verified, indicative | Gross margin and scheme benefit tested; not a complete accounting profitability statement. |
| F-245 | Full payment | Verified | Full settlement of two posted invoices clears branch outstanding. |
| F-246 | Partial payment | Verified | Partial payment reduces invoice outstanding and ageing. |
| F-247 | Multiple invoice payment | Verified | One voucher allocates to two posted invoices and posts. |
| F-248 | Advance payment | Verified | Unallocated advance posts without reducing invoice-specific outstanding. |
| F-249 | Unallocated payment | Verified | Advance remains unallocated supplier credit in ledger. |
| F-250 | Payment allocation | Verified | Over-allocation rejected; concurrent allocation race permits only one competing allocation. |
| F-251 | Cash payment | Verified | CASH voucher persisted; reversal tested in shared payment lifecycle. |
| F-252 | Bank payment | Verified | BANK voucher persisted; bank statement reconciliation is not included. |
| F-253 | UPI payment | Verified | UPI requires and persists transaction reference/UTR. |
| F-254 | NEFT/RTGS/IMPS reference | Verified | Each electronic mode requires and persists reference. |
| F-255 | Cheque payment | Verified | Cheque number required and shown in UI; clearing/bounce lifecycle not proven. |
| F-256 | Payment voucher | Verified | Voucher number, mode, amount, reference and status persisted. |
| F-257 | Payment approval | Verified | Maker-checker prevents creator self-approval; independent approver path tested. |
| F-258 | Payment cancellation/reversal | Verified for tested cases | Posted payment reversal creates traceable reversal and restores outstanding; cheque cancellation/bounce variants remain open. |
| F-259 | Supplier outstanding calculation | Verified with scope caveat | Branch invoice outstanding and supplier-wide ledger balance are returned separately; cross-branch reconciliation semantics require a dedicated multi-branch test. |
| F-260 | Invoice ageing | Verified for tested cases | Architecture explicitly requires invoice ageing. API returns invoice-date age in calendar days; new runtime assertions compare every invoice age to PostgreSQL and reconcile all five ageing bucket totals to invoice outstanding balances. Contractual due-date overdue ageing is a separate feature and is not implied by the current requirement. |

### Findings that need correction or further evidence

1. **F-260 ageing basis needs a product-policy decision, not an assumed defect.** The current SQL calculates `age_days = CURRENT_DATE - invoice_date`; the locked checklist says “Payment ageing” but does not state whether buckets mean invoice age or overdue age. Supplier master payment terms exist but are not used in the current calculation. Confirm the intended basis before changing it; label the present output as invoice-ageing in the meantime.
2. **F-223 split allocation is now verified for the tested case.** Run #584/#585 proves one invoice line distributed over two posted GRNs, another invoice line matched to the first GRN, invoice posting and split-GRN reversal. Different batches/expiry dates for a single invoice line and free-quantity splits remain to be tested.
3. **F-240/F-242 multi-line allocation is now verified for the tested case.** Two equal-net-value invoice lines reconciled freight and other charges to the cent and asserted effective unit costs. Zero-net-value accepted-quantity fallback and unequal weights still need dedicated coverage.
4. **F-213–F-221 OCR is materially partial.** Run #585 asserts actual PaddleOCR extraction of invoice number/date/GSTIN/grand total, medicine label, batch, expiry, paid/free quantity, purchase rate, MRP, GST rate and amount. It also proves the printed zero discount can be merged into the MRP token, leaving discount null. Scheme and HSN extraction are absent. OCR remains low-confidence and mandatory-review; it is not safe for auto-posting.
5. **Representative supplier invoices are missing.** No supplier-issued invoice samples were present in the repository test fixtures. Accuracy on rotated, skewed, low-resolution, multi-page and supplier-specific formats cannot be responsibly certified without anonymized samples from actual suppliers.
6. **F-189/F-201/F-203 operational acceptance is incomplete.** Barcode is a text input rather than a tested scanner workflow; cold-chain status lacks a tested breach/remediation/release path; inspection-photo upload/retrieval and attachment security are not demonstrated.
7. **F-259 cross-branch ledger semantics need a multi-branch proof.** API intentionally exposes both branch outstanding and supplier-wide ledger balance. A test must establish the intended supplier ledger aggregation and reconciliation across branches.
8. **Cross-business/branch child-ID adversarial tests remain incomplete.** Existing checks cover invalid supplier scope and normal active-branch flows, but do not comprehensively attempt foreign requisition/PO/GRN/invoice/payment line IDs, attachment IDs and allocation IDs against every mutation endpoint.
9. **PO cancellation after receipt remains unproven.** Draft cancellation fixture cleanup is not evidence for cancellation after a partial receipt; that path needs an explicit policy and test.
10. **No merge or live database operation occurred.** Run #581 used isolated PostgreSQL. PR #19 remains open and unmerged.

### Next verification sequence

1. Add zero-net-value landed-cost fallback and unequal-weight/rounding regression cases.
2. Add adversarial branch/business isolation tests for nested line IDs and attachment/GRN/payment allocations.
3. Confirm F-260 invoice-ageing vs due-date overdue-ageing policy before changing the calculation.
4. Obtain anonymized real supplier invoice samples (PDF/JPEG; multiple suppliers and at least one multi-page/low-quality example) and validate OCR field-by-field before expanding extraction rules.
5. Extend barcode, cold-chain breach and inspection-photo acceptance where the operational hardware/workflow is available.

**Current conclusion:** CI is green on the audited head and substantial procurement flows are verified, but the feature register is not 105/105 complete. The largest remaining risks are OCR field/layout accuracy, split invoice-to-GRN allocation evidence, multi-line landed-cost rounding, ageing basis, and adversarial cross-branch security coverage. This is a source-backed feature-by-feature audit; it does not grant product-owner acceptance or merge approval.


## Run #585 — 2026-12-31 — latest regression checkpoint

**Head:** \`240f5b3c9d96198bd6c08e83c31e7388e12524c3\`  
**Run:** [#585 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52968610450)

- PostgreSQL/runtime/browser job: SUCCESS. Clean schema/migrations, JavaScript syntax, Maven, two Spring Boot instances, authenticated Chromium, persisted data and artifact upload passed.
- Browser evidence: one invoice line split across two GRNs; second line matched to first GRN; exact freight/other landed-cost allocation and residual cents; two effective unit costs; split-GRN invoice reversal with exact stock batches and supplier ledger; 158 focused F-156–F-166 assertions.
- Actual PaddleOCR generated-invoice acceptance: **15 assertions passed**. The discount assertion deliberately verifies fail-safe null behaviour when OCR merges the printed zero into the MRP token. It does not claim successful discount extraction.
- Run #584’s browser job also passed the new split-GRN and multi-line landed-cost tests; its OCR job failed only because the initial test expected a zero discount that PaddleOCR did not separately return. The assertion was changed to verify the safe unknown/null result; Run #585 then passed.
- This is generated-fixture evidence, not real supplier invoice format certification.

**Updated disposition:** F-223 split allocation and F-230 split-GRN reversal are verified for the tested same-batch/expiry case. F-240 multi-line landed-cost allocation and F-242 multi-line effective unit cost are verified for equal line weights and residual-cent handling. F-218 discount extraction remains partial. Real supplier invoice samples, zero-value fallback, unequal-weight allocation, and security/operational edge cases remain open.


## Supplier Sample 001 — parser evidence and remaining image-fixture work

The user supplied two photographs showing a two-page Indian distributor GST invoice. The visible table structure is Qty / Pack / Product / Batch / Exp. / HSN / MRP / Rate / Dis / SGST / CGST / Amount. The OCR parser now has a dedicated conservative path for this column order. It preserves absent batch/expiry as null, emits HSN, separates MRP/rate/discount amount and SGST/CGST, and retains mandatory human review.

Run #592 passed the parser regression on transcribed rows from page 1 and page 2 (22 assertions) plus the missing batch/expiry case (7 assertions). This is deterministic parser evidence, not PaddleOCR-on-the-photographs evidence. The two binary redacted image fixtures have not yet been committed to the repository. Therefore:
- F-221 moves from Gap to Partial — parser implemented; real image extraction still needs validation.
- F-218 remains partial because the current PaddleOCR output can merge the printed discount token into MRP.
- F-219 remains a gap: no reliable scheme code/type extraction has been implemented.
- The two photographed pages are one supplier/layout sample, not evidence of broad supplier-format accuracy.

The photograph totals appear to show subtotal ₹13,066.27 plus GST ₹653.34 = ₹13,719.61 while grand total is ₹13,720.00, with add/less ₹0.00. Treat this ₹0.39 as a manual reconciliation item; do not silently round or post it without an explicit tolerance/reconciliation rule.


## F-260 clarification — invoice ageing versus due-date ageing

The architecture specification explicitly lists **invoice ageing** as a required report. The implementation's `CURRENT_DATE - invoice_date` calculation therefore matches the documented requirement; it should not be labelled a defect merely because supplier credit terms are not used. New runtime assertions now compare each returned `age_days` value with PostgreSQL's calendar-day calculation and reconcile each of the five ageing bucket totals against the invoice-level outstanding amounts. Contractual overdue ageing based on payment terms would be an additional requirement and must not silently replace invoice ageing.

## Run #605 — 2026-12-31 — landed-cost weighting and current-head CI

**Head:** `9dea8d095653d596818d86f9c9fa663cbae31695`  
**Run:** [#605 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52981397596)

- Isolated PostgreSQL/runtime/browser job: SUCCESS. Schema setup, browser module syntax, Maven build/tests, two Spring Boot instances, authenticated Chromium/two-instance session and persisted-data acceptance all passed.
- Real PaddleOCR generated-invoice acceptance: **15 assertions passed**, including invoice number/date, GSTIN, grand total, medicine candidate, batch, expiry, paid/free quantity, purchase rate, MRP, GST rate and line amount. The zero-discount merge remains safely unknown/null and human review remains required.
- F-156–F-166 focused requisition acceptance: **171 assertions passed**.
- **F-240 unequal-weight case:** verified NET_LINE_VALUE weighting. Freight allocations ₹2.50/₹7.50 and other-charge allocations ₹1.25/₹3.75 for the two invoice lines.
- **F-240 zero-value fallback:** verified ACCEPTED_QUANTITY weighting. Freight allocations ₹2.50/₹7.50 and other-charge allocations ₹1.25/₹3.75.
- **F-242:** both new cases asserted expected effective pre-GST unit costs for each line.
- Inherited current-head PR checks also completed successfully: PR459/PR460 Backend and Safety #607; PR460 PostgreSQL/Browser/SMTP/HTTPS #506; PR464 Windows Startup #410; PR468 Medicine Family/Variants/Substitutes #450; PR471 Runtime/Browser #642; PR471 Business/Branch Foundation #445; Windows package build #576.

**Updated disposition:** F-240 is verified for equal and unequal positive line values, accepted-quantity fallback when all line values are zero, and residual-cent handling in the tested cases. F-242 is verified for effective unit-cost calculations across those cases. This does not close the other open F-156–F-260 security, OCR, operational or cross-branch evidence gaps listed above.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.

## Run #613 — 2026-12-31 — adversarial business/branch isolation

**Head:** `cd4f6e944ba64559868f55ff60bee3ea4cfc3315`  
**Run:** [#613 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52983233890)

- Isolated PostgreSQL/runtime/browser job: SUCCESS. Clean schema/migrations, browser syntax, Maven tests, two Spring Boot instances, authenticated Chromium acceptance and browser artifact upload all passed.
- Focused F-156–F-166 regression remained green: **182 assertions passed**.
- New adversarial assertions passed for:
  - GRN creation with a purchase-order header from another branch of the same business.
  - GRN creation with a supplier-invoice header from another business/branch.
  - GRN creation with an invoice-line ID belonging to a different invoice/business.
  - GRN creation with a PO-line ID belonging to another branch while the PO header is in the active branch.
  - GRN inspection with a line ID from another GRN/branch.
  - GRN inspection with an inspection-photo attachment ID from another branch.
  - Supplier invoice creation with an attachment ID from another branch.
  - Supplier payment allocation with a supplier-invoice ID from another business/branch.
  - Payment reversal with a voucher ID from another branch.
  - GRN read and attachment download attempts against records from another branch; no record content was disclosed.
- **Production correction:** attachmentPath previously used queryForMap for an out-of-branch attachment ID, which rejected access but surfaced an uncontrolled server error. It now performs an explicit scoped existence check and returns a controlled validation rejection. The supplier-invoice attachment isolation assertion passed after this change.
- Inherited checks on this head also passed: PR471 Runtime/Browser #658 and #657; PR471 Business/Branch #453; PR460 PostgreSQL/Browser/SMTP/HTTPS #514; PR459/PR460 Backend/Safety #615; PR468 Medicine Family/Variants/Substitutes #458; PR464 Windows Startup #418; Windows package build #584.

**Updated disposition:** the tested nested PO/GRN/invoice/payment/attachment references are now verified against the adversarial cross-branch/business cases above. This is not a complete proof for every mutation endpoint or every nested child ID. Remaining work includes a systematic endpoint-by-endpoint negative matrix, foreign requisition and payment-allocation child IDs, and successful inspection-photo upload/retrieval plus file-signature and path-isolation tests. F-202/F-203 therefore remain partial rather than fully verified.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.


## Run #619 — 2026-12-31 — requisition and payment-allocation isolation

**Head:** `7f65b599df5f187561b9b0e273c1a1b173a22d6b`  
**Run:** [#619 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52985329853)

- Isolated PostgreSQL/runtime/browser acceptance passed, including clean schema/migrations, Maven verification, two Spring Boot instances, authenticated Chromium and persisted-data checks.
- Focused F-156–F-166 acceptance passed with **189 assertions**.
- Requisition isolation checks passed:
  - A sibling-branch requisition is not disclosed by the detail endpoint.
  - Its history endpoint rejects the foreign requisition ID.
  - Purchase-order creation rejects an approved requisition belonging to a sibling branch.
- **Production correction:** purchase-order creation previously used `queryForMap` for the scoped approved-requisition lookup. A foreign branch ID was rejected, but the missing row surfaced as an uncontrolled server error. The lookup now preserves `FOR UPDATE` and returns a controlled validation rejection when no approved requisition exists in the active branch.
- Payment-allocation isolation checks passed:
  - Approval rejects a persisted allocation to an invoice owned by another business.
  - Approval rejects a persisted allocation to an invoice owned by a sibling branch.
  - Both rejected vouchers remain `PENDING_APPROVAL`; no payment posting occurs.
- **Production correction:** payment approval now revalidates every persisted allocation against the voucher supplier, business, branch and posted-invoice status before calculating or posting the payment. The subsequent invoice-lock query is also scoped to those same ownership attributes.

**Inherited current-head checks:** PR459/PR460 Backend and Safety #621; PR460 PostgreSQL/Browser/SMTP/HTTPS #520; PR464 Windows Startup #424; PR468 Medicine Family/Variants/Substitutes #464; PR471 Runtime/Browser #669 and #670; PR471 Business/Branch Foundation #459; Windows package build #590 — all SUCCESS.

**Remaining boundary:** requisition lines are not accepted by client-supplied line ID in the current API; PO creation consumes a scoped requisition header and matches medicines against its own child rows. Therefore this run verifies the exposed header-reference attack surface, not a nonexistent requisition-line-ID mutation API. Payment allocation child rows are revalidated at approval, but the broader endpoint-by-endpoint security matrix is still open.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.


## Run #622 — 2026-12-31 — procurement attachment signature and retrieval acceptance

**Head:** `b5574ebab6a14a1ae29e7eaa4c68a1d77df64b64`  
**Run:** [#622 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52986409237)

- Isolated PostgreSQL/runtime/browser acceptance passed. The focused F-156–F-166 suite passed with **192 assertions**.
- Added actual multipart upload and byte-for-byte retrieval coverage for a supplier PDF and an inspection PNG.
- Added a negative upload case proving a text file renamed as `.pdf` and labelled `application/pdf` is rejected.
- Inspection-photo acceptance now verifies upload, attachment of the returned ID to a GRN line, persistence of that reference on the GRN response, and byte-for-byte download from the active branch.
- Existing cross-branch attachment download and foreign inspection-photo reference rejection tests remain green.
- **Production correction:** attachment upload previously trusted the filename extension and client-provided MIME type. It now requires an extension/MIME pairing and validates the file signature for PDF, PNG, JPEG and WebP before storage. Stored bytes are written only after signature validation.
- The tested PDF/PNG cases passed. JPEG and WebP signature branches are implemented but still need dedicated positive and negative fixture coverage; full malware scanning and content-disarm/reconstruction are not claimed.

**Inherited current-head checks:** PR459/PR460 Backend and Safety #624; PR460 PostgreSQL/Browser/SMTP/HTTPS #523; PR464 Windows Startup #427; PR468 Medicine Family/Variants/Substitutes #467; PR471 Runtime/Browser #675 and #676; PR471 Business/Branch Foundation #462; Windows package build #593 — all SUCCESS.

**Updated disposition:** F-202/F-203 have stronger runtime evidence for active-branch upload, retrieval, attachment reference persistence, cross-branch rejection and file-signature validation. They remain partial until JPEG/WebP fixture coverage, broader attachment mutation-path isolation and additional operational photo workflows are proven.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.


## Run #624 — 2026-12-31 — JPEG and WebP attachment acceptance

**Head:** `ca983597eaf1f5af31cf87554802cda16f8277bd`  
**Run:** [#624 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52988487708)

- Focused F-156–F-166 runtime acceptance passed with **196 assertions**.
- Added positive JPEG and WebP inspection-photo uploads and byte-for-byte retrieval checks.
- Added negative JPEG and WebP tests proving text content cannot be accepted merely by using the corresponding extension and MIME type.
- Existing PDF/PNG positive retrieval and fake-PDF rejection tests continue to pass.
- The runtime suite now covers all four implemented signature branches (PDF, PNG, JPEG, WebP) with positive/negative evidence. This is signature-level validation, not full media decoding, malware scanning or content-disarm/reconstruction.

**Inherited current-head checks:** PR459/PR460 Backend and Safety #626; PR460 PostgreSQL/Browser/SMTP/HTTPS #525; PR464 Windows Startup #429; PR468 Medicine Family/Variants/Substitutes #469; PR471 Runtime/Browser #679 and #680; PR471 Business/Branch Foundation #464; Windows package build #595 — all SUCCESS.

**Updated disposition:** F-202/F-203 attachment format handling now has positive/negative signature tests for PDF, PNG, JPEG and WebP, byte-for-byte retrieval tests for PDF/JPEG/WebP, and photo-reference persistence coverage for PNG. Remaining work includes stronger decoded-image validation, upload rollback/orphan-file handling, and systematic attachment authorization checks across all mutation endpoints.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.


## Run #628 — 2026-12-31 — cold-chain posting hold

**Head:** `0687b6231745be696d797a3bec10818ca76a13e6`  
**Run:** [#628 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52990055160)

- Focused F-156–F-166 runtime acceptance passed with **202 assertions**.
- Added a server-side GRN posting guard: receipts with `BREACHED` or `PENDING_VERIFICATION` cold-chain status cannot be approved and posted.
- Runtime tests create both kinds of GRN, complete line inspection, attempt approval, and verify:
  - Approval returns a controlled conflict.
  - No branch stock quantity is added.
  - GRN remains `PENDING_INSPECTION`.
  - Original cold-chain status is retained.
- `MAINTAINED` and `NOT_APPLICABLE` are not blocked by this guard.
- This is a **safety hold**, not a complete cold-chain workflow. Temperature readings, breach evidence, corrective action, authorized release approval, and audit of release decisions remain unimplemented/unverified. The blocked GRN currently needs an operational resolution path before it can be posted.

**Inherited current-head checks:** PR459/PR460 Backend and Safety #630; PR460 PostgreSQL/Browser/SMTP/HTTPS #529; PR464 Windows Startup #433; PR468 Medicine Family/Variants/Substitutes #473; PR471 Runtime/Browser #687 and #688; PR471 Business/Branch Foundation #468; Windows package build #599 — all SUCCESS.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.


## Run #630 — 2026-12-31 — partial purchase-order cancellation after receipt

**Head:** `7e2af0e15e1f242b44680e063031c8dce5aa0e25`  
**PR472 runtime run:** [#52992159202 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52992159202)  
**PR471 inherited runtime run:** [#52992166762 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52992166762)

- The corrected isolated fixture creates and approves a purchase order, posts a partial GRN receipt, then cancels only the remaining PO balance.
- Runtime assertions verify the received quantity remains unchanged, outstanding quantity becomes zero, existing stock is unchanged by cancellation, supplier ledger is unchanged, and the cancellation reason is retained in the audit event.
- The prior failing test had reused a PO whose remaining balance had already been consumed by later test steps. The replacement fixture isolates the partial-receipt cancellation lifecycle; this corrects the test setup rather than weakening the production guard.
- PR472 runtime job passed schema/migration setup, browser syntax, Maven tests, two actual Spring Boot instances, authenticated Chromium, cross-instance session and persisted-data acceptance, and artifact upload. PaddleOCR generated-invoice acceptance also passed.
- All nine workflows associated with this head completed successfully, including PR471 runtime/browser, PR472 runtime, backend/safety, business/branch, medicine-family, Windows startup, Windows package, and PostgreSQL/browser/SMTP/HTTPS checks.

**Updated disposition:** F-184 is now runtime-verified for cancellation of the remaining balance after a posted partial receipt in the tested lifecycle. This does not establish every cancellation edge case (for example, pending GRNs, concurrent receipt/cancellation races, or all status transitions); those remain subject to the broader PO lifecycle matrix.

**PR status:** PR #19 remains open and unmerged. No live database operation or merge was performed.


## F-201 remediation release — 2026-12-31

**Implementation head:** `c0564e8ccc7ad9bbfaa7cb1c59acbd4d1e3990a3`  
**PR472 runtime run #641:** [SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/52999385220)

The earlier cold-chain posting hold prevented stock posting for `BREACHED` and `PENDING_VERIFICATION`, but had no documented path to resolve the hold. The following additive workflow is now implemented:

- A branch-scoped `pharmacy_grn_cold_chain_releases` table stores observed minimum/maximum temperatures, an evidence reference, corrective action, release reason, releasing user and timestamp. The table is protected by branch RLS.
- An authorised `APPROVE` operation can release only a GRN currently in `PENDING_INSPECTION` with `BREACHED` or `PENDING_VERIFICATION` status. Inverted temperature observations are rejected.
- Release requires an evidence reference, corrective action and explicit release reason. It changes the GRN cold-chain status to `MAINTAINED` and writes a `COLD_CHAIN_RELEASED` procurement audit event.
- The GRN inspection UI exposes the release action only for the two held states. The response includes the recorded release details.
- Runtime acceptance exercises both held states, rejects inverted temperature ranges, verifies persisted evidence/corrective action and confirms the audit event.

**Verification:** PR472 runtime run #641 passed the clean PostgreSQL migration setup, browser module syntax, Maven build/tests, two Spring Boot instances, authenticated Chromium/two-instance/persisted-data acceptance, and generated-invoice PaddleOCR acceptance. The PR471 runtime/browser workflow on the same head also passed. The inherited PR460 PostgreSQL/Browser/SMTP/HTTPS workflow was still running at the time of this audit update and is not counted as passed here.

**Updated disposition:** F-201 now has a tested hold, remediation record and authorised release path. The release action records observations and evidence reference; it does not itself establish that the observed temperatures meet a medicine-specific validated excursion limit, nor does it replace product-specific quality review. Hardware logger integration and independent maker-checker release separation remain unverified. F-201 is therefore **improved and runtime-verified for the implemented path, not fully closed**.

No live database was modified. The new migration was applied only in isolated CI. PR #19 remains open and unmerged.


## F-219 — conservative OCR scheme metadata extraction — 2026-12-31

**Implementation head:** `fc1328d8c2fe600e351da09c2914f3832e74df93`  
**PR472 runtime run:** [#53000227490 — SUCCESS](https://github.com/aktiwary1111/DLMPharmacy/actions/runs/53000227490)

The OCR parser now extracts supplier scheme codes and supported scheme types only when the text contains explicit scheme/offer labels. Supported normalized types are `BUY_X_GET_Y`, `PERCENT_DISCOUNT`, `FIXED_DISCOUNT`, `FREE_QUANTITY`, and `BONUS_STOCK`. The parser does not infer a scheme from a discount amount; unlabelled/ambiguous text returns null scheme metadata. Explicitly labelled metadata is also attached to parsed line candidates where present.

The PaddleOCR acceptance run passed:
- Five deterministic assertions for labelled scheme code/type extraction, type normalization and fail-closed handling of unlabelled discount text.
- Existing generated-invoice PaddleOCR acceptance (15 assertions).
- Isolated PostgreSQL/browser runtime acceptance, including the F-201 cold-chain release flow, passed on this head.

**Updated disposition:** F-219 is **partially implemented and verified for explicit labelled scheme metadata**. This does not prove extraction of implicit scheme codes embedded in supplier-specific table columns, scheme eligibility, or scheme application to invoice lines. Those remain open and require representative supplier invoice samples and layout-specific acceptance. The generated fixture is not a certification of real supplier layouts.

PR #19 remains open and unmerged; no live database operation or merge was performed.


## Run #631 — 2027-01-01 — supplier-ledger scope and attachment rollback

**Head:** `ee45ee6aa781191bc93e6355d83d6e044241967f`

- **F-259 supplier-ledger branch semantics:** runtime assertions verify that a supplier-wide ledger balance includes a posted transaction from a sibling branch, while the active-branch invoice list and invoice outstanding exclude that sibling-branch invoice. These are intentionally different scopes: supplier ledger is supplier-wide; invoice outstanding is branch-specific. The earlier failed fixture was corrected to set both required `business_id` and `branch_id`; it was a fixture attribution defect, not evidence that the production ledger should be narrowed to one branch.
- **F-202/F-203 attachment rollback:** the production attachment-storage path now removes the newly written file if metadata persistence fails. A PostgreSQL failure-injection trigger forces the metadata insert to fail; the Chromium runtime test verifies the API failure, absence of the orphaned file and absence of an attachment metadata row. The test passed on this head.
- **CI:** the PR472 runtime workflow and the inherited PR471 runtime workflow triggered by push both completed successfully. The seven pull-request workflow runs associated with this head also completed successfully. PR #19 remains open and unmerged.

## 2027-01-01 — real photographed invoice diagnostic (not yet PaddleOCR acceptance)

The two user-approved redacted invoice table crops were inspected locally. Tesseract was run against both actual photographs as an independent diagnostic. It returned the expected medicine-row regions and the page-2 grand total of 13,720.00, but also visibly confused batch identifiers, HSN digits, decimal points and some quantity/pack text. The redacted diagnostic text is retained at `verification/pr472/fixtures/supplier-sample-001-tesseract-diagnostic.txt` for reproducible parser investigation.

**Important limitation:** this is Tesseract diagnostic output, not a run of the repository's PaddleOCR engine. The existing CI PaddleOCR acceptance still uses a generated synthetic invoice image. The original photographed image binaries have not yet been committed as fixtures, and PaddleOCR has not yet been run against those photographs. Therefore real-photo PaddleOCR accuracy remains **unverified**; no claim of real-image OCR success is made. Header identifiers remain excluded from the committed diagnostic.

The photographed invoice also requires manual reconciliation: the displayed grand total is 13,720.00, while the visible component figures previously read from the page imply a 13,719.61 subtotal-plus-tax amount. The 0.39 difference must remain a review exception until the source values and an explicit tolerance/rounding rule are confirmed; it must not be silently posted.

**Next verification:** improve the OCR/token-normalization path against the retained noisy text, then add the actual redacted page images to CI fixtures and execute PaddleOCR on both pages before claiming supplier-layout acceptance.


## Revalidation addendum — 2027-01-01 — F-156–F-166 requisition demand source-of-truth correction

The original audit finding that available stock, minimum stock, demand and reorder quantity were simply accepted from the browser is **superseded** by current source inspection at `fe675c1f5b53e5374af422948a5052662a9e7ee6`.

Evidence in `PharmacyProcurementController`:

- `GET /requisitions/estimate/{medicineId}` derives available stock from active-branch, unexpired, non-recalled/non-quarantined batches, subtracting unreleased stock blocks.
- It derives 60-day posted sales and subtracts posted returns for the same business, branch and medicine.
- It reads minimum/reorder master values from the business-scoped medicine record and calculates a suggested reorder quantity server-side.
- `saveRequisitionLines` repeats these calculations at persistence time; it does not trust browser-supplied stock, minimum stock, system demand or reorder quantity.
- The saved snapshot distinguishes `system_expected_demand` / `demand_sales_quantity` from the editable forecast (`expected_demand`) and `demand_adjustment`.

**Revised disposition:** this particular source-of-truth defect is not supported by current source and should not remain listed as an open implementation gap. The remaining acceptance work is to prove the UI presents these values as read-only, that forecast/adjustment edits behave as specified, and that the 60-day calculation excludes cancelled sales and returns without double counting. The server recomputes the stock/demand snapshot when saving; the estimate shown before save is informational and can change as branch transactions occur.

## CI recheck — 2027-01-01 — current branch head

The current branch head is `fe675c1f5b53e5374af422948a5052662a9e7ee6`. GitHub Actions shows nine associated workflows completed successfully: PR472 Procurement Preview Runtime Acceptance, PR471 Runtime and Browser Acceptance (push and pull-request runs), PR464 Windows Startup Script Validation, PR459/PR460 Backend and Safety CI, PR471 Business and Branch Foundation, PR468 Medicine Family/Variants/Substitutes, Windows package build, and PR460 PostgreSQL/Browser/SMTP/HTTPS Verification.

This is workflow evidence for the current head, not a completion claim for every feature ID. Real photographed invoice PaddleOCR acceptance remains unverified as documented above. PR #19 remains open and unmerged.


## Revalidation addendum — 2027-01-01 — requisition multi-line UI finding corrected

The original audit table's statement that the requisition UI captures one medicine line is also stale against the current source at `ace067b0e1895ef7251de273c25615b73e342372`.

The current `frontend/Procurement/Procurement.js` requisition form:
- Creates repeatable medicine-line rows and exposes an Add Medicine Line control.
- Supports removing a row while preventing removal of the final required line.
- Captures medicine, preferred supplier, requested quantity, demand adjustment, optional forecast demand and line notes per row.
- Loads available stock, minimum stock, 60-day net sales and suggested reorder quantity into read-only fields when a medicine is selected.
- Submits the complete `lines` array to the requisition create/update API.

The backend `saveRequisitionLines` persists each requested line and rejects duplicate medicine entries. Therefore **F-156–F-166 should not retain the old single-line requisition UI finding as an open gap**. Multi-line requisition UI and persistence are present in source. Remaining verification should focus on browser interaction with two or more distinct medicine lines, recalculation after medicine changes, and correct persistence of each line's forecast/adjustment values. This source correction does not establish multi-line PO or GRN UI completion.


## Revalidation addendum — 2027-01-01 (invoice total and OCR evidence)

The active branch source was rechecked at commit `e65cc4feb51b86b19760b43500622fc3fbfd9c5f`. The following points refine earlier audit statements:

### Supplier-declared invoice total — implementation present

- The invoice capture UI includes a required `Supplier Declared Grand Total (₹)` field.
- When OCR extracts a grand total, the UI places it in that field for human review; the user can correct it before saving.
- The active `PharmacyProcurementController.createPurchaseInvoice` path requires a non-negative supplier-declared total and compares it with the calculated total using a ₹0.02 tolerance before persisting the invoice.
- The declared total is stored in `supplier_declared_grand_total`, returned in the invoice listing, and checked again during posting.

Therefore, the previous “supplier-declared invoice total absent” finding is superseded for this active procurement workflow. This is source-level and UI-wiring evidence; it does not, by itself, establish that every rounding/tax/charge edge case has passed runtime tests.

### OCR — what is and is not proven

- The current OCR acceptance workflow runs PaddleOCR against generated single-page, two-page PDF, and alternate-layout invoices. The latest run on `e65cc4f` passed these checks.
- The parser also has deterministic regression coverage for the observed supplier table format, including rows with blank batch/expiry fields.
- The actual two-page redacted supplier photographs were visually inspected, but they have not yet been processed by PaddleOCR in CI. Generated-image acceptance must not be represented as acceptance of those exact photographs.
- The two photographed pages are one invoice continuation; the visual reference shows 15 medicine rows on page 1 and 5 on page 2, with a final grand total of ₹13,720.00. These are visual observations, not OCR-extracted assertions.

### Current conclusion

The invoice-total requirement is implemented in the active capture/controller path, subject to broader edge-case runtime coverage. Exact photographed-invoice OCR acceptance remains open. The overall F-156–F-260 feature set remains only partially complete; this addendum does not change that conclusion.


## Revalidation addendum — 2027-01-01 (scheme, landed cost and PO matching)

Further inspection of the active `PharmacyProcurementController` at the same branch head supersedes additional stale gaps in the earlier audit:

- **Supplier scheme application is implemented for explicitly selected eligible schemes.** PO and invoice line creation call eligibility-backed resolvers for buy-X-get-Y/free quantity, percentage discount and fixed discount. The resolvers validate supplier/medicine/validity eligibility and reject incompatible manually entered benefit values. This does not prove automatic scheme discovery/selection when a user leaves the scheme code blank, nor does it establish every scheme stacking or manufacturer-reimbursement scenario.
- **Landed-cost allocation is implemented.** On invoice posting, freight and other landed costs are allocated across invoice lines by positive net line value, falling back to accepted quantity when no positive net values exist. The controller persists per-line allocated amounts and effective cost per accepted unit in `pharmacy_purchase_line_landed_costs`; the analytics endpoint reads these values. The prior claim that landed cost was not allocated to accepted batch/line costs is therefore stale. The allocation is line-level (not a distinct per-batch allocation where one invoice line spans multiple batches), and rounding/concurrency/reversal scenarios still need explicit acceptance evidence.
- **PO-to-invoice commercial matching is implemented.** For PO-linked invoices, posting locks the PO and checks invoice medicine, rate, discount, scheme amount, GST, free quantity and ordered quantity against PO lines; it also checks cumulative posted plus current invoice quantities against PO ordered/free quantities. This supersedes the earlier broad claim that PO-line commercial matching was absent. The implementation matches by medicine and commercial values rather than persisting an explicit PO-line foreign key on each invoice line; where a PO has repeated medicine lines or materially different terms, that design needs targeted tests or a stronger line-identity mapping.

These findings are source-level corrections. They do not replace runtime acceptance for partial invoices, multiple GRNs, repeated medicine lines, multiple batches, scheme edge cases, landed-cost rounding, or concurrent posting. Overall F-156–F-260 completion remains unproven.


## Revalidation addendum — 2027-01-01 — PO medicine identity and transaction rollback

The runtime acceptance suite was extended at commit `3b60eae4dd17f18bac3ebbd83f896537b9d2a71a` to verify the purchase-order medicine identity invariant already enforced by the controller:

- Creating a PO with the same medicine on two lines is rejected with the expected validation error.
- Amending an existing draft PO to contain the same medicine twice is rejected.
- After the rejected amendment, the original PO lines and quantities remain unchanged, demonstrating that the failed transactional amendment does not leave the order partially deleted or replaced.

Both the PR472 Procurement Preview Runtime Acceptance workflow (run `53029371349`) and PR471 Runtime and Browser Acceptance workflow (run `53029371344`) completed successfully against this exact commit. The PR472 run's isolated PostgreSQL/browser job and real PaddleOCR acceptance job both passed. This verifies the duplicate-medicine guard and rollback assertions in the runtime suite; it does not establish completion of all F-156–F-260 requirements. Exact photographed supplier-invoice OCR remains unverified, and the other previously documented open items remain open until individually tested or implemented. PR #19 remains open and unmerged.



## Reconciled closure baseline — 2027-01-01 — branch head 7131ca4

This section supersedes older gap lists where later addenda document a correction. It is intended to prevent fixed defects from being counted repeatedly. The canonical feature catalogue contains exactly 105 IDs (F-156 through F-260). The following is the current evidence-based area-level reconciliation; it is **not** a declaration that every ID in a range is complete.

### Verified corrections that must not be reopened as the same defect

- F-156–F-166: requisition stock, minimum, reorder and 60-day net demand are derived server-side; multi-line requisition UI and persistence are present in source. Targeted browser acceptance of multi-line edits/recalculation and demand exclusions remains outstanding.
- F-167–F-186: duplicate medicine PO creation/amendment is rejected, and failed amendment rollback preserves original lines. PO commercial terms and partial-receipt cancellation have targeted runtime coverage. These tests do not close the complete PO lifecycle or UI history/variance paths.
- F-187–F-206: cold-chain hold and authorised release record are implemented and tested; attachment failure cleanup and audit evidence are tested. Multi-line GRN UI, complete variance/correction lifecycle and physical scanner/logger integration are not established.
- F-207–F-221: generated-invoice PaddleOCR, deterministic parser cases and labelled scheme metadata extraction are tested. Actual redacted photographed supplier pages have not yet been processed by PaddleOCR; supplier-layout accuracy is still unverified.
- F-222–F-230: declared invoice total validation, PO commercial matching, accepted GRN allocation, cumulative quantity checks, landed-cost rounding correction and cancelled-draft GRN reservation release have implementation/test evidence. Broader partial/multi-GRN/batch mapping and reversal/concurrency cases still need acceptance.
- F-231–F-244: explicit eligible scheme resolution and line-level landed-cost/effective-unit-cost allocation exist. Automatic scheme discovery, stacking/reimbursement, per-batch allocation where an invoice line spans batches, and complete price/margin/profitability evidence remain open.
- F-245–F-260: payment voucher, approval/posting, allocation/reversal and supplier ledger behaviour exist in the inspected implementation; supplier-wide ledger versus branch invoice scope and attachment rollback have runtime evidence. Concurrency, complete payment-method/cheque/bank reconciliation, statement and ageing acceptance remain open.

### Remaining closure work — deduplicated

1. **Browser workflow acceptance:** exercise two or more requisition, PO and GRN lines in the real Procurement UI; verify edits, approvals, history, partial receipts, short/excess/rejected/damaged quantities and corrections.
2. **Invoice/OCR on the real sample:** run PaddleOCR against both approved redacted supplier pages, assert all 20 medicine rows and critical fields, preserve uncertain values for human review, and resolve the observed ₹0.39 displayed-total discrepancy as a review exception rather than silently posting it.
3. **Invoice/GRN/stock/landed-cost lifecycle:** add targeted end-to-end cases for partial invoice posting, multiple GRNs, batch/expiry-specific allocation, quantity and commercial variance, landed-cost allocation/rounding/reversal and transaction retries.
4. **Scheme completeness:** test Buy-X-Get-Y, percentage, fixed, free quantity and bonus stock with supplier/medicine/date eligibility, invalid scope, stacking rules and persisted benefit accounting. Do not claim automatic discovery where the user must select a scheme.
5. **Supplier payments:** verify concurrent allocations/postings, partial and multiple-invoice allocation, advances/unallocated balances, cheque lifecycle, bank/UPI references, reversal, statement reconciliation and ageing basis.
6. **Cross-cutting security:** finish negative cross-business/branch tests for nested records and attachments, audit immutability at DB boundary, non-owner DB role/RLS enforcement, and idempotent concurrent posting/reversal.
7. **Final evidence:** rerun the required workflows on the exact final commit, reconcile this document with the canonical feature register, and obtain user acceptance. Laptop-only SMTP, remote-network and deployment checks must be labelled blocked until actually exercised on the target environment.

### Counting rule and current confidence

- Total in scope: **105 Feature IDs**.
- Features fully closed by this reconciliation: **not yet countable**. The historical register records broad ranges and test cases, but does not yet map every individual ID to its own acceptance evidence and user-acceptance state. We will not invent a completed-ID count.
- Confirmed targeted fixes/tests are retained as evidence above; they are not counted again as fresh work.
- The earlier five-batch estimate is a planning estimate only, not a verified remaining-effort count. A defensible count requires the individual-ID traceability pass and the end-to-end evidence listed above.

### Current repository state

- Branch: `PR472-preview-purchase-lifecycle`
- Head at this reconciliation: `7131ca46b9ed378d9d562e01723bc5a0a997707f`
- PR #19: open and unmerged.
- No production database operation, destructive reset, or merge was performed.



## 2027-01-01 — F-207–F-230 invoice intake and direct-GRN lifecycle hardening

### OCR upload validation
- `PharmacyInvoiceOcrController` now validates the uploaded file's actual signature and MIME type against its PDF, PNG or JPEG extension before persisting it.
- The local OCR subprocess now has a 180-second execution limit. Timeout is reported as a controlled OCR status while retaining the source invoice attachment for manual entry.
- Runtime acceptance rejects a text payload disguised as a PDF. The isolated PostgreSQL/browser workflow passed this assertion on commit `ef143f3348fce680d449f6de256683f01828d962`.
- This closes the specific file-signature validation gap. It does not establish OCR accuracy against the two photographed supplier pages; the current CI OCR job still exercises generated invoice fixtures and parser regressions.

### Direct-invoice GRN source integrity
- Draft invoice cancellation is now blocked while a linked direct-invoice GRN remains in a pending state. The operator must reject/resolve the pending receipt first.
- GRN approval/posting independently verifies that its direct-invoice source remains in DRAFT or REVIEW state. A stale pending GRN cannot post stock after its source invoice has been cancelled or otherwise leaves editable review.
- Rejection remains available even when a source invoice is no longer editable, so the pending GRN can be safely resolved.
- Runtime acceptance covers cancellation blocked while GRN inspection is pending, successful invoice cancellation after GRN rejection, and a defensive stale-source posting attempt that must leave stock and stock ledger unchanged.
- The first test run exposed only a Playwright strict-mode selector ambiguity after multiple cancelled invoices were present. The assertion was scoped to the target invoice row; the corrected runtime suite passed with **318 assertions** on commit `d2c3a9f1614c0c9bbf2c8a59888daff34fb1fafb`.

### CI evidence on the corrected head
All nine workflows associated with `d2c3a9f1614c0c9bbf2c8a59888daff34fb1fafb` completed successfully:
- PR472 Procurement Preview Runtime Acceptance — run `53128161593`
- PR471 Runtime and Browser Acceptance — runs `53128161581` and `53128166727`
- PR471 Business and Branch Foundation — run `53128166558`
- PR459/PR460 Backend and Safety CI — run `53128166525`
- PR468 Medicine Family, Variants and Substitutes — run `53128166500`
- Windows package build — run `53128166496`
- PR464 Windows Startup Script Validation — run `53128166481`
- PR460 PostgreSQL/Browser/SMTP/HTTPS — run `53128166487`

These successful workflows verify the covered scenarios on this head. They do not close every individual Feature ID from F-156 through F-260. Exact photographed supplier-page OCR, multi-batch landed-cost allocation/reversal edge cases, complete scheme stacking/reimbursement, and formal cheque/bank reconciliation remain outside the verified closure claim.

**Current branch head:** `d2c3a9f1614c0c9bbf2c8a59888daff34fb1fafb`. PR #19 remains open and unmerged. No production database operation or merge was performed.


## 2027-01-01 — F-207–F-221 consolidated OCR/PDF validation batch

- Added automated Java tests for the PDF upload validator: valid single-page PDF, header-only/truncated PDF, MIME mismatch, zero-page PDF, the 100-page boundary, and over-limit PDF rejection. These tests exercise the controller's actual PDFBox validation method.
- Added three more supplier table-layout parser regressions covering different medicine descriptions, pack forms, HSN/tax tails and amount columns. All parsed candidates remain flagged for human review.
- Corrected the confidence contract: PaddleOCR exposes text-box/row confidence in this pipeline, not independently calibrated per-field confidence. The API now labels confidence as row-minimum-derived and the UI requires manual confirmation instead of presenting fabricated field confidence.
- Invoice submission now saves the reviewed OCR payload with corrected header values and medicine-master-selected line mappings. Runtime acceptance verifies the stored JSONB payload and a separate invoice GET.
- CI run #897 on commit `da73e0963fafaf5b703c97286f13e2ab6fceed1d` passed both jobs: real PaddleOCR generated-invoice acceptance, Maven build/tests, isolated PostgreSQL setup, two Spring Boot instances and authenticated Chromium/persisted-data acceptance.
- The PDF unit tests and expanded supplier-layout regressions were added after that run and require the next CI run before they can be counted as passed.
- **Explicit remaining evidence limitation:** no actual redacted supplier photographs/scans are present in the repository fixtures. Generated invoice images and synthetic supplier text-layout cases cannot establish accuracy on photographed supplier pages. F-207–F-221 therefore remains open until those real-source fixtures are available and pass, along with the final post-change CI run.

PR #19 remains open and unmerged. No production database changes or destructive reset were performed.


## 2027-01-01 — Atomic invoice/OCR review persistence hardening

- Found a real workflow gap in the Procurement UI: invoice creation and OCR review metadata were two separate HTTP requests. If invoice creation succeeded but the review request failed, a saved draft could be left without its OCR corrections.
- Changed invoice creation so an optional OCR review payload is persisted in the same database transaction as the invoice header and lines. The invoice is returned in REVIEW state when that payload is supplied; ordinary manual invoice creation remains DRAFT.
- Changed the Procurement UI to submit the OCR payload with invoice creation and removed the follow-up review request. Kept the frontend and backend-served Procurement.js copies synchronized.
- Updated isolated PostgreSQL/browser acceptance to create an invoice with OCR metadata in one request, assert REVIEW state, verify JSONB persistence, and retrieve the payload through a separate GET.
- CI validation for this change is pending; do not count this correction as passed until the new run completes.

## Revalidation addendum — 2027-01-01 — atomic OCR response and current CI

The atomic invoice/OCR persistence correction is now verified on branch head
`efb085f8a58ceaf73eb17c8f3c818658924678a3`.

- The first attempt (`6b2635da`, PR472 run #907) failed at Maven compilation because the implementation referenced PostgreSQL's `PGobject` class without a compile-time driver dependency. This was a real compile failure; it was not treated as passed.
- The correction avoids a direct driver-class dependency: the invoice query projects JSONB as text, then Jackson deserializes it into a structured response value.
- PR472 Procurement Preview Runtime Acceptance run #908 (`53148889971`) completed successfully on the corrected head. Both jobs passed:
  - isolated PostgreSQL schema/migrations, browser module syntax, Maven build/tests, two Spring Boot instances, authenticated Chromium, cross-instance session and persisted-data acceptance;
  - PaddleOCR generated-invoice acceptance.
- The runtime test verifies OCR corrections are returned as structured JSON from invoice creation and persisted/retrieved through the invoice GET path. This closes the specific JSONB response-shape defect exposed by run #907.
- The related PR471 Runtime and Browser Acceptance run #1226 (`53148889964`) also completed successfully.

This evidence does not close all of F-207–F-221 or the 105-ID F-156–F-260 scope. In particular, the two approved redacted photographed supplier-invoice page files are not currently available as repository fixtures in the inspected branch, so actual-photo PaddleOCR accuracy remains unverified. The multi-line GRN workflow already has browser/runtime coverage in the existing acceptance script; it must not be reported as wholly absent. Other remaining items continue to be those in the reconciled closure baseline above, subject to checking the current source and exact test evidence before changing status.

Current PR state at this addendum: PR #19 remains open and unmerged. No production database operation, destructive reset, or merge was performed.

## Revalidation addendum — 2027-01-01 — two-line PO UI acceptance

Verified on branch head `a428fbb68ffdb90b17e974b071a04dc82709e76c`.

- PR472 Procurement Preview Runtime Acceptance run #915 (`53151672788`) completed successfully. Both isolated PostgreSQL/runtime-browser and PaddleOCR generated-invoice jobs passed.
- The browser workflow now creates and approves a two-medicine requisition, opens the actual Purchase Order form, selects the requisition and supplier, supplies the required expected-delivery date, edits both line PTR/PTS values, and saves the PO through the UI.
- Earlier browser runs timed out waiting for the PO POST because the form's required Expected Delivery date input was empty. This was browser HTML form validation; no request was issued. The test now populates that required field. Run #915 verifies the resulting UI save and the persisted two-line PO response.
- PR471 Runtime and Browser Acceptance run #1240 (`53151672782`) also completed successfully.
- This closes the specific two-line PO UI save test gap. It does not establish full closure of F-156–F-260. The remaining closure work in the baseline still requires separate evidence and per-feature reconciliation. Generated-invoice PaddleOCR acceptance is not a substitute for testing the approved photographed supplier invoice pages.
- PR #19 remains open and unmerged. No production DB operation, destructive reset, or merge was performed.

## Revalidation addendum — 2027-01-01 — payment maker-checker and scheme fail-closed evidence

This addendum supersedes the earlier source-level findings that described payment self-approval and invalid-scheme fallback as still present at an older inspected head.

- Current `PharmacyProcurementController.approvePayment` locks the pending voucher and rejects approval when the authenticated approver is the voucher's `created_by` actor. The response is a conflict; the voucher remains pending.
- Runtime acceptance now exercises this path twice using a voucher created by the normal test operator. It asserts HTTP 409 for creator self-approval and verifies the persisted voucher remains `PENDING_APPROVAL` with no approver recorded.
- PR472 Procurement Preview Runtime Acceptance run #917 (`53152128785`) passed both jobs on commit `d4fb57dcaa61c7898fe98f9b41d8d68b6d8ccb60`. The browser/runtime log contains both explicit maker-checker PASS assertions.
- The current scheme resolver's `eligibleScheme` rejects a supplied scheme code when it is inactive, outside its validity dates, scoped to another medicine, or not uniquely eligible for the supplier and medicine. The current runtime suite explicitly tests expired and wrong-medicine scheme codes. This supersedes the earlier compatibility-fallback concern for explicit scheme codes at this head.
- These corrections close those two specific P1 items. They do not implement cheque clearance/bounce, bank statement matching, formal supplier statement reconciliation, scheme stacking/manufacturer claim settlement, tax-inclusive/recoverable GST policy, or real photographed supplier-page OCR accuracy. Those remain separate scope items, not silently treated as closed.
- PR #19 remains open and unmerged. No production DB operation, destructive reset, or merge was performed.

## Revalidation addendum — 2027-01-01 — supplier payment and posted-invoice reversal round trip

This addendum supersedes the earlier blanket statement that posted invoice reversal was not implemented. The endpoint existed; the missing evidence was a complete end-to-end round-trip assertion.

- The runtime suite creates a bank payment voucher allocated to a posted supplier invoice, confirms the creator cannot self-approve, confirms an independent authorised user can post it, and verifies exactly one supplier-ledger credit is recorded.
- The test then reverses the posted payment with a mandatory reason and verifies the voucher reaches REVERSED and exactly one compensating supplier-ledger debit is recorded.
- With the payment allocation no longer active, the test invokes the dedicated posted-invoice reversal endpoint. It verifies the invoice is cancelled, the exact five accepted units are removed from the correct medicine's batch stock, one compensating supplier-ledger entry is written, and a second invoice reversal attempt returns conflict.
- The first attempt at this test queried stock for the requisition fixture medicine rather than the invoice medicine. The CI log exposed that test-fixture identity mismatch. The test now queries the invoice's actual medicine ID; no application code change was required for this correction.
- PR472 Procurement Preview Runtime Acceptance run #921 (`53153174560`) completed successfully on commit `6f2786aedbff56efafc33643bad4e1608c89e9ab`. The runtime log contains PASS evidence for payment creation, independent approval, ledger posting, payment reversal, invoice reversal stock delta (5 units), supplier-ledger reversal and duplicate-reversal protection.
- PR471 Runtime and Browser Acceptance run #1252 (`53153174531`) also completed successfully.

This closes the specific tested payment/invoice reversal round trip. It does not prove cheque clearance/bounce, bank statement matching, formal supplier statement reconciliation, due-date-based ageing, manufacturer scheme claim settlement, full scheme stacking policy, or the complete photographed supplier-invoice OCR acceptance. Those remain open or blocked as previously recorded.

PR #19 remains open and unmerged. No production DB operation, destructive reset, or merge was performed.


## Revalidation addendum — 2027-01-01 — invoice image validation and OCR evidence correction

Verified on branch commit `98527a522f2e0098c50866fa329593c6a70fbbcc`.

- Added three Java test groups to `PharmacyInvoiceOcrControllerPdfValidationTest`: valid PNG/JPEG acceptance (including the .jpeg extension), extension/MIME mismatch rejection, and signature-matching but undecodable image rejection. The same class retains PDF structure, truncation, MIME, zero-page and 100/101-page boundary tests.
- PR472 Procurement Preview Runtime Acceptance run #53154505968 completed successfully. Maven reports **9 tests, 0 failures, 0 errors** for the invoice file validator class; the isolated PostgreSQL/runtime/Chromium job passed.
- The same run's real PaddleOCR job passed supplier-layout parser regressions, explicit scheme code/type and fail-closed unknown handling, generated-image OCR (17 assertions), synthetic two-page PDF OCR (6 assertions), and alternate supplier-layout OCR (3 assertions).
- Runtime acceptance also verified invoice drug-licence number/type/validity snapshot persistence and branch-scoped attachment download.
- These tests strengthen F-210, F-212 and F-219 evidence. They do not close the real photographed-invoice gap: generated images and synthetic PDFs are not the two original supplier invoice photographs. The branch still contains no such photograph fixtures, and actual-photo OCR accuracy across all 20 rows remains unverified. F-213–F-221 therefore remain partially accepted where specifically evidenced, not fully closed.
- PR471 Runtime and Browser Acceptance run #53154506030 also completed successfully.

PR #19 remains open and unmerged. No production database operation, destructive reset, or merge was performed.


## Revalidation addendum — 2027-01-02 — original photographed A001348 PaddleOCR field acceptance

This addendum supersedes the earlier statements that the original two-page supplier photographs were absent from the repository or had not been exercised by the real OCR engine. The two original image fixtures are now in `verification/pr472/fixtures/` and are processed together as one two-page invoice by the installed PaddleOCR runner.

- PR472 Procurement Preview Runtime Acceptance run **#53190095204** completed successfully on commit `7152cf47a01578e9657235a6f7acef613f05b847`. Both jobs passed: real PaddleOCR invoice acceptance and isolated PostgreSQL/runtime/browser acceptance. PR471 Runtime and Browser Acceptance run `53190095158` also completed successfully.
- The real photographed-page acceptance checks invoice number/date, two-page provenance, 20 medicine candidates, all 20 photographed medicine names, mandatory review, and the original two-page source fixture.
- A field-level baseline check now verifies all 20 rows' quantity, pack, HSN and expiry values; all 20 SGST/CGST/total-GST mappings; the five page-two MRP and purchase-rate values; and 19 of the 20 batch values against the visually reviewed transcription. The parser preserves the remaining OCR-confused batch token `FHYBYOOS` for PANTAPOINT-DSR; the reviewed baseline reads `FHYBY005`. This remains an explicit human correction, not an automatically substituted value.
- Corrected parser defects found from the actual photographs: fused quantity/pack tokens were discarded as row serials; a 200ML pack was rendered as 20*0ML; a quantity of 30 was parsed as 3; and a 10 TAB pack was split as 1*0TAB. The photographed acceptance now asserts the corrected P40 DSR, GABAVILE, D3 GREAT, CYPOLACTIN, GEMSOLIN and P40 MG fields.
- The repeated `Dis` value of 4.76 is now classified as a percentage only when the page-one and cumulative invoice totals independently reconcile to 4.76%. For A001348 this resolves to `discountPct=4.76`, not a ₹4.76 line discount. If the printed summary totals do not reconcile, the parser retains the ambiguous candidate instead of applying this interpretation.
- HSN values printed incompletely on ETORIS-90, GEMSOLIN-D3 MAX and P40 MG remain exactly as printed (`300490`, `300490`, and `3004`); the parser does not invent missing digits. GST row columns are mapped as SGST 2.5%, CGST 2.5%, total 5%, IGST 0% for all 20 photographed rows.
- The Procurement.js catalogue matcher now includes conservative edit-distance scoring for OCR character substitutions. The real JavaScript helper is exercised for exact, near-match, ambiguous, duplicate and no-match cases. The UI continues to require an operator to choose the exact Medicine Master record; no suggestion is automatically selected.
- No manufacturer/distributor scheme code or scheme type is inferred from the 4.76 discount or zero-valued scheme summary. The photographed document does not provide an explicit scheme identifier/type to extract.

**Still open / evidence boundary:** the PANTAPOINT-DSR batch needs operator correction from `FHYBYOOS` to the visually reviewed `FHYBY005`; OCR name variants such as SITASURE-M50 and ARTIFLEX SP FORT remain suggestions requiring explicit Medicine Master selection. The extracted ₹13,720.00 grand-total value remains an OCR candidate because the printed grand-total field is partially clipped in the source review; it is not claimed as visually confirmed. Supplier GSTIN recognition from the photographed page also remains unaccepted where PaddleOCR's raw text differs from the visually reviewed GSTIN. This is meaningful real-photo acceptance, but it does **not** close every F-207–F-221 edge case or establish full production accuracy across other suppliers, camera qualities, rotations or layouts.

PR #19 remains open and unmerged. No production DB operation, destructive reset, or merge was performed.


## Revalidation addendum — 2027-01-02 — supplier GSTIN OCR safety and manual correction

Verified on commit `38c557cd6d5c3c1ae40878bcc3d997859ce16a63`.

- PaddleOCR reads the photographed GSTIN line as `J0AOAPXZI5OPIZH`; the visual-review baseline records `10AQAPY7150P1ZH`. The candidate does not satisfy the GSTIN positional format. The OCR parser now preserves the exact raw candidate and its source text-box confidence, returns no normalized supplier GSTIN, and does not guess or hard-code replacement characters.
- The active Supplier Invoice UI now displays the raw candidate, its text-box confidence, and an explicit instruction to verify the source photograph and enter the GSTIN manually. A malformed OCR value is not copied into the Supplier GSTIN form field. A structurally valid candidate may be prefilled, but the UI still instructs the operator to verify it.
- The confidence field is explicitly labelled `PADDLEOCR_TEXT_BOX_SCORE_NOT_FIELD_CALIBRATED`. PaddleOCR's score belongs to the detected text box; this implementation does not pretend it is a calibrated GSTIN-field confidence. Medicine row confidence remains a conservative row-level score, and each editable line field still requires operator confirmation.
- Added parser tests for malformed and structurally valid GSTIN candidates, plus real-photo assertions that the malformed raw value and confidence basis are retained. The actual OCR job passed these tests.
- PR472 Procurement Preview Runtime Acceptance run **#53195603536** completed successfully: real PaddleOCR job `164730843901` and isolated PostgreSQL/runtime/browser job `164730844302` both passed. Related workflows on this head also completed successfully, including PR471 Runtime and Browser, PR460 PostgreSQL/Browser/SMTP/HTTPS, Windows package build, PR464 startup validation, PR468 medicine catalogue and PR459/PR460 backend safety.
- The active frontend and packaged static Procurement.js copies are synchronized. The browser/runtime acceptance passed after the GSTIN hint was added.

**Still open:** the supplier GSTIN requires manual correction from the raw OCR candidate to the visually reviewed source value; no automatic tax-ID correction is claimed. The PANTAPOINT-DSR batch remains a manual correction, and clipped grand total remains an unconfirmed OCR candidate. Field-level calibrated confidence is not available from the current PaddleOCR interface; the UI exposes raw text-box/row confidence honestly and requires manual confirmation. These are deliberate safety boundaries, not silent data substitutions.

PR #19 remains open and unmerged. No production database operation, destructive reset, or merge was performed.


## Revalidation addendum — 2027-01-02 — operator correction persistence for photographed invoice identity fields

Verified on commit `8bc7f841c0e321dc8d687fa2f420c53855f820e4`.

- The isolated PostgreSQL/Chromium acceptance now creates a reviewed OCR invoice payload containing the raw malformed supplier GSTIN candidate `J0AOAPXZI5OPIZH`, its non-field-calibrated text-box confidence, and a separately operator-corrected GSTIN value. It asserts both values are persisted separately in the atomic invoice-create response.
- The same test submits the operator-corrected PANTAPOINT-DSR batch value `FHYBY005` and verifies that corrected value is returned and persisted in the OCR review payload, rather than retaining the raw OCR candidate `FHYBYOOS`.
- Both assertions passed in PR472 Procurement Preview Runtime Acceptance run **#53196437463**: real PaddleOCR job `164733448769` and isolated PostgreSQL/runtime/browser job `164733448555` completed successfully. All other workflows triggered on the same head also completed successfully.
- This verifies the review-payload persistence path for operator corrections. It does not claim that the raw OCR model itself recognized the corrected GSTIN or batch value; those remain manual-review values.

PR #19 remains open and unmerged. No production database operation, destructive reset, or merge was performed.


## Revalidation addendum — 2027-01-02 — Supplier Invoice OCR browser correction path

Verified on branch head `8d8fb1c7785bdddb45295fdb0f8829eade093460`.

### Browser defects found and corrected
- The OCR candidate exposed a separate discount-amount field, but the editable invoice line did not. Applying a candidate could throw before the row was appended. The invoice line now includes an editable Discount Amount input, and the frontend and packaged static JavaScript copies are byte-for-byte synchronized.
- The Purchase Order selector was labelled optional but remained HTML-required. It is now optional in the Supplier Invoice form.
- Invoice Type and Tax Type selects had no initial values, so the browser blocked submission even when OCR populated the other required fields. The form now defaults to TAX_INVOICE and intra-state tax mode; the operator can change them.
- ISO-formatted OCR invoice dates were not parsed because the date regular expression was over-escaped. The parser now accepts ISO dates and the existing day/month/year format.

### Verified browser evidence
- PR472 Procurement Preview Runtime Acceptance run **#53199939404** completed successfully. The isolated PostgreSQL/Chromium job **164744613231** and real PaddleOCR job **164744613005** both passed.
- The browser acceptance now opens the actual Supplier Invoice form, supplies a deterministic OCR response through the OCR endpoint boundary, and verifies that a malformed GSTIN is not prefilled, its raw candidate and confidence basis are shown, and Medicine Master selection is mandatory.
- It then manually corrects the photographed batch candidate to `FHYBY005`, enters the separately reviewed GSTIN, saves through the browser form, and verifies the raw malformed GSTIN and corrected GSTIN remain separate in persisted OCR review data. It also verifies the corrected batch is persisted both in the review payload and invoice line. The temporary review invoice is cancelled after the assertions.
- This browser test proves the operator-review and persistence path with a deterministic OCR response. It is not a claim that PaddleOCR itself automatically recognized the corrected batch or GSTIN.
- The separate real-photo PaddleOCR job passed the original two-page supplier-photo checks, including 20 medicine candidates, page provenance, quantity/pack/HSN/expiry checks, GST-column mapping, 19 of 20 batch values, and the known manual-review cases. The one OCR-confused batch and malformed GSTIN remain manual corrections.
- PR460 PostgreSQL/Browser/SMTP/HTTPS run **#53199944787** also completed successfully. On this head, PR459/PR460 Backend and Safety, PR464 Windows Startup, PR468 Medicine Catalogue, PR471 Business and Branch Foundation, PR471 Runtime/Browser, Windows package build and PR472 Runtime/Browser all completed successfully.

### Remaining boundaries
- The original supplier GSTIN and the one confused batch value are still manual-review corrections, not automatic OCR successes.
- The photographed invoice's printed grand total remains an OCR candidate requiring operator verification because the source field is clipped.
- Text-box/row confidence is not field-calibrated confidence.
- These results strengthen F-207–F-221 evidence but do not close the entire feature group or certify every supplier layout and production camera condition.

PR #19 remains open and unmerged. No production database operation, destructive reset, or merge was performed.


## Revalidation addendum — 2027-01-02 — corrected photographed-invoice baseline and complete line-value checks

The original two JPEGs were visually re-inspected at the repository head. This corrects two prior evidence descriptions:

- The seller drug-licence value **235/235** is visible on page 1; it is not described as clipped. The buyer licence **BR-PAT-182817/182818** is also visible.
- The printed page-two **GRAND TOTAL 13720.00 is visible**. The earlier note that this total was clipped was incorrect. It is not an open OCR limitation. Invoice-total validation is F-222 and is outside the current F-207–F-221 feature group.

The OCR acceptance now:
- Extracts and asserts both explicitly labelled photographed drug-licence values (F-210), rather than testing only a synthetic licence string.
- Compares MRP, purchase rate and line amount for **all 20 photographed medicine rows** against the visually reviewed source values (F-217 and supporting line-value extraction).
- Asserts the printed page-two grand-total OCR candidate equals the visible 13720.00 value as supplemental F-222 evidence.
- Retains the existing checks for 20/20 quantity, pack, HSN, expiry, GST-column mapping, 19/20 batch values, two-page provenance, discount interpretation and mandatory human review.

The one OCR-confused batch remains `FHYBYOOS` in the raw candidate; the browser correction test verifies operator correction to `FHYBY005` is saved. The malformed GSTIN remains a raw candidate and is not auto-corrected; the browser correction test verifies a manually entered GSTIN remains distinct from raw OCR. Neither is represented as automatic OCR success.

The PaddleOCR confidence remains a text-box/row score, not a calibrated per-field probability. No calibration claim is made. The existing alternate-layout test is a generated invoice; this does not establish broad robustness across multiple real suppliers, rotations, blur levels or camera conditions.

This addendum does not expand F-207–F-221 or treat F-222 as part of it. PR #19 remains open and unmerged; no production database operation or destructive reset was performed.



## Consolidated feature evidence — F-207–F-221 — 2027-01-02

The canonical locked checklist defines the feature IDs as follows. This table replaces the earlier broad 15-item list as the feature-level closeout register; the earlier list mixed F-222 total validation and non-feature quality aspirations into the current range. The F-214 status below reflects the subsequent all-20 catalogue matcher acceptance committed after the first matrix draft.

| Feature | Locked requirement | Evidence at commit 7d644245 | Status |
|---|---|---|---|
| F-207 | Supplier invoice number | Original two-page supplier photographs: A001348 extracted and asserted | PASS |
| F-208 | Invoice date | Original photo date normalized to 2026-11-13 and asserted | PASS |
| F-209 | Supplier GSTIN | Original photo raw OCR candidate retained; malformed candidate is not prefilled. Chromium verifies operator-entered GSTIN is saved separately from raw OCR. Automatic OCR recognition of the ambiguous photographed GSTIN is not achieved. | MANUAL REVIEW REQUIRED |
| F-210 | Supplier drug licence information | Original-photo PaddleOCR extracts both BR-PAT-182817/182818 and 235/235. The parser now extracts multiple labelled identifiers and keeps adjacent phone text out of the licence value. | PASS |
| F-211 | Invoice upload | Browser/runtime acceptance uploads the supplier document and persists the attachment reference with the invoice | PASS |
| F-212 | PDF/JPEG/image upload | Validator tests valid PNG/JPEG/PDF, MIME/extension mismatch, undecodable payloads, truncated/zero-page PDFs and page-count boundaries; real and synthetic multi-page OCR paths pass | PASS |
| F-213 | OCR extraction | Real PaddleOCR processes both original supplier photographs as one invoice, returns 20 candidates with page provenance and requires review | PASS WITH MANUAL REVIEW |
| F-214 | Medicine matching | All 20 original-photo OCR candidates each have one unambiguous >=85% suggestion against the canonical A001348 medicine catalogue using the actual Procurement.js matcher; browser requires explicit Medicine Master selection. | PASS WITH OPERATOR SELECTION |
| F-215 | Batch extraction | Enhanced high-resolution batch-column row crop now extracts FHYBY005 for PANTAPOINT-DSR; all 20 photographed batch fields (including source blanks) match the visual baseline. Original full-page candidate FHYBYOOS is retained separately with crop provenance/confidence, and operator review remains required. Chromium verifies corrected value persistence. | PASS WITH HUMAN REVIEW |
| F-216 | Quantity extraction | All 20 photographed quantities and pack values match the visual baseline | PASS |
| F-217 | Rate extraction | All 20 photographed MRP, purchase-rate and line-amount values now match the visual baseline | PASS |
| F-218 | Discount extraction | All 20 photographed rows retain 4.76 as percentage only after invoice-total reconciliation; ambiguous zero/MRP cases remain un-inferred | PASS |
| F-219 | Scheme extraction | Explicit code/type extraction and fail-closed tests pass. The photographed invoice has no explicit scheme code/type, so none is inferred from its discount/summary. | PASS — NO SCHEME PRESENT IN SOURCE |
| F-220 | GST extraction | All 20 photographed rows map SGST 2.5%, CGST 2.5%, IGST 0% and total GST 5% | PASS |
| F-221 | HSN extraction | All 20 photographed HSN values match the visual baseline, including incomplete printed values retained as printed without invented digits | PASS |

### Fixed scope boundaries (not additional feature IDs)

- F-222 invoice total validation is outside F-207–F-221. The page-two total is visible in the original photograph as ₹13,720.00 and the OCR candidate matches it. The earlier statement that the total was clipped was incorrect.
- Field-level calibrated OCR confidence is not a separate requirement in F-207–F-221. Current PaddleOCR text-box/row scores are explicitly labelled as uncalibrated; no field-probability claim is made.
- Broad real-world supplier-photo robustness (many suppliers, camera devices, rotation, blur, glare and skew levels) is not established by one real supplier invoice plus generated alternate-layout tests. This is an evidence boundary, not a newly introduced Feature ID.
- The malformed GSTIN is not silently substituted; the tested product behaviour is human review and operator correction. The one confused batch is now refined from an isolated high-resolution batch-column crop: the corrected candidate FHYBY005 is extracted, the original FHYBYOOS is retained, and human review remains required.

### Latest CI evidence

On head e12a2bb3a97cb03d9f97bc922ee22b95c3b10730:
- PR472 Procurement Preview Runtime Acceptance run 53203690060 — completed successfully. Real PaddleOCR job 164756511088 passed the original-photo suite, including both licence values, all 20 MRP/rate/amount comparisons, all 20 quantity/pack/HSN/expiry comparisons, all 20 GST mappings, 19/20 batch values, visible grand total, page provenance, mandatory review and the F-214 all-20 catalogue matching assertion. Isolated PostgreSQL/Chromium job 164756510783 passed.
- PR471 Runtime and Browser Acceptance run 53202627649 — success.
- PR460 PostgreSQL/Browser/SMTP/HTTPS run 53202634430 — success.
- PR459/PR460 Backend and Safety run 53202634417 — success.
- PR464 Windows Startup run 53202634513 — success.
- PR468 Medicine Catalogue run 53202634432 — success.
- PR471 Runtime and Browser Acceptance run 53202634472 — success.
- Windows package build run 53202634420 — success.

The feature group is not declared fully closed while automatic recognition of the ambiguous F-209 GSTIN and the one F-215 batch value remain unproven. The F-214 all-20 catalogue matching path is now verified, with operator selection still mandatory. The manual-review and correction workflows for the GSTIN and batch are verified. PR #19 remains open and unmerged; no production database operation or destructive reset was performed.


## F-214 revalidation addendum — 2027-01-02

The earlier matrix marked all-20 catalogue matching as not evidenced. This is superseded by a new acceptance assertion using the 20 canonical A001348 product names in the PR386 medicine-catalogue migration and the actual Procurement.js matching function. All 20 photographed PaddleOCR medicine candidates produced exactly one best catalogue suggestion at or above 85% similarity. The UI still requires the operator to select the exact Medicine Master item; no suggestion is automatically selected. PR472 run 53203690060 real PaddleOCR job 164756511088 passed this assertion. F-214 is therefore accepted for the tested A001348 catalogue set, with explicit human selection retained.


## F-215 enhanced row-crop revalidation — 2027-01-02

The enhanced batch refinement was integrated into the real PaddleOCR pipeline. It uses the original OCR batch box to anchor a narrow, upscaled, contrast-normalized crop of the batch column; this avoids merging medicine, expiry or adjacent-row tokens. On the photographed PANTAPOINT-DSR line the crop pass recognized **FHYBY005** at 0.9720 while preserving the original full-page OCR candidate **FHYBYOOS** as `batchNumberRawCandidate`, with crop confidence and correction-source metadata. The candidate remains review-required; this is not an assertion that a machine should silently post the value.

The latest PR472 Procurement Preview Runtime Acceptance run **53209215841** completed successfully:
- Real PaddleOCR job **164773911720** passed the all-20 batch comparison, all-20 MRP/rate/amount comparison, all-20 quantity/pack/HSN/expiry comparison, all-20 GST mapping, both supplier licence values, F-214 all-20 medicine-catalogue matching, invoice header, page provenance and review-required assertions.
- Isolated PostgreSQL/Chromium job **164773911310** passed, including malformed GSTIN not prefilled, raw GSTIN review hint, mandatory medicine selection, operator-corrected batch persistence, supplier invoice / GRN matching and cancellation workflow.

Other workflows on this head also completed successfully: PR471 runtime run 53209215921; PR471 runtime run 53209220845; PR460 PostgreSQL/Browser/SMTP/HTTPS run 53209220895; Windows package run 53209220817; PR468 run 53209220788; PR471 business/branch run 53209220794; PR464 startup run 53209220856; PR459/PR460 backend safety run 53209220862.

F-209 remains the one confirmed feature-level open item: the photographed GSTIN OCR is malformed and is deliberately held for manual correction. F-214 and F-215 now have all-20 photographed-source acceptance evidence. Field-calibrated confidence and broad multi-supplier photo robustness remain evidence limitations, not extra feature IDs.



## Invoice total reconciliation correction — 2027-01-02 — supersedes the ₹0.43 note

The earlier browser-preview note recorded a calculated line total of ₹13,719.57 and a ₹0.43 difference to the photographed supplier-declared grand total of ₹13,720.00. That figure is superseded by the current 20-line invoice calculation and persisted-database acceptance in `verification/pr472/requisition-runtime-acceptance.mjs`.

The current acceptance uses all 20 photographed invoice quantity/rate pairs and asserts the following persisted values:

| Component | Verified amount |
|---|---:|
| Merchandise subtotal | ₹13,719.30 |
| Line-level discount total (4.76%, currency-rounded per line) | ₹653.03 |
| CGST total | ₹326.67 |
| SGST total | ₹326.67 |
| Total GST | ₹653.34 |
| Calculated payable before supplier round-off | ₹13,719.61 |
| Supplier-declared photographed grand total | ₹13,720.00 |
| Required round-off adjustment | **+₹0.39** |
| Reconciled invoice grand total | **₹13,720.00** |

Arithmetic: ₹13,719.30 − ₹653.03 + ₹653.34 = ₹13,719.61; ₹13,719.61 + ₹0.39 = ₹13,720.00.

The runtime acceptance asserts the persisted subtotal, discount, tax, line amount, CGST, SGST, `round_off_amount=0.39`, `grand_total=13720.00`, and `supplier_declared_grand_total=13720.00`. The backend persists the difference as the invoice round-off field and the posting path reconciles line amounts plus landed costs and round-off against the declared total.

**Disposition:** the previously reported ₹0.43 figure is stale and must not be carried forward as the current variance. The current evidence-backed residual is ₹0.39, represented as the supplier invoice round-off adjustment. This correction does not claim that the supplier printed a separate “round off” line; it records the arithmetic adjustment required to reconcile the photographed declared grand total. The PR472 runtime workflow must pass on the updated branch head before this correction is treated as CI-verified.

PR #19 remains open and unmerged. No production database operation or destructive reset was performed.
