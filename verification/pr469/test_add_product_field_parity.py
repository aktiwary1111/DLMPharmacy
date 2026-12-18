import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "backend/src/main/resources/static"
JAVA = ROOT / "backend/src/main/java/com/dlmpharmacy/pharmacy"
MIGRATIONS = ROOT / "backend/src/main/resources/db/migrations"
SCHEMA = ROOT / "backend/src/main/resources/db/schema.sql"

add = (STATIC / "AddProduct.js").read_text(encoding="utf-8")
bulk_js = (STATIC / "MedicineBulkRegistration.js").read_text(encoding="utf-8")
master = (STATIC / "MedicineMaster.js").read_text(encoding="utf-8")
api = (JAVA / "PharmacyMasterDataController.java").read_text(encoding="utf-8")
bulk_api = (JAVA / "MedicineBulkRegistrationController.java").read_text(encoding="utf-8")
db_sources = SCHEMA.read_text(encoding="utf-8") + "\n" + "\n".join(p.read_text(encoding="utf-8") for p in MIGRATIONS.glob("*.sql"))

db_map_match = re.search(r"const db=\{(.*?)\};", add, re.S)
assert db_map_match, "Add Product DB field mapping not found"
db_pairs = dict(re.findall(r"(\w+):'([^']+)'", db_map_match.group(1)))
bulk_columns = set(re.findall(r"new Column\(\"([^\"]+)\"", bulk_api))
master_block = master[master.index("const columns=["):master.index("const actions=")]
bulk_block = bulk_js[bulk_js.index("const COLUMNS=["):bulk_js.index("];", bulk_js.index("const COLUMNS=["))]
master_columns = set(re.findall(r"\['([^']+)'", master_block))
bulk_ui_columns = set(re.findall(r"\['([^']+)'", bulk_block))

# These are deliberately represented by the Add Product repeatable controls rather than duplicate flat columns.
bulk_structured = {"ingredientsJson", "identifiersJson", "productImagesJson"}
derived = {"activeIngredientDetails"}
for key in db_pairs:
    if key in {"sku"}:
        continue
    if key in derived:
        assert "ingredientsJson" in bulk_columns, "Composition must flow from structured ingredients"
        continue
    assert key in bulk_columns or key == "barcode", f"Bulk Excel is missing Add Product field: {key}"
    if key not in {"barcode"}:
        assert key in bulk_ui_columns, f"Bulk preview UI is missing Excel field: {key}"

# Every persisted scalar mapping must have a DB column and both create/update API handling.
for key, column in db_pairs.items():
    if key in {"sku", "activeIngredientDetails"}:
        continue
    assert re.search(r"\b" + re.escape(column) + r"\b", db_sources), f"Database column missing: {column}"
    assert f'value(r,"{key}")' in api or f'r.get("{key}")' in api or f'required(r,"{key}")' in api or f'defaultValue(r,"{key}"' in api or f'dateValue(r,"{key}")' in api or key in {"manufacturer", "preferredSupplierId"}, f"Create/update API does not map Add Product field: {key}"

# Landing catalogue exposes every scalar field; structured details have explicit summaries.
for key, column in db_pairs.items():
    if key in {"sku", "activeIngredientDetails", "barcode"}:
        continue
    assert column in master_columns or key in {"categoryId"}, f"Medicine Master landing page missing Add Product field: {key}"
assert "ingredients_summary" in master and "identifiers_summary" in master and "product_images_summary" in master
assert "ingredientsJson" in bulk_columns and "identifiersJson" in bulk_columns and "productImagesJson" in bulk_columns
print(f"PASS: {len(db_pairs)} Add Product DB mappings checked against API, database, bulk Excel/preview and Medicine Master.")

# Supplier Registration UI fields must be persisted by the supplier API and schema.
supplier_ui = (STATIC / "Suppliers/SupplierRegistration.js").read_text(encoding="utf-8")
supplier_schema = SCHEMA.read_text(encoding="utf-8")
supplier_table = supplier_schema[supplier_schema.index("CREATE TABLE IF NOT EXISTS pharmacy_suppliers"):supplier_schema.index("-- schema_bootstrap")]
supplier_columns = {"alternate_number": "alternateNumber", "state_name": "stateName", "bank_name": "bankName", "account_holder_name": "accountHolderName", "account_number": "accountNumber", "ifsc_code": "ifscCode", "upi_id": "upiId", "country": "country"}
supplier_api_block = api[api.index('@GetMapping("/suppliers")'):api.index('@GetMapping("/customers/{id}")')]
for column, key in supplier_columns.items():
    assert column in supplier_table, f"Supplier database column missing: {column}"
    assert key in supplier_ui, f"Supplier UI field missing: {key}"
    assert f'value(r,"{key}")' in supplier_api_block or f'{key}=' in supplier_api_block, f"Supplier API does not persist {key}"
assert "state_code" not in supplier_table, "Supplier schema must not retain the removed State Code column."
assert "stateCode" not in supplier_ui and "State Code" not in supplier_ui, "Supplier UI must not expose State Code."
assert "stateCode" not in supplier_api_block and "State Code" not in supplier_api_block, "Supplier API must not require or validate State Code."
assert "GSTIN must contain exactly 15 alphanumeric characters." in supplier_api_block
assert '@PutMapping("/suppliers/{id}")' in supplier_api_block, "Supplier update API is missing."
assert "existing?'/suppliers/'+existing.id" in supplier_ui, "Supplier edit form must call the update API."
print(f"PASS: {len(supplier_columns)} supplier fields checked across UI, API and database; State Code removed; edit API present.")