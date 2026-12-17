#!/usr/bin/env python3
"""Static contract checks for PR468 WP1 and F-134.

These checks do not replace PostgreSQL integration, authenticated API or browser tests.
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
migration = (ROOT / "backend/src/main/resources/db/migrations/PR468_MEDICINE_FAMILY_VARIANTS_AND_SUBSTITUTES.sql").read_text()
schema = (ROOT / "backend/src/main/resources/db/schema.sql").read_text()
controller = (ROOT / "backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyMasterDataController.java").read_text()
editor = (ROOT / "backend/src/main/resources/static/AddProduct.js").read_text()
master = (ROOT / "backend/src/main/resources/static/MedicineMaster.js").read_text()

def require(condition, message):
    if not condition:
        raise AssertionError(message)
    print(f"PASS | {message}")

require("medicine_families" in migration and "medicine_family_id" in migration,
        "family table and variant foreign key are present")
require("medicine_dosage_forms" in migration and "dosage_form_id" in migration,
        "normalized dosage-form master is present")
require("medicine_strengths" in migration and "strength_id" in migration,
        "normalized strength master is present")
require("medicine_catalogue_ingredients" in migration and "ingredient_role='ACTIVE'" in migration,
        "family backfill uses structured active ingredient names")
require("family_composition_signature" in migration and "strength_value" not in migration[migration.index("family_composition_signature"):migration.index("UPDATE pharmacy_medicines m\nSET dosage_form_id")],
        "family grouping excludes strength so strengths remain variants")
require("brand_name" in migration and "manufacturer" in migration,
        "family identity includes brand and manufacturer")
require("medicine_substitute_links" in migration and "SAME_COMPOSITION" in migration and "THERAPEUTIC_ALTERNATIVE" in migration,
        "both substitute relationship types are constrained")
require("approval_status='PENDING'" in controller and "requireDispensingPharmacist" in controller,
        "substitute approval is pending and authenticated pharmacist approval is enforced")
require("activeCompositionSignature" in controller and "dosage form and route" in controller,
        "same-composition links validate structured ingredients, strength, form and route")
require("substituteMarkup()" in editor and "THERAPEUTIC_ALTERNATIVE" in editor,
        "product editor exposes substitute mapping controls")
require("medicine_family_name" in master and "Medicine family" in master,
        "medicine catalogue exposes family identity")
require("DROP TABLE" not in migration.upper() and "TRUNCATE " not in migration.upper() and not re.search(r"\bDELETE\s+FROM\b", migration, re.I),
        "migration contains no destructive table/data operation")
require("-- PR468 WP1 + F-134:" in schema,
        "fresh-install schema mirrors the PR468 additions")
require("branch_available_quantity" in controller and "pharmacy_stock_blocks" in controller,
        "substitute stock quantity is branch-RLS scoped and subtracts active blocked quantities")

print("PR468 static contract checks passed. PostgreSQL/API/browser acceptance is still required.")
