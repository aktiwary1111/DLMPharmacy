# F-231–F-244 Locked Defect and Acceptance Register

**Scope:** F-231–F-244 only. This register is closed after the initial source/database/screen audit at PR #19 head `df5189d98e010b9e6179070a8c91d28d85459c2a`.
**Rule:** The ten bugs and fourteen tests below are the complete implementation scope. Later observations go under Backlog and are not worked unless a locked item cannot work without them. No OCR changes. No F-222–F-230 or F-245–F-260 work. Do not merge PR #19.

## Locked bugs

| ID | Feature | Required result (numeric example) | Test name | Status |
|---|---|---|---|---|
| B1 | Fixed scheme split across partial invoices | Allocate a fixed scheme discount proportionally by invoiced paid quantity, with the final invoice taking the rounding remainder. PO: 10 × ₹100, fixed discount ₹100; two invoices of 5 must allocate ₹50 each and total pre-GST payable ₹900, not ₹800. Posting accepts both allocations. | T4_fixed_scheme_split_partial_invoice_and_no_stacking | LOCKED — NOT DONE |
| B2 | PO scheme free quantity on partial invoices | Do not recalculate the free entitlement from each partial invoice quantity. Use PO free entitlement and quantities actually received/allocated. Buy 10 Get 1, PO 10+1; two paid receipts of 5 must allocate the PO's one free unit once, not reject each 5-unit invoice as below minimum. | T2_buy10_get1_po_grn_invoice_partial_receipts | LOCKED — NOT DONE |
| B3 | PO tax after fixed scheme discount | Include fixed scheme discount in taxable base in create and amend calculations. 10 × ₹100 less ₹100 fixed discount at 5% GST gives taxable ₹900 and tax ₹45, not tax -₹55. | T6_supplier_commercial_snapshot_and_T3_bonus_payable | LOCKED — NOT DONE |
| B4 | GST-consistent indicative margin | Compare pre-GST selling value (MRP divided by 1+GST rate) with pre-GST effective cost. MRP ₹105 at 5% GST gives ₹100 pre-GST; cost ₹80 means ₹20 margin and 20%, not ₹25 and 23.81%. Correct per-unit, total and percentage. | T12_indicative_margin_excludes_output_gst | LOCKED — NOT DONE |
| B5 | Scheme validity date basis | Evaluate scheme validity using PO order date for PO lines and PO-linked invoices; otherwise use invoice date. Example: scheme valid 1–31 Jan; a PO dated 30 Jan remains eligible for its linked invoice on 3 Feb, while a direct invoice dated 3 Feb is rejected. | T1_scheme_eligibility_by_transaction_date | LOCKED — NOT DONE |
| B6 | Scheme edit and end lifecycle | Add edit and end actions with mandatory reason and audit history. Existing PO/invoice commercial snapshot and promotion source remain unchanged after scheme edits. Example: a ₹2 fixed scheme used on an old PO remains ₹2 after master is changed to ₹3. | T5_scheme_source_and_historical_snapshot_after_edit | LOCKED — NOT DONE |
| B7 | All-medicines scheme form | Allow the optional Medicine selector to submit an empty value as supplier-wide/all medicines; persist medicine_id as NULL. Example: one supplier-wide 5% scheme is eligible for two different medicines. | T1_all_medicines_scheme_real_screen | LOCKED — NOT DONE |
| B8 | Decimal scheme values in UI | Allow valid decimal percentages and quantities using appropriate input step. Example: 4.76% saves and is applied as 4.76%, not rounded or blocked as an integer. | T1_decimal_scheme_value_real_screen | LOCKED — NOT DONE |
| B9 | Supplier-wise comparison missing from screen | Render supplierPriceComparison in Cost Analysis, lowest effective cost first, with missing landed cost shown as Pending. Example: Supplier A ₹80 and Supplier B ₹85 must both appear, A first. | T13_cost_analysis_two_supplier_comparison_real_screen | LOCKED — NOT DONE |
| B10 | Zero percentage scheme accepted at creation | Reject a PERCENT_DISCOUNT scheme with 0% when saving; validation must match application-time rules. Example: 0% returns a validation error; 0.01% remains valid. | T1_zero_percent_scheme_rejected_on_save | LOCKED — NOT DONE |

| B11 | F-233 | Persist PO line fixed Discount Amount and apply it consistently to line total, taxable base, tax, amendments and invoice matching. PO 10 × ₹100 less ₹50 must save ₹950 before GST; two partial invoices split the ₹50 amount by paid quantity with final remainder. | T4_po_manual_fixed_discount_amount_and_partial_invoice_split | LOCKED — NOT DONE |
| B12 | F-231–F-237 | PO-linked invoices must use immutable scheme terms and promotion source saved on the PO line, not the live scheme master. A PO at 5% remains 5% after scheme edit to 6% or end. | T5_po_scheme_snapshot_survives_scheme_edit_and_end | LOCKED — NOT DONE |
| B13 | F-235 | Posting must require invoice scheme code and allocated amount to match the linked PO line. A PO fixed scheme ₹100 cannot post with no code or a different amount. | T4_invoice_scheme_must_match_po_terms_at_posting | LOCKED — NOT DONE |
| B14 | F-233 | Reject an invoice line combining a supplier scheme with manual Discount Amount; return a clear 400 validation message. | T4_invoice_scheme_and_manual_discount_rejected | LOCKED — NOT DONE |
| B15 | F-236, F-240 | Scheme and landed-cost screens must display supplier and medicine names, not numeric IDs. | T13_scheme_supplier_and_landed_cost_medicine_names_real_screen | LOCKED — NOT DONE |

## Locked acceptance tests

