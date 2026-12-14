# PR319 — Purchase Returns, Supplier Ledger & Stock Alerts

## Added
- Purchase return header and line tables linked to original purchase invoice lines and stock batches.
- Return posting with batch stock deduction, stock ledger outflow, supplier credit entry and reason capture.
- Quantity guard against returning more than received less previous returns, and against returning more than currently available batch stock.
- Supplier ledger entries on purchase posting and purchase return posting.
- Supplier ledger read endpoint.
- Low-stock, near-expiry (90 days) and expired stock alert endpoint and UI.
- Purchase Returns and Stock Alerts navigation pages.
- Invoice row lock before posting to prevent concurrent double posting.
- Purchase line schema extension for HSN, location, PTR, scheme amount and GST breakup groundwork.

## Important limitations
- This is not the final full lifecycle. OCR/upload, supplier payments, GST-compliant credit note numbering/adjustments, sales returns, quarantine, billing stock deduction, stock count adjustments, FEFO enforcement and backup/restore are still pending.
- Database changes are appended to the existing schema initialization script; validate on a backed-up development database first.
- Run the backend with Maven and test against the local PostgreSQL database before operational use.
