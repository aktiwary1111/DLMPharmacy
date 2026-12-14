# DLM Pharmacy phased roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Pharmacy profile, medicine master, supplier master, customer master | Foundation present |
| 2A | Purchase draft, invoice header and lines, duplicate invoice guard, atomic goods receipt, batch stock, stock ledger, inventory search/summary | Implemented in this package; requires database startup verification |
| 2B | Local invoice file upload, PaddleOCR offline extraction, confidence display, review/edit extracted fields, unmatched medicine mapping | Planned / not implemented |
| 2C | Purchase returns, supplier ledger, stock adjustments, low-stock and expiry alert workflows | Planned |
| 3 | Purchase orders, supplier payments and reconciliation | Planned |
| 4 | Retail POS, batch FEFO selection, GST, payment, atomic stock deduction and sales returns | Planned |
| 5 | Customer loyalty and offers | Planned |
| 6 | Sales, margin, stock valuation, GST, supplier/customer ledgers, audit, backup/restore | Planned |

## Offline deployment decision
Initial release is a single-computer offline application. Spring Boot, PostgreSQL, invoice storage and OCR processing run locally. No cloud OCR/API or LAN/multi-computer features are included in this phase. Keep service and persistence boundaries modular for a possible later online deployment.

## Purchase posting safeguards
- Saving a purchase creates a draft and does not change stock.
- Posting is a single database transaction: batch quantities, stock ledger rows and invoice status commit together or roll back together.
- Duplicate supplier invoice numbers are rejected per supplier.
- Batch number, expiry, positive quantity and non-negative price/tax values are validated.
- Current posting endpoint does not support editing a posted invoice or purchase returns; use a controlled return/adjustment workflow when implemented.
