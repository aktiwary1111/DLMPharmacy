# F-245 to F-260 supplier payments and Procurement screens: locked requirements

Final list, agreed on 2 January 2027: 15 fixes (P1 to P15) and 14 tests (V1 to V14). Anything new goes to the Backlog, except a fault that loses money or blocks work.

## Fixes

| ID | Feature | Requirement |
|---|---|---|
| P1 | F-223, F-229 | GRN linking and invoice posting work on a live install. CI runs the application as the restricted live database user. |
| P2 | F-245, F-257 | The older path `POST /api/v1/pharmacy/suppliers/{id}/payments` follows the same approval rules. Its past payments count, so no invoice is paid twice. |
| P3 | F-259 | The supplier total covers all branches: 1000 + 400 = 1400. |
| P4 | F-250, F-259 | Returned goods reduce the amount due: 1000 - 300 = 700 maximum. |
| P5 | F-248 to F-250 | Advances are shown, can be applied to later invoices and can be moved with a reason. Opening balances can be paid. |
| P6 | F-257, F-258 | The creator or approver cannot reverse the payment. A sole authorised user can approve and reverse, with a reason. |
| P7 | F-252 to F-255 | A repeated UTR or cheque number is rejected, unless the first payment was cancelled or reversed. |
| P8 | F-245 to F-256 | Clear messages for future or invalid dates, inactive suppliers, amounts below 0.01 or with more than 2 decimals, and repeated or overlong voucher numbers. |
| P9 | F-256, F-257 | View, Reject and History on the screen. Approval needs a clear yes or no; an empty request does not post. |
| P10 | F-256 | The payment report and supplier totals include all posted payments. |
| P11 | F-260 | Ageing counts from the due date (invoice date + credit days), or the invoice date if no credit days are set. |
| P12 | F-256 | Automatic voucher number per branch and year. |
| P13 | Screens | All 7 Procurement tabs match the Customer List page: filters, sort, columns, export, total records and page numbers. |
| P14 | Screens | All Procurement forms match the Register Customer page: titled sections, red * on required fields, and the same button and field sizes and colours. |
| P15 | Screens | Each of the 7 Procurement tabs has its own JS and CSS file with its own methods and logic. No page file uses another page's file. Only the application's common parts (menu, login, message popup) are shared. |

## Tests

| ID | What must pass |
|---|---|
| V1 | Pay 1000 in full: 0 due. |
| V2 | Pay 400, then 600 on a second voucher: 600 due, then 0. |
| V3 | One 1500 voucher pays invoices of 1000 and 500. |
| V4 | 500 advance, then a 1000 invoice; apply the advance: 500 due. |
| V5 | Cash, bank, UPI, NEFT, RTGS and IMPS each post; all except cash need a reference. |
| V6 | Cheque needs a number; a bounced cheque is reversed and the amount is due again. |
| V7 | Two people pay 600 each on one 1000 invoice at the same time: only one is accepted. |
| V8 | Approving twice, or two people approving at once: one ledger entry. |
| V9 | Reversal restores the right amount due, including an applied advance. |
| V10 | Ageing groups are right at 0, 1, 30, 31, 60, 61, 90 and 91 days overdue. |
| V11 | The supplier statement matches the balance after payment, return, advance and reversal. |
| V12 | Another branch or business cannot view, approve, use or reverse a payment. |
| V13 | All existing tests pass, also as the restricted live database user. |
| V14 | A test compares the Procurement screens with the Customer pages, and fails if one page's JS or CSS file uses another page's file. |

P5, P6, P9, P11 and P12 are also tested through the real screen.

## How the rules work

- **P1:** the live database user also could not finish the first-time setup or sign in employees by employee ID or mobile number. Both are fixed under P1. Staff with only the Purchase Invoices page could not open the forms that list suppliers; this is fixed too.
- **P2:** payments recorded earlier through the older path become posted vouchers. They keep their number, date and amount, and a note says they had no approval.
- **P3:** the database keeps one balance per supplier. The update rebuilds running balances and moves opening balances to the correct side of the ledger. It changes no other amount, date or reference.
- **P6:** if a business has only two authorised users, the approver may reverse the payment, because nobody else can. The creator still cannot.
- **P7:** rejecting a payment cancels it (its status becomes CANCELLED), so its number can be used again. Payments from the older path block their UTR or cheque number in every branch until they are reversed. The update stops and lists the vouchers if a payment from the approval screen shares a number with any other live payment. Older payments that share a number only with each other do not stop it, because the old version had no way to reverse them.
- **Dates:** "today" for payments and ageing is the date in India.

## Backlog

- Bank statement matching.
- Cheque clearing dates.
- TDS on purchases.
