#!/usr/bin/env python3
"""Static contract checks for PR468 WP1 F-058–F-080 and F-080A.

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
require("-- PR468 WP1 F-058–F-080 + F-080A:" in schema,
        "fresh-install schema mirrors the PR468 additions")
require("CREATE TABLE IF NOT EXISTS dlm_schema_migrations" in schema
        and "VALUES ('PR468', 'APPLIED')" in schema,
        "fresh-install schema records PR468 as applied for the startup readiness gate")

migration_utility = (ROOT / "scripts/Apply-PR468-Migration.ps1").read_text()
require("has_schema_privilege(current_user,'public','USAGE')" in migration_utility
        and "has_schema_privilege(current_user,'public','CREATE')" in migration_utility,
        "migration utility preflights schema USAGE and CREATE privileges")
require("pg_get_userbyid(c.relowner)=current_user" in migration_utility
        and "must own public.pharmacy_medicines" in migration_utility,
        "migration utility requires ownership of the altered medicine table or superuser")
require("has_table_privilege(current_user,'public.pharmacy_staff','REFERENCES')" in migration_utility
        and "has_table_privilege(current_user,'public.medicine_catalogue_ingredients','SELECT')" in migration_utility,
        "migration utility preflights referenced-table and catalogue-read privileges")
require("if ($id.Count -ne 8" in migration_utility
        and "if ($LASTEXITCODE -ne 0)" in migration_utility,
        "migration utility validates complete privilege preflight response and psql exit status")
require("branch_available_quantity" in controller and "pharmacy_stock_blocks" in controller,
        "substitute stock quantity is branch-RLS scoped and subtracts active blocked quantities")

print("PR468 static contract checks passed. PostgreSQL/API/browser acceptance is still required.")

# Reset-tool safety contract: the historical SQL entry point is fail-closed,
# and the only reset path is an explicit local-development PowerShell tool.
retired_reset_sql = (ROOT / "scripts/pr416-reset-create-database.sql").read_text()
dev_reset = (ROOT / "scripts/reset-development-database.ps1").read_text()
require("RAISE EXCEPTION" in retired_reset_sql.upper()
        and "DROP DATABASE" not in retired_reset_sql.upper()
        and "CREATE DATABASE" not in retired_reset_sql.upper(),
        "legacy PR416 SQL reset entry point is retired and cannot mutate a database")
require("$env:SPRING_PROFILES_ACTIVE -cne 'dev'" in dev_reset
        and "$env:DLM_DATABASE_ENV -cne 'development'" in dev_reset
        and "$env:DLM_ALLOW_DEVELOPMENT_DB_RESET -cne 'true'" in dev_reset,
        "development reset requires explicit dev profile, environment label and opt-in")
require("^jdbc:postgresql://(localhost|127" in dev_reset
        and "DLM_DEVELOPMENT_DB_ALLOWLIST" in dev_reset
        and "production-like" in dev_reset.lower(),
        "development reset is loopback-only, exact-allowlisted and rejects production-like names")
require("DLM_DEV_RESET_DB_USERNAME" in dev_reset
        and "DLM_DEV_RESET_DB_PASSWORD" in dev_reset
        and "DLM_DEV_RESET_DB_OWNER" in dev_reset
        and "reset-admin role must be distinct" in dev_reset,
        "development reset uses dedicated reset-admin credentials separate from application credentials")
require("Read-Host" in dev_reset and "Typed database confirmation did not match" in dev_reset,
        "development reset requires typed exact database confirmation")
require("DROP DATABASE" in dev_reset and "CREATE DATABASE" in dev_reset
        and dev_reset.count("& $psql.Source -X -v ON_ERROR_STOP=1 -c") >= 3,
        "development reset executes separate guarded PostgreSQL commands outside a transaction")