| ID | Feature | Required result | Test name | Status |
|---|---|---|---|---|
| T1 | Scheme eligibility and scheme screen | All five scheme types work on PO and invoice. Wrong supplier, wrong medicine, ended and out-of-date schemes rejected. All-medicines and decimal values work in real screen. Zero-percent scheme rejected on save. | T1_scheme_eligibility_by_transaction_date; T1_all_medicines_scheme_real_screen; T1_decimal_scheme_value_real_screen; T1_zero_percent_scheme_rejected_on_save | LOCKED — NOT DONE |
| T2 | Buy 10 Get 1 | 10→1, 25→2, 100→10; 9 rejected. PO, GRN and invoice agree, including partial receipts. | T2_buy10_get1_po_grn_invoice_partial_receipts | LOCKED — NOT DONE |
| T3 | Bonus stock | 10 paid + 2 free at ₹100 gives pre-GST payable ₹1,000; exactly 12 stock units added once; benefit ₹200 counted once. | T3_bonus_stock_payable_stock_and_benefit_once | LOCKED — NOT DONE |
| T4 | One scheme per line and fixed split | Scheme plus manual discount or manual free quantity rejected clearly. Fixed discount split over partial invoices with remainder on last invoice; combined pre-GST payable ₹900 in the stated example. | T4_fixed_scheme_split_partial_invoice_and_no_stacking | LOCKED — NOT DONE |
| T5 | Promotion source and history | Manufacturer/Distributor source shown correctly from PO to analytics. Old records do not change after scheme edit/end. | T5_scheme_source_and_historical_snapshot_after_edit | LOCKED — NOT DONE |
| T6 | Original commercial snapshot | Supplier's original rate, quantity, discount, free goods and scheme amount remain separately saved and never overwritten by computed scheme/landed-cost values. | T6_supplier_commercial_snapshot_is_immutable | LOCKED — NOT DONE |
| T7 | Multi-line freight allocation | ₹100 freight on ₹1,000 and ₹2,000 lines allocates ₹33.33 and ₹66.67; zero-value line gets zero. If all line values zero, allocate by accepted quantity. Allocation sum always equals charge. | T7_multi_line_freight_value_and_quantity_fallback | LOCKED — NOT DONE |
| T8 | Multiple GRNs/batches for one line | One line received 6+4 in two GRNs/batches with total cost ₹100 allocates ₹60 and ₹40, consistently on repeated reads/calculation. | T8_multi_grn_batch_allocation_is_reproducible | LOCKED — NOT DONE |
| T9 | Landed-cost eligibility and idempotency | Rejected/damaged units receive no landed cost; posting twice does not duplicate; reversed invoice excluded from cost, margin and comparison. | T9_landed_cost_accepted_units_idempotency_and_reversal | LOCKED — NOT DONE |
| T10 | Effective unit cost | 10 paid + 2 free at ₹100, 10% discount, freight ₹60: (₹900+₹60)/12 = ₹80 per accepted unit before GST. | T10_effective_cost_includes_free_units_discount_and_freight | LOCKED — NOT DONE |
| T11 | Purchase price movement | Same supplier/medicine rate ₹100 then ₹110 gives +₹10 and +10%. Missing previous rate or zero previous rate displays “-” without error. Rate movement and landed-cost movement shown separately. | T11_supplier_rate_and_landed_cost_movements | LOCKED — NOT DONE |
| T12 | Indicative margin | MRP ₹105, GST 5%, cost ₹80 gives pre-GST MRP ₹100, margin ₹20 and 20%. Label “Indicative, at MRP”; never label as actual profit. | T12_indicative_margin_excludes_output_gst | LOCKED — NOT DONE |
| T13 | Cost Analysis screen | Real screen shows two suppliers, scheme source, price change, landed cost and Pending where landed cost missing. | T13_cost_analysis_two_supplier_comparison_real_screen | LOCKED — NOT DONE |
| T14 | Regression | Existing PO, GRN, invoice, stock, payable and OCR tests remain passing. No OCR source or fixture changes. | T14_existing_procurement_stock_payable_and_ocr_regression | LOCKED — NOT DONE |

## Initial audit evidence (baseline)

- PO create/amend computes each line total after percentage and fixed scheme discount, but aggregate PO tax subtracts only percentage discount; the fixed scheme amount is omitted from the tax subtraction. This reproduces B3.
- Scheme resolution queries `CURRENT_DATE`, rather than the PO/invoice transaction date. This reproduces B5.
- Invoice scheme resolution applies the fixed scheme amount to each invoice line without allocating the PO discount over partial invoice quantities. This reproduces B1.
- Invoice free quantity resolution derives entitlement from invoice quantity rather than the PO's approved free entitlement and accepted receipt allocation. This reproduces B2.
- Scheme creation permits zero percentage, while scheme application rejects percentage values less than or equal to zero. This reproduces B10.
- Scheme creation has no edit/end lifecycle endpoint in the audited controller. This reproduces B6.
- Scheme form uses a required Medicine select despite an empty “All medicines” option, and generic number input has no decimal step. This reproduces B7 and B8.
- Analytics backend returns supplier comparison, but the Cost Analysis screen renders purchasePriceHistory only. This reproduces B9.
- Analytics computes margin as MRP minus pre-GST effective cost, with MRP not converted to pre-GST value. This reproduces B4.
- Both deployed Procurement.js copies at `frontend/Procurement/Procurement.js` and `backend/src/main/resources/static/Procurement/Procurement.js` have the same baseline blob SHA `377a98069c893e650110512664f69b76f59c3b4e`; they must remain byte-identical.

## Backlog

Empty at lock time. New findings after this commit are recorded here only and are not worked unless required to make one of B1–B10 or T1–T14 pass.
