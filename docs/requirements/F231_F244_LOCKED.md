# F-231–F-244 Final Locked Scope

**Repository:** `aktiwary1111/DLMPharmacy`
**PR:** #19
**Branch:** `PR472-preview-purchase-lifecycle`
**Scope:** F-231–F-244 only. This is the final locked list: 2 CI fixes, 15 bugs and 14 tests (31 items total).

No other feature work is authorized. Any newly discovered issue belongs under **Backlog** and must not be implemented unless a locked item cannot work without it. Do not change OCR. Do not start F-222–F-230 or F-245–F-260. Do not merge PR #19.

## A. CI fixes

| ID | Required fix | Acceptance evidence |
|---|---|---|
| C1 | In the PR471 workflow, run `PR472_F231_F244_SCHEME_SNAPSHOT.sql` and `PR472_F231_F244_GRN_LANDED_COST.sql` immediately after `PR472_LANDED_COST_ALLOCATION.sql`. Apply the same migration ordering anywhere else that installs PR472 migrations. | Latest PR471 runtime workflow completes successfully with both migrations applied in order. |
| C2 | Resolve the PostgreSQL `character varying(40)` failure at the supplier-invoice-number boundary. The `PR472-T1-INV-` + full scheme type + timestamp fixture for `PERCENT_DISCOUNT` exceeded 40 characters; shorten it. Validate supplier invoice numbers and scheme codes server-side and return clear 400 validation responses, never a 500/database exception. | `C2_scheme_code_over_40_returns_clear_400_validation`; `C2_po_scheme_code_over_40_returns_clear_400_validation`. |

## B. Locked bugs

| ID | Requirement | Exact required result | Required test/evidence |
|---|---|---|---|
| B1 | Fixed scheme allocation across partial invoices | PO 10 × ₹100, fixed scheme ₹100; two invoices of 5 split ₹50 each, with the final invoice taking any rounding remainder. Combined pre-GST payable is ₹900, not ₹800. | `T4_fixed_scheme_split_partial_invoice_and_no_stacking` |
| B2 | Buy-X-Get-Y partial invoices | Partial invoices use the PO free entitlement and quantities actually received. Buy 10 Get 1 must not fail minimum quantity when paid units arrive in partial receipts. | `T2_buy10_get1_po_grn_invoice_partial_receipts` |
| B3 | PO tax after fixed scheme | Fixed scheme reduces taxable base on create and amend. 10 × ₹100 − ₹100 = ₹900 taxable; GST 5% = ₹45, not −₹55. | B3 create and amend assertions in runtime acceptance |
| B4 | GST-consistent margin | Use MRP ÷ (1 + GST%). MRP ₹105 at 5% GST gives ₹100 pre-GST; cost ₹80 gives margin ₹20 and 20%, for per-unit, total and percentage. | `T12_indicative_margin_excludes_output_gst` |
| B5 | Scheme validity date | Use PO date for POs and PO-linked invoices; use invoice date for direct invoices. Never use today's date. | `T1_scheme_eligibility_by_transaction_date` |
| B6 | Scheme edit and end | Scheme can be edited and ended with a mandatory reason and audit history. Existing PO/invoice snapshots remain unchanged. | Real-screen edit/end checks and `T5_scheme_source_and_historical_snapshot_after_edit` |
| B7 | All-medicines scheme | Scheme screen saves supplier-wide “All medicines” with no medicine ID. | Real-screen `T1_all_medicines_scheme_real_screen` |
| B8 | Decimal scheme values | Scheme screen accepts and applies decimal values, including 4.76%. | Real-screen `T1_decimal_scheme_value_real_screen` |
| B9 | Supplier-wise Cost Analysis | Show supplier-wise price comparison, lowest effective cost first. | Real-screen `T13_cost_analysis_two_supplier_comparison_real_screen` |
| B10 | Reject 0% percentage scheme | A 0% PERCENT_DISCOUNT scheme is rejected when saving. | `T1_zero_percent_scheme_rejected_on_save` |
| B11 | PO manual Discount Amount | 10 × ₹100 less ₹50 manual discount saves ₹950 before GST. Persist and apply it to line total, tax, amendment and invoice matching; split across partial invoices as in B1. | B11 API, amendment and real PO-screen checks; `T4_po_manual_fixed_discount_amount_and_partial_invoice_split` |
| B12 | Immutable PO scheme snapshot | A PO made at 5% remains 5% after its scheme is edited to 6% or ended. PO-linked invoices use terms and promotion source saved on the PO line. | `T5_po_scheme_snapshot_survives_scheme_edit_and_end` |
| B13 | Scheme validation at posting | Invoice scheme code and allocated amount must match the PO line. Missing code or a different amount is rejected. | `T4_invoice_scheme_must_match_po_terms_at_posting` |
| B14 | No scheme plus manual discount | Reject an invoice line containing both a supplier scheme and manual Discount Amount with a clear validation message. | `T4_invoice_scheme_and_manual_discount_rejected` |
| B15 | Names, not IDs, in screens | Scheme list displays supplier name; landed-cost screen displays medicine name. | Real-screen B15 supplier and medicine name checks |

