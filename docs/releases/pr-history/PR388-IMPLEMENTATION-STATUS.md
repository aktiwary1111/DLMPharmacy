# PR388 — Accounting Foundation Implementation Notes

## Baseline
Built from the user-supplied `DLM-Pharmacy-PR387-GTIN-UPIC-Identifier-Controls-SCHEMA-ONLY (1).zip`. This is a working development increment, not a production release.

## Implemented in this increment

### Database
- Added `pharmacy_accounts` with a seeded starter chart of accounts for cash, bank, clearing, receivables, inventory, GST, payables, capital, sales, returns, COGS and expenses.
- Added `pharmacy_journal_entries`, `pharmacy_journal_lines` and `pharmacy_accounting_audit`.
- Added branch ownership to journal headers.
- Added a deferred database constraint trigger that rejects journals with fewer than two lines, zero debits, or unequal debit and credit totals.
- Added database guards preventing deletion of journal headers and mutation of posted journal lines. The only permitted journal-header update is POSTED -> REVERSED.
- Added a one-reversal-per-original constraint and unique source reference constraint.
- Registered `PHARMACY_ACCOUNTING` in the security page catalogue and granted initial permissions to the demo ADMIN role.

### Backend
Added `PharmacyAccountingController`:
- `GET /api/v1/pharmacy/accounting/accounts`
- `GET /api/v1/pharmacy/accounting/journals`
- `GET /api/v1/pharmacy/accounting/journals/{id}`
- `GET /api/v1/pharmacy/accounting/accounts/{accountId}/ledger`
- `GET /api/v1/pharmacy/accounting/trial-balance`
- `POST /api/v1/pharmacy/accounting/journals`
- `POST /api/v1/pharmacy/accounting/journals/{id}/reverse`

Manual journal posting validates active accounts, at least two lines, one-sided debit/credit per line, positive totals and exact debit-credit equality. Writes require PHARMACY_ACCOUNTING page permission and permission to operate in the Active Branch. Journal reversals create a new opposite journal and retain the original record.

### Frontend
- Added an independent `Accounting/Accounting.js` and `Accounting/Accounting.css`.
- Added Accounting navigation and route.
- Added Chart of Accounts, Journal Register, Trial Balance and New Manual Journal workflows.
- Added journal detail and reversal action.
- Mirrored the changed frontend files into Spring Boot static resources.

### Configuration
- Removed the hardcoded fallback database password from `application.yml`. `DB_PASSWORD` must now be supplied through the runtime environment.

## Static checks completed
- 63/63 frontend JavaScript files passed `node --check`.
- 126 frontend/backend static-resource file pairs checked; 126 were byte-identical.
- Static source checks passed for the new accounting tables, chart seed, authorization, balanced-journal validation, reversal endpoint, database triggers and route registration.

## Not implemented in PR388
This increment establishes the accounting ledger foundation; it does **not** yet make the application a complete bookkeeping system:
- Sales, purchases, supplier payments, sales returns, purchase returns and stock adjustments are not yet automatically posted to journals.
- COGS and inventory valuation postings are not yet integrated.
- No customer/vendor subledger-to-GL reconciliation.
- No cashbook, bankbook, bank reconciliation, expense entry, period closing/locking, P&L, Balance Sheet, Cash Flow, or GST filing exports.
- No migration from historical operational records into opening journal balances.
- No role-permission UI configuration changes for non-admin roles beyond registering the accounting page and the demo ADMIN permission.

## Verification still required
The current environment has Java 21 but does not have Maven or PostgreSQL client/server tools available. Therefore:
- Maven compile/test was not run.
- Fresh-database and upgrade-database schema execution were not run.
- Spring Boot startup and live API persistence were not run.
- Browser end-to-end testing was not run.
- Database trigger behaviour and transactional rollback need live PostgreSQL tests.

Do not deploy this increment as production-ready until those checks pass and automatic journal posting is integrated and reconciled against operational transactions.
