from pathlib import Path
import re
ROOT = Path(__file__).resolve().parents[1]
schema = (ROOT / "backend/src/main/resources/db/schema.sql").read_text()
ops = (ROOT / "backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyOperationsController.java").read_text()
returns = (ROOT / "backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyReturnsController.java").read_text()
purchase = (ROOT / "backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyPurchaseController.java").read_text()
config = (ROOT / "backend/src/main/resources/application.yml").read_text()

def check(condition, message):
    if not condition:
        raise AssertionError(message)
    print("PASS:", message)

for table in (
    "pharmacy_sales", "pharmacy_sale_lines", "pharmacy_sale_payments",
    "pharmacy_sales_returns", "pharmacy_sales_return_lines",
    "pharmacy_supplier_payments", "pharmacy_supplier_payment_allocations",
    "pharmacy_stock_count_sessions", "pharmacy_stock_count_lines",
    "pharmacy_audit_log",
):
    check(re.search(r"CREATE TABLE IF NOT EXISTS\s+" + table + r"\b", schema, re.I), f"schema defines {table}")

check("ORDER BY expiry_date,id FOR UPDATE" in ops, "sales lock eligible batches in FEFO order")
check("expiry_date>CURRENT_DATE" in ops and "recalled=FALSE" in ops and "quarantined=FALSE" in ops, "sales exclude expired, recalled and quarantined stock")
check("remaining.signum()>0" in ops, "insufficient stock aborts the sale transaction")
check("taxType" in ops and '"INTRA"' in ops and '"INTER"' in ops, "sales calculate intra/inter-state GST")
check("cgst_amount" in ops and "sgst_amount" in ops and "igst_amount" in ops, "sales and credit notes retain GST components")
check("Customer return pending inspection" in ops, "customer-return stock is quarantined")
check("pharmacy_supplier_payment_allocations" in ops, "supplier payments support invoice allocation")
check("pharmacy_stock_count_lines" in ops and "Approved physical stock count" in ops, "approved stock counts create adjustment ledger entries")
check("trg_pharmacy_stock_ledger_immutable" in schema, "stock ledger has append-only database trigger")
check("taxable_total" in schema and "cgst_total" in schema and "igst_total" in schema, "purchase credit notes store tax reversals")
check("DB_PASSWORD:Ashakr" not in config and "password: ${DB_PASSWORD}" in config, "hard-coded database password removed")
check("pg_dump" in (ROOT/"scripts/backup-pharmacy.ps1").read_text(), "database backup script uses pg_dump")
check("pg_restore" in (ROOT/"scripts/restore-pharmacy.ps1").read_text(), "database restore script uses pg_restore")
check("purchase_returns SET total_amount" in returns, "purchase returns update credit-note totals")
print("PR328 static regression checks passed.")