## C. Locked tests

| ID | Requirement | Exact acceptance values and behaviour | Test name |
|---|---|---|---|
| T1 | Scheme types and eligibility | All five scheme types work on PO and invoice. Reject wrong supplier, wrong medicine, out-of-date and ended schemes on new POs/direct invoices. All-medicines and decimal schemes work; 0% percentage scheme is rejected. | `T1_scheme_eligibility_by_transaction_date`; `T1_all_medicines_scheme_real_screen`; `T1_decimal_scheme_value_real_screen`; `T1_zero_percent_scheme_rejected_on_save` |
| T2 | Buy 10 Get 1 | 10→1 free, 25→2, 100→10; 9 rejected. PO, GRN and invoice agree, including partial receipts. | `T2_buy10_get1_po_grn_invoice_partial_receipts` |
| T3 | Bonus stock | 10 paid + 2 free at ₹100: ₹1,000 payable before GST, 12 stock units added once, ₹200 benefit counted once. | `T3_bonus_stock_payable_stock_and_benefit_once` |
| T4 | One scheme per line and split rules | One scheme per line. Scheme plus manual discount or manual free quantity is rejected. Partial fixed-scheme splits are correct. | `T4_fixed_scheme_split_partial_invoice_and_no_stacking`; `T4_po_manual_fixed_discount_amount_and_partial_invoice_split`; `T4_invoice_scheme_and_manual_discount_rejected`; `T4_invoice_scheme_must_match_po_terms_at_posting` |
| T5 | Promotion source and history | Manufacturer/Distributor source is correct from PO to analytics. Old records do not change after scheme edit/end. | `T5_scheme_source_and_historical_snapshot_after_edit`; `T5_po_scheme_snapshot_survives_scheme_edit_and_end` |
| T6 | Original commercial snapshot | Original rate, quantity, discount, free goods and scheme amount are stored separately and never overwritten. | `T6_supplier_commercial_snapshot_is_immutable` |
| T7 | Freight allocation | ₹100 freight on lines of ₹1,000 and ₹2,000 gives ₹33.33 and ₹66.67. Zero-value line gets ₹0. If all lines are zero value, split by accepted quantity. Allocated total always equals charges. | `T7_multi_line_freight_value_and_quantity_fallback` |
| T8 | Multiple GRNs/batches | One line received as 6 + 4 in two GRNs/batches with cost ₹100 shows ₹60 and ₹40, consistently on repeat calculation. | `T8_multi_grn_batch_allocation_is_reproducible` |
| T9 | Landed-cost eligibility and idempotency | Rejected/damaged units receive no landed cost; posting twice does not duplicate it; reversed invoice is excluded from cost, margin and comparison. | `T9_landed_cost_accepted_units_idempotency_and_reversal` |
| T10 | Effective unit cost | 10 paid + 2 free at ₹100, 10% discount, freight ₹60: effective cost ₹80 per unit before GST. | `T10_effective_cost_includes_free_units_discount_and_freight` |
| T11 | Rate and landed-cost movement | Rate ₹100 then ₹110 gives +₹10 and +10%. Missing previous rate or zero rate displays “-”. Rate change and landed-cost change are shown separately. | `T11_supplier_rate_and_landed_cost_movements` |
| T12 | Indicative margin | Apply B4 formula and label “Indicative, at MRP”. | `T12_indicative_margin_excludes_output_gst` |
| T13 | Cost Analysis real screen | Show two suppliers, scheme source, price change, landed cost, and “Pending” when landed cost is missing. | `T13_cost_analysis_two_supplier_comparison_real_screen` |
| T14 | Regression | Existing PO, GRN, invoice, stock, payable and OCR tests still pass. | `T14_existing_procurement_stock_payable_and_ocr_regression` |

## D. Execution rules

- Every B1–B15 bug must have at least one passing test using its exact numeric example. Every bug check prints its B-ID in the CI log (for example, `PASS: B11`).
- B6–B9, B11, B15 and T13 must be tested through the real browser screen, not API-only checks.
- `frontend/Procurement/Procurement.js` and `backend/src/main/resources/static/Procurement/Procurement.js` must remain byte-identical.
- Do not weaken or delete tests. If a test expecting an old incorrect value must change, list that test and the reason in the PR evidence.
- Do not change OCR, do not work outside F-231–F-244, and do not merge.

## Backlog

Empty. New findings go here and are not worked on unless a locked item cannot work without them.
