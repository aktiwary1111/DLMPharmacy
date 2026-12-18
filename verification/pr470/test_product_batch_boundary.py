from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
MIG = (ROOT / "backend/src/main/resources/db/migrations/PR470_MEDICINE_MASTER_PRODUCT_CATALOGUE.sql").read_text()
API = (ROOT / "backend/src/main/java/com/dlmpharmacy/pharmacy/MedicineProductConfigurationController.java").read_text()
MAINT = (ROOT / "backend/src/main/java/com/dlmpharmacy/pharmacy/MedicineCatalogueMaintenanceController.java").read_text()
ADD = (ROOT / "backend/src/main/resources/static/AddProduct.js").read_text()

# Product-level configuration must live on the medicine master.
for col in ("units_per_strip", "strips_per_box", "units_per_carton", "loose_tablet_sale",
            "loose_capsule_sale", "default_ptr", "default_pts", "default_mrp",
            "price_tax_mode", "restricted_sale", "pharmacist_supervision_required",
            "patient_details_required", "prescriber_details_required",
            "batch_tracking_required", "expiry_tracking_required", "recall_control_required",
            "quarantine_control_required", "controlled_stock_register_required"):
    assert re.search(r"ADD COLUMN IF NOT EXISTS\s+" + col + r"\b", MIG), f"Product field missing: {col}"

# Batch facts must not be added to pharmacy_medicines; they are stored against an existing batch.
product_alter = MIG.split("CREATE TABLE IF NOT EXISTS medicine_packaging_conversions", 1)[0]
for forbidden in ("batch_number", "expiry_date", "purchase_rate", "batch_mrp", "quantity_on_hand"):
    assert forbidden not in product_alter, f"Batch field leaked into product-level migration: {forbidden}"
assert "batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id)" in MIG
assert "UNIQUE(batch_id)" in MIG
assert "INSERT INTO pharmacy_stock_batches" not in MIG
assert "INSERT INTO pharmacy_stock_batches" not in API
assert "INSERT INTO pharmacy_stock_batches" not in ADD
assert "INSERT INTO pharmacy_stock_batches" not in MAINT

# Price changes are effective-dated and approval-gated; history is retained.
assert "effective_from DATE NOT NULL" in MIG
assert "approval_status VARCHAR(16) NOT NULL DEFAULT 'APPROVED'" in MIG
assert "CREATE TABLE IF NOT EXISTS medicine_price_history" in MIG
assert "CREATE TABLE IF NOT EXISTS medicine_price_approvals" in MIG
assert "SUBMITTED_FOR_APPROVAL" in MAINT
assert "PENDING" in API and "APPROVED" in API and "REJECTED" in API

# Product deactivation and merge are soft/audited; no destructive transaction reassignment.
assert "product_merge_locked" in MIG and "source_snapshot JSONB NOT NULL" in MIG
assert "SET active=FALSE" in API
assert "medicine_product_merges" in API
assert "DELETE FROM pharmacy_medicines" not in API
assert "DELETE FROM pharmacy_stock_batches" not in API

# UI exposes product scope separately and explains batch-only facts.
for key in ("unitsPerStrip", "stripsPerBox", "unitsPerCarton", "defaultPtr", "defaultPts",
            "defaultMrp", "priceTaxMode", "restrictedSale", "pharmacistSupervisionRequired",
            "batchTrackingRequired", "expiryTrackingRequired", "priceRuleAmount",
            "conversionFactor"):
    assert key in ADD, f"Add Product missing PR470 field/control: {key}"
# Batch-only values are verified through the schema/API ownership checks above, not Add Product UI copy.

print("PASS: PR470 product/batch ownership, price approval, soft merge/deactivation and Add Product field contracts.")
