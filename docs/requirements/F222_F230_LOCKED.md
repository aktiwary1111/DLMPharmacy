# F-222 to F-230 locked requirements (22 items)

This list is final. Anything new goes to the Backlog at the end and does not reopen the list.
Every item has a test that uses the numbers below and prints its ID in the CI log. D1, D5, D6, D7, D9, D10 and D11 are also tested through the real screen.

## New behaviour

| ID | Feature | Requirement and test numbers |
|---|---|---|
| D1 | F-222, F-229 | View and Edit for DRAFT/REVIEW invoices: header, lines, charges and total. A reason is required and audited. Totals are recalculated and rechecked; GRN matching is released and redone. POSTED/CANCELLED invoices cannot be edited. |
| D2 | F-225 | The number of a cancelled or reversed invoice can be used again (server check, every database rule and the older `/purchases` path). |
| D3 | F-225 | Duplicate = supplier + number + financial year (April to March), across all branches of the business, ignoring letter case and spaces. Another branch's duplicate is rejected without showing that branch's details. Number "1" dated 31-03-2027 and 01-04-2027 both save. |
| D4 | F-222, F-229 | Credit Note and Debit Note are removed from the invoice screens and rejected by the server. |
| D5 | F-223 | Bill 10 x ₹100, GST 5%, declared ₹1050, accepted 8: billed 10, payable ₹840, supplier claim ₹210, stock 8, landed cost on 8 only. The screen shows billed, accepted and claim. |
| D6 | F-224 | PO rate 100, invoice rate 102: the difference is shown and posting is blocked until a different user approves it with a reason; it then posts at 102. If rejected it stays unposted. |
| D7 | F-226 to F-228 | GST % on freight and other charges. Freight 100 at 5%: payable +105, tax +5, landed cost +100, split CGST/SGST or IGST. |
| D8 | F-229 | The older `/purchases/{id}/post` uses the same posting rules, or is blocked with a clear message. Old records stay readable. |
| D9 | F-230 | The user who posted an invoice cannot reverse it. A different authorised user must. Cancel and reverse need a reason and are audited. |
| D10 | F-224 | The invoice list shows the PO number, not the ID. |
| D11 | F-226 | Place of Supply is a state list and is compared with the state in the supplier GSTIN: same = CGST+SGST, different = IGST; a mismatch is rejected; skipped when GSTIN or place is blank. Reverse charge is rejected with a clear message. |
| D12 | F-230 | Reversal reopens the invoice's paid and free quantity on the PO. The old GRN and allocations stay as history, marked reversed, and cannot be reused. PO 10+1: receive, invoice, post, reverse, receive 10+1 again, corrected invoice with the same number: stock 11 and one payable. |

## Behaviour that must be proved by test

| ID | Requirement and test numbers |
|---|---|
| U1 | Round-off 0.50 saves and posts; 0.51 is rejected showing both totals. Invoice A001348 = 13720.00 with round-off 0.39. |
| U2 | One line 10+2 received as 6+1 and 4+1 in two GRNs with different batch and expiry. Short or excess free quantity is rejected. Two partial invoices post. |
| U3 | Wrong medicine, GST, discount, scheme, free quantity or a quantity above the PO is rejected. Rate differences follow D6. Valid partial invoices post. |
| U4 | D2 and D3 cases; concurrent identical requests save one invoice. |
| U5 | 1000 at 5% = 25+25 or IGST 50. Mixed 5% and 12% on one invoice. D11 cases. |
| U6 | Freight 100 on lines of 1000 and 2000 = 33.33 and 66.67; other charges the same. A zero-value line gets 0. All-zero lines share by accepted quantity. Totals are exact with and without GST. |
| U7 | Double and concurrent posting creates one ledger entry and no second stock entry. |
| U8 | Cancelling a draft releases its GRN. Reversing a two-GRN invoice removes the exact stock and payable once. Sold or blocked stock, or a linked payment, rejects the whole reversal. A second reversal is rejected. Includes the D5 invoice and its claim. |
| U9 | Edit quantity, rate and total, then post. |
| U10 | All existing tests pass. |

## How the rules work

- **One authorised user:** D6 and D9 need a second person. If the business has no other active user who can operate this page in this branch, the same person may approve, and the reason is still required and audited.
- **Supplier claim:** posting with fewer accepted units than billed needs a claim reason. The claim cannot be more than the rejected, damaged or short quantity recorded on the linked GRNs. Free quantity must always match.
- **Older purchase path:** `/purchases/{id}/post` calls the same posting code, so the supplier-declared total is now required there too.

## Backlog

- A batch's stored purchase rate stays at the PO rate when an invoice posts at an approved different rate. Payable and landed cost use the invoice rate.
