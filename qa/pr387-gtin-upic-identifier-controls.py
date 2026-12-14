from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
schema=(ROOT/'backend/src/main/resources/db/schema.sql').read_text()
checks={
 'All PR387 database DDL is in schema.sql': '-- PR387: GTIN / UPIC identifier controls (schema.sql only)' in schema and 'pharmacy_is_valid_gtin' in schema,
 'GTIN validator is SQL-language and safe for schema.sql semicolon splitting': 'LANGUAGE SQL' in schema and 'LANGUAGE plpgsql' not in schema[schema.index('-- PR387: GTIN / UPIC identifier controls (schema.sql only)'):],
 'UPIC is an allowed identifier scheme': "'UPIC'" in schema,
 'GTIN check-digit constraint is present': 'ck_medicine_identifier_gtin_valid' in schema,
 'Canonical GTIN uniqueness index covers EAN/UPC aliases': 'uq_medicine_catalogue_gtin_canonical' in schema and "WHEN 'EAN' THEN 'GTIN-13'" in schema and "WHEN 'UPC' THEN 'GTIN-12'" in schema,
 'UPIC global uniqueness index is present': 'uq_medicine_catalogue_upic_value' in schema,
 'No custom migration runner or separate PR387 migration remains': not (ROOT/'backend/src/main/java/com/dlmclinicflow/config/Pr387IdentifierMigrationRunner.java').exists() and not (ROOT/'backend/src/main/resources/db/migrations/PR387_GTIN_UPIC_IDENTIFIER_CONTROLS.sql').exists(),
 'Backend validates GTIN and UPIC': 'validateProductIdentifier(scheme,code.trim())' in (ROOT/'backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java').read_text(),
 'Add Product UI exposes UPIC and validates GTIN': "'UPIC'" in (ROOT/'frontend/AddProduct.js').read_text() and 'validGtin' in (ROOT/'frontend/AddProduct.js').read_text(),
 'Medicine Master displays GTIN and UPIC': "['gtin_values','GTIN'" in (ROOT/'frontend/MedicineMaster.js').read_text() and "['upic_values','Manufacturer UPIC'" in (ROOT/'frontend/MedicineMaster.js').read_text(),
 'Billing supports identifier search wording': 'GTIN / manufacturer UPIC' in (ROOT/'frontend/Billing/PharmacyBillForm.js').read_text(),
 'Frontend/backend copies are byte-identical': all((ROOT/'frontend'/f).read_bytes()==(ROOT/'backend/src/main/resources/static'/f).read_bytes() for f in ['AddProduct.js','MedicineMaster.js','Inventory/Inventory.js','Billing/PharmacyBillForm.js']),
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+name)
if not all(checks.values()): raise SystemExit(1)
