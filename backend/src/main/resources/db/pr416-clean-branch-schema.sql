-- DLM Pharmacy PR416 clean business-and-branch bootstrap schema.
-- Generated from the inspected PR416 schema DDL; clinic domain tables and demo seed data excluded.
-- Fresh-install schema for the branch-first PR416 foundation. Apply only to a new, empty database.
CREATE EXTENSION IF NOT EXISTS pgcrypto@@

-- businesses
CREATE TABLE IF NOT EXISTS businesses (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    legal_name VARCHAR(250),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(200) NOT NULL,
    address_line1 VARCHAR(250),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    postal_code VARCHAR(20),
    timezone VARCHAR(60) DEFAULT 'Asia/Kolkata',
    currency_code CHAR(3) DEFAULT 'INR',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- medicine_catalogue
CREATE TABLE IF NOT EXISTS medicine_catalogue (
    id BIGSERIAL PRIMARY KEY,
    identity_key VARCHAR(64) NOT NULL UNIQUE,
    product_name VARCHAR(200) NOT NULL,
    generic_name VARCHAR(200), brand_name VARCHAR(150), manufacturer VARCHAR(200),
    dosage_form VARCHAR(80), strength VARCHAR(80), pack_size VARCHAR(80),
    active_ingredient_details VARCHAR(1000), barcode VARCHAR(100),
    catalogue_source VARCHAR(40) NOT NULL DEFAULT 'LOCAL',
    external_catalogue_id VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- medicine_units
CREATE TABLE IF NOT EXISTS medicine_units (
  id BIGSERIAL PRIMARY KEY,
  unit_code VARCHAR(40) NOT NULL UNIQUE,
  display_name VARCHAR(80) NOT NULL,
  unit_kind VARCHAR(24) NOT NULL CHECK (unit_kind IN ('UCUM','PHARMACY_PACK','COUNT','MASS','VOLUME')),
  ucum_code VARCHAR(40),
  base_unit_code VARCHAR(40),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- permissions
CREATE TABLE IF NOT EXISTS permissions (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(120) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE
)@@

-- pharmacy_accounts
CREATE TABLE IF NOT EXISTS pharmacy_accounts (
  id BIGSERIAL PRIMARY KEY,
  account_code VARCHAR(20) NOT NULL UNIQUE,
  account_name VARCHAR(120) NOT NULL,
  account_type VARCHAR(20) NOT NULL CHECK (account_type IN ('ASSET','LIABILITY','EQUITY','INCOME','EXPENSE')),
  normal_balance VARCHAR(6) NOT NULL CHECK (normal_balance IN ('DEBIT','CREDIT')),
  is_control_account BOOLEAN NOT NULL DEFAULT FALSE,
  is_system_account BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_audit_log
CREATE TABLE IF NOT EXISTS pharmacy_audit_log (
  id BIGSERIAL PRIMARY KEY,
  entity_type VARCHAR(40) NOT NULL,
  entity_id BIGINT NOT NULL,
  action VARCHAR(40) NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_categories
CREATE TABLE IF NOT EXISTS pharmacy_categories (
    id BIGSERIAL PRIMARY KEY, name VARCHAR(120) NOT NULL UNIQUE,
    description VARCHAR(500), active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_customers
CREATE TABLE IF NOT EXISTS pharmacy_customer_categories (
    id BIGSERIAL PRIMARY KEY,
    category_code VARCHAR(40) NOT NULL UNIQUE,
    category_name VARCHAR(120) NOT NULL UNIQUE,
    min_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (min_discount_pct >= 0 AND min_discount_pct <= 100),
    max_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (max_discount_pct >= min_discount_pct AND max_discount_pct <= 100),
    default_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (default_discount_pct >= min_discount_pct AND default_discount_pct <= max_discount_pct),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

CREATE TABLE IF NOT EXISTS pharmacy_customers (
    id BIGSERIAL PRIMARY KEY, customer_code VARCHAR(80) NOT NULL UNIQUE, customer_name VARCHAR(200) NOT NULL,
    phone VARCHAR(30), email VARCHAR(200), date_of_birth DATE, gender VARCHAR(30),
    address_line1 VARCHAR(250), city VARCHAR(100), state VARCHAR(100), postal_code VARCHAR(20),
    credit_balance NUMERIC(14,2) NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_doctors
CREATE TABLE IF NOT EXISTS pharmacy_doctors (
  id BIGSERIAL PRIMARY KEY, doctor_name VARCHAR(180) NOT NULL, registration_number VARCHAR(100) NOT NULL UNIQUE,
  mobile VARCHAR(20) NOT NULL, email VARCHAR(180), specialization VARCHAR(120), clinic_name VARCHAR(180), address VARCHAR(500),
  active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_manufacturers
CREATE TABLE IF NOT EXISTS pharmacy_manufacturers (
  id BIGSERIAL PRIMARY KEY,
  manufacturer_name VARCHAR(200) NOT NULL,
  normalized_name VARCHAR(200) NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_opening_stock_entries
CREATE TABLE IF NOT EXISTS pharmacy_opening_stock_entries (
 id BIGSERIAL PRIMARY KEY, entry_number VARCHAR(40) NOT NULL UNIQUE,
 status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','POSTED','CANCELLED')),
 opening_date DATE NOT NULL, notes VARCHAR(1000), created_by VARCHAR(120), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, posted_at TIMESTAMPTZ
)@@

-- pharmacy_profile
CREATE TABLE IF NOT EXISTS pharmacy_profile (
    id BIGINT PRIMARY KEY,
    pharmacy_name VARCHAR(200) NOT NULL DEFAULT 'DLM Pharmacy',
    legal_name VARCHAR(250),
    gstin VARCHAR(20),
    drug_license_number VARCHAR(80),
    phone VARCHAR(30),
    email VARCHAR(200),
    address_line1 VARCHAR(250),
    city VARCHAR(100), state VARCHAR(100), postal_code VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_staff
CREATE TABLE IF NOT EXISTS pharmacy_staff (
  id BIGSERIAL PRIMARY KEY, full_name VARCHAR(180) NOT NULL, employee_id VARCHAR(80), mobile VARCHAR(20) NOT NULL,
  email VARCHAR(180), is_salesperson BOOLEAN NOT NULL DEFAULT FALSE, is_dispensing_pharmacist BOOLEAN NOT NULL DEFAULT FALSE, is_delivery_executive BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (is_salesperson OR is_dispensing_pharmacist OR is_delivery_executive)
)@@

-- pharmacy_stock_count_sessions
CREATE TABLE IF NOT EXISTS pharmacy_stock_count_sessions (
  id BIGSERIAL PRIMARY KEY,
  count_number VARCHAR(40) NOT NULL UNIQUE,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','APPROVED','CANCELLED')),
  notes VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at TIMESTAMPTZ
)@@

-- pharmacy_suppliers
CREATE TABLE IF NOT EXISTS pharmacy_suppliers (
    id BIGSERIAL PRIMARY KEY, supplier_code VARCHAR(80) NOT NULL UNIQUE, supplier_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(150), phone VARCHAR(30), email VARCHAR(200), gstin VARCHAR(20),
    drug_license_number VARCHAR(80), address_line1 VARCHAR(250), city VARCHAR(100), state VARCHAR(100), postal_code VARCHAR(20),
    opening_balance NUMERIC(14,2) NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT TRUE, notes VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- schema_bootstrap
CREATE TABLE IF NOT EXISTS schema_bootstrap (
    id INTEGER PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- security_pages
CREATE TABLE IF NOT EXISTS security_pages (
    id BIGSERIAL PRIMARY KEY,
    page_code VARCHAR(80) NOT NULL UNIQUE,
    page_name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    module VARCHAR(100) NOT NULL,
    default_supported_scope VARCHAR(30) NOT NULL DEFAULT 'ACTIVE_BRANCH',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- app_users
CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id BIGINT NOT NULL REFERENCES businesses(id),
    username VARCHAR(120) NOT NULL,
    email VARCHAR(200),
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    phone VARCHAR(30),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    password_change_required BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(business_id, username)
)@@

-- branches
CREATE TABLE IF NOT EXISTS branches (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT NOT NULL REFERENCES businesses(id),
    code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(200) NOT NULL,
    address_line1 VARCHAR(250),
    address_line2 VARCHAR(250),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    postal_code VARCHAR(20),
    timezone VARCHAR(60) DEFAULT 'Asia/Kolkata',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(business_id, code)
)@@

-- medicine_catalogue_aliases
CREATE TABLE IF NOT EXISTS medicine_catalogue_aliases (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  alias_text VARCHAR(200) NOT NULL,
  alias_type VARCHAR(24) NOT NULL DEFAULT 'SEARCH' CHECK (alias_type IN ('SEARCH','LOCAL_NAME','LEGACY_NAME','TRANSLITERATION')),
  UNIQUE(catalogue_id,alias_text,alias_type)
)@@

-- medicine_catalogue_identifiers
CREATE TABLE IF NOT EXISTS medicine_catalogue_identifiers (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  identifier_scheme VARCHAR(24) NOT NULL CHECK (identifier_scheme IN ('GTIN-8','GTIN-12','GTIN-13','GTIN-14','EAN','UPC','LOCAL','OTHER')),
  identifier_value VARCHAR(100) NOT NULL,
  packaging_level VARCHAR(24) NOT NULL DEFAULT 'EACH' CHECK (packaging_level IN ('EACH','INNER_PACK','CASE','PALLET','OTHER')),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(identifier_scheme,identifier_value,packaging_level)
)@@

-- medicine_catalogue_ingredients
CREATE TABLE IF NOT EXISTS medicine_catalogue_ingredients (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  ingredient_name VARCHAR(200) NOT NULL,
  ingredient_code_system VARCHAR(40),
  ingredient_code VARCHAR(100),
  strength_value NUMERIC(14,6),
  strength_unit_code VARCHAR(40),
  strength_text VARCHAR(120),
  ingredient_role VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (ingredient_role IN ('ACTIVE','EXCIPIENT','OTHER')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_branch_code_sequence
CREATE TABLE IF NOT EXISTS pharmacy_branch_code_sequence (
  business_id BIGINT PRIMARY KEY REFERENCES businesses(id),
  last_value BIGINT NOT NULL CHECK (last_value >= 0)
)@@

-- pharmacy_business_profile
CREATE TABLE IF NOT EXISTS pharmacy_business_profile (
  business_id BIGINT PRIMARY KEY REFERENCES businesses(id),
  constitution VARCHAR(40) NOT NULL DEFAULT 'SOLE_PROPRIETORSHIP',
  legal_name VARCHAR(250) NOT NULL,
  trade_name VARCHAR(250),
  proprietor_name VARCHAR(200),
  proprietor_pan VARCHAR(10),
  entity_pan VARCHAR(10),
  registered_address TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city VARCHAR(120),
  state VARCHAR(120),
  postal_code VARCHAR(12),
  country VARCHAR(80) NOT NULL DEFAULT 'India',
  business_start_date DATE,
  financial_year_start_month SMALLINT NOT NULL DEFAULT 4 CHECK (financial_year_start_month BETWEEN 1 AND 12),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((constitution <> 'SOLE_PROPRIETORSHIP') OR proprietor_pan IS NOT NULL)
)@@

-- pharmacy_gst_registrations
CREATE TABLE IF NOT EXISTS pharmacy_gst_registrations (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  gstin VARCHAR(15) NOT NULL,
  state_code VARCHAR(2) NOT NULL,
  state_name VARCHAR(100) NOT NULL,
  registration_type VARCHAR(40) NOT NULL DEFAULT 'REGULAR',
  effective_from DATE NOT NULL,
  effective_to DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  principal_place TEXT,
  certificate_file_name VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id,gstin),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
)@@

-- pharmacy_medicines
CREATE TABLE IF NOT EXISTS pharmacy_medicines (
    id BIGSERIAL PRIMARY KEY, sku VARCHAR(80) NOT NULL UNIQUE, barcode VARCHAR(100) UNIQUE,
    medicine_name VARCHAR(200) NOT NULL, generic_name VARCHAR(200), brand_name VARCHAR(150),
    manufacturer VARCHAR(200), category_id BIGINT REFERENCES pharmacy_categories(id),
    dosage_form VARCHAR(80), strength VARCHAR(80), pack_size VARCHAR(80), unit_of_measure VARCHAR(30) NOT NULL DEFAULT 'UNIT',
    hsn_code VARCHAR(20), gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (gst_rate >= 0 AND gst_rate <= 100),
    prescription_required BOOLEAN NOT NULL DEFAULT FALSE,
    reorder_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    reorder_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (reorder_quantity >= 0),
    active BOOLEAN NOT NULL DEFAULT TRUE, notes VARCHAR(1000),
    product_category VARCHAR(60) NOT NULL DEFAULT 'Medicine', product_type VARCHAR(60) NOT NULL DEFAULT 'Allopathic',
    marketer VARCHAR(200), route_of_administration VARCHAR(80), concentration VARCHAR(100),
    purchase_unit VARCHAR(40), base_stock_unit VARCHAR(40),
    units_per_purchase_pack NUMERIC(14,3) NOT NULL DEFAULT 1 CHECK (units_per_purchase_pack > 0),
    can_sell_loose BOOLEAN NOT NULL DEFAULT FALSE, product_image_url VARCHAR(1000), description VARCHAR(2000),
    gst_type VARCHAR(30) NOT NULL DEFAULT 'TAXABLE', drug_schedule VARCHAR(80),
    controlled_medicine BOOLEAN NOT NULL DEFAULT FALSE, drug_license_details VARCHAR(300),
    storage_condition VARCHAR(120), cold_chain_required BOOLEAN NOT NULL DEFAULT FALSE,
    maximum_stock_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (maximum_stock_level >= 0),
    dosage_form_details VARCHAR(120), material VARCHAR(120), product_size VARCHAR(80),
    capacity VARCHAR(80), volume VARCHAR(80), sterile BOOLEAN, warranty VARCHAR(100),
    active_ingredient_details VARCHAR(1000), route_notes VARCHAR(300),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_purchase_invoices
CREATE TABLE IF NOT EXISTS pharmacy_purchase_invoices (
 id BIGSERIAL PRIMARY KEY, supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id),
 supplier_invoice_number VARCHAR(100) NOT NULL, invoice_date DATE NOT NULL,
 invoice_file_name VARCHAR(255), invoice_file_path TEXT, intake_status VARCHAR(24) NOT NULL DEFAULT 'DRAFT' CHECK (intake_status IN ('DRAFT','REVIEW','POSTED','CANCELLED')),
 subtotal NUMERIC(14,2) NOT NULL DEFAULT 0, discount_total NUMERIC(14,2) NOT NULL DEFAULT 0,
 tax_total NUMERIC(14,2) NOT NULL DEFAULT 0, grand_total NUMERIC(14,2) NOT NULL DEFAULT 0,
 notes VARCHAR(1000), posted_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(supplier_id,supplier_invoice_number)
)@@

-- pharmacy_sales
CREATE TABLE IF NOT EXISTS pharmacy_sales (
  id BIGSERIAL PRIMARY KEY,
  invoice_number VARCHAR(40) NOT NULL UNIQUE,
  customer_id BIGINT REFERENCES pharmacy_customers(id),
  invoice_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  place_of_supply_state VARCHAR(100),
  pharmacy_state VARCHAR(100),
  tax_type VARCHAR(10) NOT NULL CHECK (tax_type IN ('INTRA','INTER','EXEMPT')),
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  taxable_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  cgst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  sgst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  igst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'POSTED' CHECK(status IN ('POSTED','CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_supplier_ledger
CREATE TABLE IF NOT EXISTS pharmacy_supplier_ledger (
 id BIGSERIAL PRIMARY KEY, supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id),
 transaction_type VARCHAR(30) NOT NULL CHECK(transaction_type IN ('OPENING','PURCHASE','PURCHASE_RETURN','PAYMENT','ADJUSTMENT')),
 reference_type VARCHAR(30) NOT NULL, reference_id BIGINT NOT NULL, debit NUMERIC(14,2) NOT NULL DEFAULT 0,
 credit NUMERIC(14,2) NOT NULL DEFAULT 0, balance_after NUMERIC(14,2) NOT NULL DEFAULT 0,
 transaction_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, notes VARCHAR(500),
 CHECK(debit>=0 AND credit>=0 AND NOT(debit>0 AND credit>0))
)@@

-- pharmacy_supplier_payments
CREATE TABLE IF NOT EXISTS pharmacy_supplier_payments (
  id BIGSERIAL PRIMARY KEY,
  supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id),
  voucher_number VARCHAR(40) NOT NULL UNIQUE,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode VARCHAR(24) NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
  reference_number VARCHAR(100),
  notes VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- reference_data
CREATE TABLE IF NOT EXISTS reference_data (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT REFERENCES businesses(id),
    data_type VARCHAR(80) NOT NULL,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(200) NOT NULL,
    parent_id BIGINT REFERENCES reference_data(id),
    sort_order INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE(business_id, data_type, code)
)@@

-- roles
CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT NOT NULL REFERENCES businesses(id),
    code VARCHAR(80) NOT NULL,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    system_role BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE(business_id, code)
)@@

-- audit_events
CREATE TABLE IF NOT EXISTS audit_events (
    id BIGSERIAL PRIMARY KEY,
    business_id BIGINT NOT NULL REFERENCES businesses(id),
    branch_id BIGINT REFERENCES branches(id),
    user_id UUID REFERENCES app_users(id),
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT,
    action VARCHAR(100) NOT NULL,
    details JSONB,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- medicine_catalogue_packages
CREATE TABLE IF NOT EXISTS medicine_catalogue_packages (
  id BIGSERIAL PRIMARY KEY,
  catalogue_id BIGINT NOT NULL REFERENCES medicine_catalogue(id) ON DELETE CASCADE,
  package_code VARCHAR(40) NOT NULL,
  package_name VARCHAR(100) NOT NULL,
  contained_quantity NUMERIC(14,6) NOT NULL CHECK(contained_quantity > 0),
  contained_unit_code VARCHAR(40) NOT NULL REFERENCES medicine_units(unit_code),
  parent_package_id BIGINT REFERENCES medicine_catalogue_packages(id),
  gtin_identifier_id BIGINT REFERENCES medicine_catalogue_identifiers(id),
  is_base_package BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(catalogue_id,package_code)
)@@

-- medicine_product_image_gallery
CREATE TABLE IF NOT EXISTS medicine_product_image_gallery (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(80) NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  image_bytes BYTEA NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 2097152),
  sha256_hex CHAR(64) NOT NULL,
  view_label VARCHAR(40) NOT NULL DEFAULT 'Other',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- medicine_product_images
CREATE TABLE IF NOT EXISTS medicine_product_images (
  id BIGSERIAL PRIMARY KEY,
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id) ON DELETE CASCADE,
  image_type VARCHAR(12) NOT NULL CHECK (image_type IN ('FRONT','BACK')),
  file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(80) NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
  image_bytes BYTEA NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 2097152),
  sha256_hex CHAR(64) NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(medicine_id,image_type)
)@@

-- password_reset_tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
)@@

-- pharmacy_branch_gst_mapping
CREATE TABLE IF NOT EXISTS pharmacy_branch_gst_mapping (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  branch_id BIGINT NOT NULL REFERENCES branches(id),
  gst_registration_id BIGINT NOT NULL REFERENCES pharmacy_gst_registrations(id),
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
)@@

-- pharmacy_journal_entries
CREATE TABLE IF NOT EXISTS pharmacy_journal_entries (
  id BIGSERIAL PRIMARY KEY,
  journal_number VARCHAR(40) NOT NULL UNIQUE,
  journal_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source_type VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
  source_id BIGINT,
  description VARCHAR(500) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED','REVERSED')),
  reversal_of BIGINT REFERENCES pharmacy_journal_entries(id),
  created_by UUID REFERENCES app_users(id),
  posted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (reversal_of IS NULL OR reversal_of <> id)
)@@

-- pharmacy_purchase_lines
CREATE TABLE IF NOT EXISTS pharmacy_purchase_lines (
 id BIGSERIAL PRIMARY KEY, purchase_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id) ON DELETE CASCADE,
 medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id), batch_number VARCHAR(100),
 expiry_date DATE, quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0), free_quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(free_quantity>=0),
 purchase_rate NUMERIC(14,4) NOT NULL CHECK(purchase_rate>=0), mrp NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(mrp>=0),
 discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(discount_pct BETWEEN 0 AND 100), gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(gst_rate BETWEEN 0 AND 100),
 line_total NUMERIC(14,2) NOT NULL DEFAULT 0
)@@

-- pharmacy_purchase_returns
CREATE TABLE IF NOT EXISTS pharmacy_purchase_returns (
 id BIGSERIAL PRIMARY KEY, purchase_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id),
 supplier_id BIGINT NOT NULL REFERENCES pharmacy_suppliers(id), return_number VARCHAR(50) NOT NULL UNIQUE,
 return_date DATE NOT NULL DEFAULT CURRENT_DATE, reason VARCHAR(300) NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'POSTED' CHECK(status IN ('POSTED','CANCELLED')),
 total_amount NUMERIC(14,2) NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_sale_payments
CREATE TABLE IF NOT EXISTS pharmacy_sale_payments (
  id BIGSERIAL PRIMARY KEY,
  sale_id BIGINT NOT NULL REFERENCES pharmacy_sales(id),
  payment_mode VARCHAR(24) NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
  reference_number VARCHAR(100),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_sales_returns
CREATE TABLE IF NOT EXISTS pharmacy_sales_returns (
  id BIGSERIAL PRIMARY KEY,
  sale_id BIGINT NOT NULL REFERENCES pharmacy_sales(id),
  return_number VARCHAR(40) NOT NULL UNIQUE,
  reason VARCHAR(300) NOT NULL,
  return_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  cgst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  sgst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  igst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  grand_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'POSTED' CHECK(status IN ('POSTED','CANCELLED'))
)@@

-- pharmacy_stock_batches
CREATE TABLE IF NOT EXISTS pharmacy_stock_batches (
 id BIGSERIAL PRIMARY KEY, medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id), batch_number VARCHAR(100) NOT NULL,
 expiry_date DATE NOT NULL, purchase_rate NUMERIC(14,4) NOT NULL DEFAULT 0, mrp NUMERIC(14,2) NOT NULL DEFAULT 0,
 quantity_on_hand NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(quantity_on_hand>=0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(medicine_id,batch_number,expiry_date)
)@@

-- pharmacy_supplier_payment_allocations
CREATE TABLE IF NOT EXISTS pharmacy_supplier_payment_allocations (
  id BIGSERIAL PRIMARY KEY,
  payment_id BIGINT NOT NULL REFERENCES pharmacy_supplier_payments(id),
  purchase_id BIGINT NOT NULL REFERENCES pharmacy_purchase_invoices(id),
  amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
  UNIQUE(payment_id,purchase_id)
)@@

-- role_page_permissions
CREATE TABLE IF NOT EXISTS role_page_permissions (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    page_id BIGINT NOT NULL REFERENCES security_pages(id) ON DELETE CASCADE,
    access_level VARCHAR(10) NOT NULL DEFAULT 'NONE' CHECK (access_level IN ('NONE','VIEW','OPERATE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES app_users(id),
    updated_by UUID REFERENCES app_users(id),
    UNIQUE(role_id,page_id)
)@@

-- role_permissions
CREATE TABLE IF NOT EXISTS role_permissions (
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY(role_id, permission_id)
)@@

-- sessions
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    active_branch_id BIGINT REFERENCES branches(id),
    refresh_token_hash VARCHAR(255),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMPTZ
)@@

-- user_branch_access
CREATE TABLE IF NOT EXISTS user_branch_access (
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    branch_id BIGINT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    can_operate BOOLEAN NOT NULL DEFAULT TRUE,
    can_view BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY(user_id, branch_id)
)@@

-- user_roles
CREATE UNIQUE INDEX IF NOT EXISTS uq_app_users_username_ci ON app_users(LOWER(username))@@

CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY(user_id, role_id)
)@@

-- pharmacy_accounting_audit
CREATE TABLE IF NOT EXISTS pharmacy_accounting_audit (
  id BIGSERIAL PRIMARY KEY,
  journal_id BIGINT REFERENCES pharmacy_journal_entries(id),
  action VARCHAR(30) NOT NULL,
  actor_id UUID REFERENCES app_users(id),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)@@

-- pharmacy_journal_lines
CREATE TABLE IF NOT EXISTS pharmacy_journal_lines (
  id BIGSERIAL PRIMARY KEY,
  journal_id BIGINT NOT NULL REFERENCES pharmacy_journal_entries(id),
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  account_id BIGINT NOT NULL REFERENCES pharmacy_accounts(id),
  line_description VARCHAR(300),
  debit NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)),
  UNIQUE(journal_id,line_number)
)@@

-- pharmacy_opening_stock_lines
CREATE TABLE IF NOT EXISTS pharmacy_opening_stock_lines (
 id BIGSERIAL PRIMARY KEY, entry_id BIGINT NOT NULL REFERENCES pharmacy_opening_stock_entries(id) ON DELETE CASCADE,
 medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id), batch_id BIGINT REFERENCES pharmacy_stock_batches(id),
 batch_number VARCHAR(100) NOT NULL, manufacturing_date DATE, expiry_date DATE NOT NULL,
 quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0), purchase_rate NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK(purchase_rate>=0),
 mrp NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(mrp>=0), rack_shelf VARCHAR(100),
 UNIQUE(entry_id,medicine_id,batch_number,expiry_date)
)@@

-- pharmacy_purchase_return_lines
CREATE TABLE IF NOT EXISTS pharmacy_purchase_return_lines (
 id BIGSERIAL PRIMARY KEY, return_id BIGINT NOT NULL REFERENCES pharmacy_purchase_returns(id),
 purchase_line_id BIGINT NOT NULL REFERENCES pharmacy_purchase_lines(id), medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
 batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id), quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0),
 unit_cost NUMERIC(14,4) NOT NULL DEFAULT 0, line_amount NUMERIC(14,2) NOT NULL DEFAULT 0
)@@

-- pharmacy_sale_lines
CREATE TABLE IF NOT EXISTS pharmacy_sale_lines (
  id BIGSERIAL PRIMARY KEY,
  sale_id BIGINT NOT NULL REFERENCES pharmacy_sales(id),
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id),
  quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0),
  unit_price NUMERIC(14,2) NOT NULL,
  discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  taxable_amount NUMERIC(14,2) NOT NULL,
  cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(14,2) NOT NULL
)@@

-- pharmacy_stock_blocks
CREATE TABLE IF NOT EXISTS pharmacy_stock_blocks (
 id BIGSERIAL PRIMARY KEY, block_number VARCHAR(40) NOT NULL UNIQUE,
 batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id), quantity_blocked NUMERIC(14,3) NOT NULL CHECK(quantity_blocked>0),
 quantity_released NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(quantity_released>=0), quantity_disposed NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK(quantity_disposed>=0),
 reason VARCHAR(80) NOT NULL, remarks VARCHAR(1000), status VARCHAR(20) NOT NULL DEFAULT 'BLOCKED' CHECK(status IN ('BLOCKED','PARTIALLY_RELEASED','RELEASED','DISPOSED','PARTIALLY_DISPOSED')),
 blocked_by VARCHAR(120), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, closed_at TIMESTAMPTZ,
 CHECK(quantity_released+quantity_disposed<=quantity_blocked)
)@@

-- pharmacy_stock_count_lines
CREATE TABLE IF NOT EXISTS pharmacy_stock_count_lines (
  id BIGSERIAL PRIMARY KEY,
  session_id BIGINT NOT NULL REFERENCES pharmacy_stock_count_sessions(id),
  batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id),
  system_quantity NUMERIC(14,3) NOT NULL,
  counted_quantity NUMERIC(14,3) NOT NULL CHECK(counted_quantity>=0),
  variance NUMERIC(14,3) NOT NULL,
  UNIQUE(session_id,batch_id)
)@@

-- pharmacy_stock_ledger
CREATE TABLE IF NOT EXISTS pharmacy_stock_ledger (
 id BIGSERIAL PRIMARY KEY, medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id), batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id),
 transaction_type VARCHAR(30) NOT NULL, reference_type VARCHAR(30) NOT NULL, reference_id BIGINT NOT NULL,
 quantity_in NUMERIC(14,3) NOT NULL DEFAULT 0, quantity_out NUMERIC(14,3) NOT NULL DEFAULT 0,
 balance_after NUMERIC(14,3) NOT NULL, transaction_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 notes VARCHAR(500)
)@@

-- pharmacy_sales_return_lines
CREATE TABLE IF NOT EXISTS pharmacy_sales_return_lines (
  id BIGSERIAL PRIMARY KEY,
  return_id BIGINT NOT NULL REFERENCES pharmacy_sales_returns(id),
  sale_line_id BIGINT NOT NULL REFERENCES pharmacy_sale_lines(id),
  medicine_id BIGINT NOT NULL REFERENCES pharmacy_medicines(id),
  batch_id BIGINT NOT NULL REFERENCES pharmacy_stock_batches(id),
  quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0),
  taxable_amount NUMERIC(14,2) NOT NULL,
  cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(14,2) NOT NULL
)@@

CREATE OR REPLACE FUNCTION pharmacy_is_valid_gtin(p_value TEXT, p_length INTEGER)
RETURNS BOOLEAN
LANGUAGE SQL
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_value IS NULL
      OR p_length NOT IN (8, 12, 13, 14)
      OR length(p_value) <> p_length
      OR p_value !~ '^[0-9]+$'
    THEN FALSE
    ELSE
      (10 - (
        SELECT (COALESCE(SUM(
          substring(p_value, position, 1)::INTEGER *
          CASE WHEN ((p_length - position) % 2) = 1 THEN 3 ELSE 1 END
        ), 0)::INTEGER % 10)
        FROM generate_series(1, p_length - 1) AS gs(position)
      )) % 10 = right(p_value, 1)::INTEGER
  END
$$@@

CREATE SEQUENCE IF NOT EXISTS pharmacy_customer_code_seq START WITH 1 INCREMENT BY 1@@

CREATE SEQUENCE IF NOT EXISTS pharmacy_medicine_sku_seq START WITH 1 INCREMENT BY 1@@

ALTER TABLE businesses DROP COLUMN IF EXISTS code@@

ALTER TABLE businesses DROP COLUMN IF EXISTS address_line2@@

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'@@




ALTER TABLE pharmacy_medicines ADD COLUMN IF NOT EXISTS catalogue_id BIGINT REFERENCES medicine_catalogue(id)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS salutation VARCHAR(30)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS middle_name VARCHAR(120)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS age INTEGER@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS blood_group VARCHAR(10) DEFAULT 'Unknown'@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(30)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS country VARCHAR(80) DEFAULT 'India'@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS category_code VARCHAR(40) REFERENCES pharmacy_customer_categories(category_code)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS gstin VARCHAR(20)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS pan VARCHAR(10)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS business_name VARCHAR(200)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS customer_type VARCHAR(20) NOT NULL DEFAULT 'Individual'@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS credit_balance NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS marital_status@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS occupation@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS address_line2@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS emergency_contact_name@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS emergency_contact_relationship@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS emergency_contact_phone@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS emergency_contact@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS referred_by@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS allergies@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS existing_conditions@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS current_medications@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS credit_limit@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS credit_terms@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS loyalty_id@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS preferred_contact@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS marketing_opt_in@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS tax_profile@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS business_type@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS preferred_branch@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS service_preference@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS occasion_date@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS account_note@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS acquisition_source@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS contact_person@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS opening_balance@@

ALTER TABLE pharmacy_customers DROP COLUMN IF EXISTS notes@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS is_delivery_executive BOOLEAN NOT NULL DEFAULT FALSE@@

ALTER TABLE pharmacy_staff DROP CONSTRAINT IF EXISTS pharmacy_staff_check@@

ALTER TABLE pharmacy_staff DROP CONSTRAINT IF EXISTS pharmacy_staff_role_check@@

ALTER TABLE pharmacy_staff ADD CONSTRAINT pharmacy_staff_role_check CHECK (is_salesperson OR is_dispensing_pharmacist OR is_delivery_executive)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS salutation VARCHAR(20)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS first_name VARCHAR(100)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS last_name VARCHAR(100)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS gender VARCHAR(20)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(20)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS date_of_birth DATE@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS age INTEGER@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS blood_group VARCHAR(10) DEFAULT 'Unknown'@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS pan VARCHAR(10)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS address_line1 VARCHAR(500)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS city VARCHAR(100)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS state VARCHAR(100)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS postal_code VARCHAR(12)@@

ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India'@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS doctor_id VARCHAR(80)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS email VARCHAR(180)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS salutation VARCHAR(20)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS first_name VARCHAR(100)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS last_name VARCHAR(100)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS gender VARCHAR(20)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(20)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS date_of_birth DATE@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS age INTEGER@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS blood_group VARCHAR(10) DEFAULT 'Unknown'@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS pan VARCHAR(10)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS address_line1 VARCHAR(500)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS city VARCHAR(100)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS state VARCHAR(100)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS postal_code VARCHAR(12)@@

ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India'@@

ALTER TABLE pharmacy_stock_batches
  ADD COLUMN IF NOT EXISTS hsn_code VARCHAR(20),
  ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS discount_pct NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS scheme_amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS location_code VARCHAR(40)@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS ptr NUMERIC(14,4) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS scheme_amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS taxable_value NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS ocr_reviewed_at TIMESTAMPTZ@@

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS supplier_gstin_snapshot VARCHAR(15)@@

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS invoice_kind VARCHAR(20) NOT NULL DEFAULT 'TAX_INVOICE'@@

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS place_of_supply VARCHAR(100)@@

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS reverse_charge BOOLEAN NOT NULL DEFAULT FALSE@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS pack_size VARCHAR(80)@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS units_per_pack NUMERIC(14,3) NOT NULL DEFAULT 1@@

ALTER TABLE pharmacy_purchase_return_lines
  ADD COLUMN IF NOT EXISTS taxable_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0@@

ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS manufacturer_id BIGINT REFERENCES pharmacy_manufacturers(id),
  ADD COLUMN IF NOT EXISTS therapeutic_category VARCHAR(120),
  ADD COLUMN IF NOT EXISTS product_weightage NUMERIC(14,6) CHECK (product_weightage IS NULL OR product_weightage >= 0),
  ADD COLUMN IF NOT EXISTS product_weightage_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS packaging_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS pack_quantity NUMERIC(14,6) CHECK (pack_quantity IS NULL OR pack_quantity > 0),
  ADD COLUMN IF NOT EXISTS pack_quantity_unit VARCHAR(40)@@

ALTER TABLE medicine_catalogue_ingredients ADD COLUMN IF NOT EXISTS source_system VARCHAR(40) NOT NULL DEFAULT 'LOCAL'@@

ALTER TABLE medicine_catalogue_identifiers ADD COLUMN IF NOT EXISTS source_system VARCHAR(40) NOT NULL DEFAULT 'LOCAL'@@

ALTER TABLE medicine_catalogue_packages ADD COLUMN IF NOT EXISTS source_system VARCHAR(40) NOT NULL DEFAULT 'LOCAL'@@

ALTER TABLE medicine_catalogue
  ADD COLUMN IF NOT EXISTS therapeutic_category VARCHAR(120),
  ADD COLUMN IF NOT EXISTS product_weightage NUMERIC(14,6) CHECK (product_weightage IS NULL OR product_weightage >= 0),
  ADD COLUMN IF NOT EXISTS product_weightage_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS packaging_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS pack_quantity NUMERIC(14,6) CHECK (pack_quantity IS NULL OR pack_quantity > 0),
  ADD COLUMN IF NOT EXISTS pack_quantity_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS manufacturer_id BIGINT REFERENCES pharmacy_manufacturers(id)@@

ALTER TABLE pharmacy_medicines ALTER COLUMN sku SET DEFAULT ('DLM-MED-' || LPAD(nextval('pharmacy_medicine_sku_seq')::TEXT,6,'0'))@@

ALTER TABLE pharmacy_stock_batches ADD COLUMN IF NOT EXISTS rack_shelf VARCHAR(100)@@

ALTER TABLE medicine_catalogue_identifiers
  DROP CONSTRAINT IF EXISTS medicine_catalogue_identifiers_identifier_scheme_check@@

ALTER TABLE medicine_catalogue_identifiers
  ADD CONSTRAINT medicine_catalogue_identifiers_identifier_scheme_check
  CHECK (identifier_scheme IN ('GTIN-8','GTIN-12','GTIN-13','GTIN-14','EAN','UPC','UPIC','LOCAL','OTHER'))@@

ALTER TABLE medicine_catalogue_identifiers
  DROP CONSTRAINT IF EXISTS ck_medicine_identifier_gtin_valid@@

ALTER TABLE medicine_catalogue_identifiers
  ADD CONSTRAINT ck_medicine_identifier_gtin_valid CHECK (
    (identifier_scheme='GTIN-8' AND pharmacy_is_valid_gtin(identifier_value,8)) OR
    (identifier_scheme='GTIN-12' AND pharmacy_is_valid_gtin(identifier_value,12)) OR
    (identifier_scheme='GTIN-13' AND pharmacy_is_valid_gtin(identifier_value,13)) OR
    (identifier_scheme='GTIN-14' AND pharmacy_is_valid_gtin(identifier_value,14)) OR
    (identifier_scheme IN ('EAN','UPC','UPIC','LOCAL','OTHER'))
  ) NOT VALID@@

ALTER TABLE medicine_catalogue_identifiers
  DROP CONSTRAINT IF EXISTS ck_medicine_identifier_upic_length@@

ALTER TABLE medicine_catalogue_identifiers
  ADD CONSTRAINT ck_medicine_identifier_upic_length
  CHECK (identifier_scheme <> 'UPIC' OR (length(trim(identifier_value)) BETWEEN 1 AND 100)) NOT VALID@@

ALTER TABLE pharmacy_journal_entries ADD COLUMN IF NOT EXISTS branch_id BIGINT REFERENCES branches(id)@@

ALTER TABLE branches ADD COLUMN IF NOT EXISTS branch_type VARCHAR(40) NOT NULL DEFAULT 'RETAIL'@@

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS reporting_only BOOLEAN NOT NULL DEFAULT FALSE@@

ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS address_line2 TEXT@@

ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS city VARCHAR(120)@@

ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS state VARCHAR(120)@@

ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS postal_code VARCHAR(12)@@

ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS country VARCHAR(80) NOT NULL DEFAULT 'India'@@

CREATE INDEX IF NOT EXISTS idx_role_page_permissions_role ON role_page_permissions(role_id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_catalogue_id ON pharmacy_medicines(catalogue_id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_name ON pharmacy_medicines (LOWER(medicine_name))@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_generic ON pharmacy_medicines (LOWER(generic_name))@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_staff_employee_id ON pharmacy_staff(LOWER(employee_id)) WHERE employee_id IS NOT NULL AND employee_id<>''@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_doctors_doctor_id ON pharmacy_doctors(doctor_id)@@

CREATE UNIQUE INDEX IF NOT EXISTS idx_pharmacy_doctors_name ON pharmacy_doctors(LOWER(doctor_name))@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_stock_batches_expiry ON pharmacy_stock_batches(expiry_date)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_stock_ledger_medicine_date ON pharmacy_stock_ledger(medicine_id,transaction_at)@@

CREATE INDEX IF NOT EXISTS idx_supplier_ledger_supplier_date ON pharmacy_supplier_ledger(supplier_id,transaction_at)@@

CREATE INDEX IF NOT EXISTS idx_purchase_returns_purchase ON pharmacy_purchase_returns(purchase_id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_batch_fefo ON pharmacy_stock_batches(medicine_id,expiry_date,id) WHERE quantity_on_hand>0@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_sales_date ON pharmacy_sales(invoice_date)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_audit_entity ON pharmacy_audit_log(entity_type,entity_id,occurred_at)@@

CREATE INDEX IF NOT EXISTS idx_medicine_catalogue_name ON medicine_catalogue (LOWER(product_name))@@

CREATE INDEX IF NOT EXISTS idx_medicine_catalogue_generic ON medicine_catalogue (LOWER(generic_name))@@

-- Ensure catalogue columns exist before creating indexes. This is required when a
-- previous startup partially created medicine_catalogue before failing later.
ALTER TABLE medicine_catalogue
  ADD COLUMN IF NOT EXISTS catalogue_source VARCHAR(40) NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN IF NOT EXISTS external_catalogue_id VARCHAR(120)@@

CREATE INDEX IF NOT EXISTS idx_medicine_catalogue_external ON medicine_catalogue(catalogue_source, external_catalogue_id)@@

CREATE INDEX IF NOT EXISTS idx_catalogue_ingredients_catalogue ON medicine_catalogue_ingredients(catalogue_id,sort_order)@@

CREATE INDEX IF NOT EXISTS idx_catalogue_identifiers_value ON medicine_catalogue_identifiers(identifier_value)@@

CREATE INDEX IF NOT EXISTS idx_catalogue_aliases_text ON medicine_catalogue_aliases(LOWER(alias_text))@@



-- manufacturer/pack/market identity needs reviewed matching before consolidation.
CREATE INDEX IF NOT EXISTS idx_medicine_master_barcode ON pharmacy_medicines(barcode) WHERE barcode IS NOT NULL@@

CREATE INDEX IF NOT EXISTS idx_medicine_master_active_name ON pharmacy_medicines(active,LOWER(medicine_name))@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_manufacturer ON pharmacy_medicines(manufacturer_id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_medicines_therapeutic_category ON pharmacy_medicines(LOWER(therapeutic_category))@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_catalogue_one_primary_identifier
  ON medicine_catalogue_identifiers(catalogue_id) WHERE is_primary=TRUE@@

CREATE INDEX IF NOT EXISTS idx_medicine_product_image_gallery_medicine ON medicine_product_image_gallery(medicine_id,sort_order,id)@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_product_image_gallery_primary ON medicine_product_image_gallery(medicine_id) WHERE is_primary=TRUE@@

CREATE INDEX IF NOT EXISTS idx_stock_blocks_batch ON pharmacy_stock_blocks(batch_id,status)@@

CREATE INDEX IF NOT EXISTS idx_opening_stock_date ON pharmacy_opening_stock_entries(opening_date,status)@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_opening_stock_batch ON pharmacy_opening_stock_lines(medicine_id,batch_number,expiry_date)@@

-- The expression index also prevents legacy EAN/UPC labels from duplicating canonical GTIN values.
CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_catalogue_gtin_canonical
  ON medicine_catalogue_identifiers (
    (CASE identifier_scheme WHEN 'EAN' THEN 'GTIN-13' WHEN 'UPC' THEN 'GTIN-12' ELSE identifier_scheme END),
    identifier_value,
    packaging_level
  )
  WHERE identifier_scheme IN ('GTIN-8','GTIN-12','GTIN-13','GTIN-14','EAN','UPC')@@

-- UPIC identifies the product, not an individual packaging level.
CREATE UNIQUE INDEX IF NOT EXISTS uq_medicine_catalogue_upic_value
  ON medicine_catalogue_identifiers(identifier_value)
  WHERE identifier_scheme='UPIC'@@

CREATE INDEX IF NOT EXISTS idx_catalogue_identifiers_scheme_value
  ON medicine_catalogue_identifiers(identifier_scheme,identifier_value)@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_journal_source ON pharmacy_journal_entries(source_type,source_id) WHERE source_id IS NOT NULL@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_journal_reversal ON pharmacy_journal_entries(reversal_of) WHERE reversal_of IS NOT NULL@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_journal_date ON pharmacy_journal_entries(journal_date,id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_journal_lines_account ON pharmacy_journal_lines(account_id,journal_id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_journal_branch_date ON pharmacy_journal_entries(branch_id,journal_date,id)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_gst_business ON pharmacy_gst_registrations(business_id,status)@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_branch_gst_branch ON pharmacy_branch_gst_mapping(branch_id,effective_from,effective_to)@@

-- Stock movement history is append-only; corrections must be compensating movements.
CREATE OR REPLACE FUNCTION pharmacy_reject_stock_ledger_mutation() RETURNS trigger
LANGUAGE plpgsql
AS 'BEGIN
  RAISE EXCEPTION ''pharmacy_stock_ledger is append-only; create a compensating stock movement instead'';
END;'@@
DROP TRIGGER IF EXISTS trg_pharmacy_stock_ledger_immutable ON pharmacy_stock_ledger@@
CREATE TRIGGER trg_pharmacy_stock_ledger_immutable
BEFORE UPDATE OR DELETE ON pharmacy_stock_ledger
FOR EACH ROW EXECUTE FUNCTION pharmacy_reject_stock_ledger_mutation()@@



-- Enforce double-entry balance at transaction commit, including direct SQL writes.
CREATE OR REPLACE FUNCTION pharmacy_assert_journal_balanced() RETURNS trigger
LANGUAGE plpgsql
AS 'DECLARE
  v_journal_id BIGINT;
  v_line_count BIGINT;
  v_debit NUMERIC(16,2);
  v_credit NUMERIC(16,2);
BEGIN
  IF TG_TABLE_NAME = ''pharmacy_journal_entries'' THEN
    v_journal_id := NEW.id;
  ELSE
    v_journal_id := COALESCE(NEW.journal_id, OLD.journal_id);
  END IF;
  SELECT COUNT(*),COALESCE(SUM(debit),0),COALESCE(SUM(credit),0)
    INTO v_line_count,v_debit,v_credit
    FROM pharmacy_journal_lines WHERE journal_id=v_journal_id;
  IF v_line_count < 2 OR v_debit <= 0 OR v_debit <> v_credit THEN
    RAISE EXCEPTION ''Journal % must contain at least two lines with equal debit and credit totals'',v_journal_id;
  END IF;
  RETURN NULL;
END;'@@
DROP TRIGGER IF EXISTS trg_pharmacy_journal_entry_balanced ON pharmacy_journal_entries@@
CREATE CONSTRAINT TRIGGER trg_pharmacy_journal_entry_balanced
AFTER INSERT OR UPDATE ON pharmacy_journal_entries
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION pharmacy_assert_journal_balanced()@@
DROP TRIGGER IF EXISTS trg_pharmacy_journal_line_balanced ON pharmacy_journal_lines@@
CREATE CONSTRAINT TRIGGER trg_pharmacy_journal_line_balanced
AFTER INSERT OR UPDATE OR DELETE ON pharmacy_journal_lines
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION pharmacy_assert_journal_balanced()@@

-- Posted journal content is immutable. A correction is always a separate reversal journal.
CREATE OR REPLACE FUNCTION pharmacy_reject_journal_line_mutation() RETURNS trigger
LANGUAGE plpgsql
AS 'BEGIN
  RAISE EXCEPTION ''Posted journal lines are immutable; create a reversal journal instead'';
END;'@@
DROP TRIGGER IF EXISTS trg_pharmacy_journal_line_immutable ON pharmacy_journal_lines@@
CREATE TRIGGER trg_pharmacy_journal_line_immutable
BEFORE UPDATE OR DELETE ON pharmacy_journal_lines
FOR EACH ROW EXECUTE FUNCTION pharmacy_reject_journal_line_mutation()@@

CREATE OR REPLACE FUNCTION pharmacy_guard_journal_entry_mutation() RETURNS trigger
LANGUAGE plpgsql
AS 'BEGIN
  IF TG_OP = ''DELETE'' THEN
    RAISE EXCEPTION ''Journal entries cannot be deleted; create a reversal journal instead'';
  END IF;
  IF OLD.status <> ''POSTED'' OR NEW.status <> ''REVERSED'' OR
     ROW(NEW.journal_number,NEW.journal_date,NEW.source_type,NEW.source_id,NEW.description,NEW.reversal_of,NEW.created_by,NEW.posted_at,NEW.created_at,NEW.branch_id)
       IS DISTINCT FROM
     ROW(OLD.journal_number,OLD.journal_date,OLD.source_type,OLD.source_id,OLD.description,OLD.reversal_of,OLD.created_by,OLD.posted_at,OLD.created_at,OLD.branch_id) THEN
    RAISE EXCEPTION ''Only a POSTED to REVERSED status transition is permitted on a journal entry'';
  END IF;
  RETURN NEW;
END;'@@
DROP TRIGGER IF EXISTS trg_pharmacy_journal_entry_immutable ON pharmacy_journal_entries@@
CREATE TRIGGER trg_pharmacy_journal_entry_immutable
BEFORE UPDATE OR DELETE ON pharmacy_journal_entries
FOR EACH ROW EXECUTE FUNCTION pharmacy_guard_journal_entry_mutation()@@


INSERT INTO pharmacy_customer_categories(category_code,category_name,min_discount_pct,max_discount_pct,default_discount_pct) VALUES ('RETAIL','Retail',0,0,0) ON CONFLICT(category_code) DO NOTHING@@

INSERT INTO security_pages(page_code,page_name,description,module,default_supported_scope) VALUES
 ('DASHBOARD','Dashboard','Pharmacy dashboard and operational summary','Main','ACTIVE_BRANCH'),
 ('MEDICINE_MASTER','Medicine Master','Product catalogue and medicine identity','Main','ACTIVE_BRANCH'),
 ('SUPPLIERS','Suppliers','Supplier master and supplier details','Main','ACTIVE_BRANCH'),
 ('CUSTOMERS','Customers','Customer register and customer details','Main','ACTIVE_BRANCH'),
 ('BILLING','Billing','Sales register, new bills and bill actions','Main','ACTIVE_BRANCH'),
 ('ACCOUNTING','Accounting','Chart of accounts, journals, ledgers and financial statements','Main','ACTIVE_BRANCH'),
 ('REPORTS','Reports','Sales, stock, tax, supplier and audit reports','Main','ACTIVE_BRANCH'),
 ('INVENTORY','Inventory','Inventory balances, batch details and stock ledger','Stock','ACTIVE_BRANCH'),
 ('OPENING_STOCK','Opening Stock','Opening stock entry and posting','Stock','ACTIVE_BRANCH'),
 ('BLOCKED_STOCK','Blocked Stock','Block, release and dispose stock','Stock','ACTIVE_BRANCH'),
 ('STOCK_ALERTS','Stock Alerts','Low stock, near expiry and expired stock alerts','Stock','ACTIVE_BRANCH'),
 ('PURCHASE_INVOICES','Purchase Invoices','Supplier invoices, OCR and goods receipt','Purchases','ACTIVE_BRANCH'),
 ('PURCHASE_RETURNS','Purchase Returns','Purchase returns and supplier ledger','Purchases','ACTIVE_BRANCH'),
 ('BUSINESS_PROFILE','Business Profile','Legal and business profile settings','Administration','ACTIVE_BRANCH'),
 ('GST_REGISTRATIONS','GST Registrations','Business GST registrations','Administration','ACTIVE_BRANCH'),
 ('BRANCH_MANAGEMENT','Branch Management','Business branch setup and maintenance','Administration','ACTIVE_BRANCH'),
 ('EMPLOYEES','Employee','Employee register and employee details','Administration','ACTIVE_BRANCH'),
 ('DOCTORS','Doctor','Doctor register and doctor details','Administration','ACTIVE_BRANCH'),
 ('USER_MANAGEMENT','User Management','Administrative user accounts and branch assignments','Administration','ACTIVE_BRANCH'),
 ('ROLE_PERMISSION_MANAGEMENT','Role & Permission Management','Configure access to every Pharmacy menu and submenu','Administration','ACTIVE_BRANCH')
ON CONFLICT(page_code) DO UPDATE SET page_name=EXCLUDED.page_name,description=EXCLUDED.description,module=EXCLUDED.module,status='ACTIVE'@@

-- Minimal Pharmacy reference seeds; no sample business, user, medicine or transaction records.
INSERT INTO pharmacy_profile(id,pharmacy_name) VALUES(1,'DLM Pharmacy') ON CONFLICT(id) DO NOTHING@@
INSERT INTO pharmacy_categories(name) VALUES
 ('Tablets'),('Capsules'),('Syrups'),('Injections'),('Ointments'),('Drops'),
 ('Medical Devices'),('OTC'),('Surgical Supplies'),('Other'),('OTC Medicine'),
 ('Prescription Medicine'),('Consumable'),('Personal Care'),('Baby Care'),('Cosmetic'),
 ('Health Supplement'),('General Retail')
ON CONFLICT(name) DO NOTHING@@
INSERT INTO medicine_units(unit_code,display_name,unit_kind,ucum_code,base_unit_code) VALUES
 ('mg','Milligram','UCUM','mg','mg'),('g','Gram','UCUM','g','g'),('mcg','Microgram','UCUM','ug','mcg'),
 ('mL','Millilitre','UCUM','mL','mL'),('L','Litre','UCUM','L','L'),('tablet','Tablet','COUNT',NULL,'tablet'),
 ('capsule','Capsule','COUNT',NULL,'capsule'),('piece','Piece','COUNT',NULL,'piece'),('strip','Strip','PHARMACY_PACK',NULL,'tablet'),
 ('bottle','Bottle','PHARMACY_PACK',NULL,'mL'),('box','Box','PHARMACY_PACK',NULL,'piece'),('tube','Tube','PHARMACY_PACK',NULL,'g'),
 ('vial','Vial','PHARMACY_PACK',NULL,'mL'),('ampoule','Ampoule','PHARMACY_PACK',NULL,'mL'),('sachet','Sachet','PHARMACY_PACK',NULL,'piece'),
 ('pack','Pack','PHARMACY_PACK',NULL,'piece'),('pair','Pair','COUNT',NULL,'piece'),
 ('set','Set','COUNT',NULL,'piece'),('unit','Unit','COUNT',NULL,'unit'),('kg','Kilogram','UCUM','kg','g')
ON CONFLICT(unit_code) DO NOTHING@@
INSERT INTO pharmacy_accounts(account_code,account_name,account_type,normal_balance,is_control_account,is_system_account) VALUES
 ('1000','Cash on Hand','ASSET','DEBIT',FALSE,TRUE),('1010','Bank Account','ASSET','DEBIT',FALSE,TRUE),
 ('1020','UPI / Card Clearing','ASSET','DEBIT',FALSE,TRUE),('1100','Trade Receivables','ASSET','DEBIT',TRUE,TRUE),
 ('1200','Inventory','ASSET','DEBIT',TRUE,TRUE),('1300','Input GST - CGST','ASSET','DEBIT',FALSE,TRUE),
 ('1310','Input GST - SGST','ASSET','DEBIT',FALSE,TRUE),('1320','Input GST - IGST','ASSET','DEBIT',FALSE,TRUE),
 ('2000','Trade Payables','LIABILITY','CREDIT',TRUE,TRUE),('2100','Output GST - CGST','LIABILITY','CREDIT',FALSE,TRUE),
 ('2110','Output GST - SGST','LIABILITY','CREDIT',FALSE,TRUE),('2120','Output GST - IGST','LIABILITY','CREDIT',FALSE,TRUE),
 ('3000','Owner Capital','EQUITY','CREDIT',FALSE,TRUE),('4000','Medicine Sales','INCOME','CREDIT',FALSE,TRUE),
 ('4010','Sales Returns','INCOME','DEBIT',FALSE,TRUE),('5000','Cost of Goods Sold','EXPENSE','DEBIT',FALSE,TRUE),
 ('5100','Purchase Returns','EXPENSE','CREDIT',FALSE,TRUE),('6000','Operating Expenses','EXPENSE','DEBIT',FALSE,TRUE),
 ('6100','Inventory Write-off','EXPENSE','DEBIT',FALSE,TRUE)
ON CONFLICT(account_code) DO NOTHING@@

-- Platform first-run setup state: one-way transition, serialized by row lock.
CREATE TABLE IF NOT EXISTS platform_setup_state (
    singleton_id SMALLINT PRIMARY KEY CHECK (singleton_id = 1),
    setup_status VARCHAR(20) NOT NULL CHECK (setup_status IN ('NOT_CONFIGURED','CONFIGURED')),
    configured_at TIMESTAMPTZ,
    configured_by UUID REFERENCES app_users(id),
    CHECK ((setup_status = 'NOT_CONFIGURED' AND configured_at IS NULL AND configured_by IS NULL)
        OR (setup_status = 'CONFIGURED' AND configured_at IS NOT NULL AND configured_by IS NOT NULL))
)@@
INSERT INTO schema_bootstrap(id) VALUES(1) ON CONFLICT(id) DO NOTHING@@
INSERT INTO platform_setup_state(singleton_id,setup_status) VALUES(1,'NOT_CONFIGURED') ON CONFLICT(singleton_id) DO NOTHING@@
-- Explicit platform-wide identity marker; separate from tenant-scoped role assignment.
CREATE TABLE IF NOT EXISTS platform_super_admins (
    user_id UUID PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES app_users(id)
)@@

-- PR416: complete Pharmacy schema evolution copied from the full source schema.
ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS product_category VARCHAR(60) NOT NULL DEFAULT 'Medicine',
  ADD COLUMN IF NOT EXISTS product_type VARCHAR(60) NOT NULL DEFAULT 'Allopathic',
  ADD COLUMN IF NOT EXISTS marketer VARCHAR(200),
  ADD COLUMN IF NOT EXISTS route_of_administration VARCHAR(80),
  ADD COLUMN IF NOT EXISTS concentration VARCHAR(100),
  ADD COLUMN IF NOT EXISTS purchase_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS base_stock_unit VARCHAR(40),
  ADD COLUMN IF NOT EXISTS units_per_purchase_pack NUMERIC(14,3) NOT NULL DEFAULT 1 CHECK (units_per_purchase_pack > 0),
  ADD COLUMN IF NOT EXISTS can_sell_loose BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS product_image_url VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS description VARCHAR(2000),
  ADD COLUMN IF NOT EXISTS gst_type VARCHAR(30) NOT NULL DEFAULT 'TAXABLE',
  ADD COLUMN IF NOT EXISTS drug_schedule VARCHAR(80),
  ADD COLUMN IF NOT EXISTS controlled_medicine BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS drug_license_details VARCHAR(300),
  ADD COLUMN IF NOT EXISTS storage_condition VARCHAR(120),
  ADD COLUMN IF NOT EXISTS cold_chain_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS maximum_stock_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (maximum_stock_level >= 0),
  ADD COLUMN IF NOT EXISTS dosage_form_details VARCHAR(120),
  ADD COLUMN IF NOT EXISTS material VARCHAR(120),
  ADD COLUMN IF NOT EXISTS product_size VARCHAR(80),
  ADD COLUMN IF NOT EXISTS capacity VARCHAR(80),
  ADD COLUMN IF NOT EXISTS volume VARCHAR(80),
  ADD COLUMN IF NOT EXISTS sterile BOOLEAN,
  ADD COLUMN IF NOT EXISTS warranty VARCHAR(100),
  ADD COLUMN IF NOT EXISTS active_ingredient_details VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS route_notes VARCHAR(300)@@

ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS opening_balance NUMERIC(14,2) DEFAULT 0@@

ALTER TABLE pharmacy_purchase_lines
  ADD COLUMN IF NOT EXISTS manufacturing_date DATE,
  ADD COLUMN IF NOT EXISTS pts NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS landed_cost NUMERIC(14,4)@@

ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS hsn_code VARCHAR(20)@@

ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS ocr_payload JSONB@@

ALTER TABLE pharmacy_stock_batches
  ADD COLUMN IF NOT EXISTS recalled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS quarantined BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS recall_reason VARCHAR(500),
  ADD COLUMN IF NOT EXISTS quarantine_reason VARCHAR(500)@@

ALTER TABLE pharmacy_sales
  ADD COLUMN IF NOT EXISTS billing_for VARCHAR(20) NOT NULL DEFAULT 'Self',
  ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(24) NOT NULL DEFAULT 'Cash',
  ADD COLUMN IF NOT EXISTS fulfilment VARCHAR(40) NOT NULL DEFAULT 'Counter pickup',
  ADD COLUMN IF NOT EXISTS salesperson_id BIGINT REFERENCES pharmacy_staff(id),
  ADD COLUMN IF NOT EXISTS dispensed_by_id BIGINT REFERENCES pharmacy_staff(id),
  ADD COLUMN IF NOT EXISTS doctor_id BIGINT REFERENCES pharmacy_doctors(id),
  ADD COLUMN IF NOT EXISTS notes VARCHAR(1000)@@

ALTER TABLE pharmacy_purchase_returns
  ADD COLUMN IF NOT EXISTS taxable_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cgst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS original_invoice_number VARCHAR(100)@@

ALTER TABLE medicine_catalogue
  ADD COLUMN IF NOT EXISTS product_category VARCHAR(80),
  ADD COLUMN IF NOT EXISTS product_type VARCHAR(80) NOT NULL DEFAULT 'Medicine',
  ADD COLUMN IF NOT EXISTS concentration VARCHAR(120),
  ADD COLUMN IF NOT EXISTS route_of_administration VARCHAR(100),
  ADD COLUMN IF NOT EXISTS dosage_form_code VARCHAR(80),
  ADD COLUMN IF NOT EXISTS strength_value NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS strength_unit_code VARCHAR(30),
  ADD COLUMN IF NOT EXISTS country_of_market CHAR(2) NOT NULL DEFAULT 'IN',
  ADD COLUMN IF NOT EXISTS lifecycle_status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS catalogue_source VARCHAR(40) NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN IF NOT EXISTS external_catalogue_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS product_image_url VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS description TEXT@@

ALTER TABLE pharmacy_medicines
  ADD COLUMN IF NOT EXISTS default_selling_price NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS default_discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK(default_discount_pct BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS preferred_supplier_id BIGINT REFERENCES pharmacy_suppliers(id),
  ADD COLUMN IF NOT EXISTS default_location_code VARCHAR(60),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS dpco_price_controlled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS price_control_reference VARCHAR(120),
  ADD COLUMN IF NOT EXISTS price_control_effective_date DATE@@

ALTER TABLE pharmacy_stock_batches
  ADD COLUMN IF NOT EXISTS manufacturing_date DATE,
  ADD COLUMN IF NOT EXISTS ptr NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS pts NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS landed_cost NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS received_quantity NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS free_quantity_received NUMERIC(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS supplier_id BIGINT REFERENCES pharmacy_suppliers(id),
  ADD COLUMN IF NOT EXISTS purchase_invoice_id BIGINT REFERENCES pharmacy_purchase_invoices(id),
  ADD COLUMN IF NOT EXISTS purchase_line_id BIGINT REFERENCES pharmacy_purchase_lines(id),
  ADD COLUMN IF NOT EXISTS location_code VARCHAR(60),
  ADD COLUMN IF NOT EXISTS batch_status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS status_changed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS status_reason VARCHAR(500),
  ADD COLUMN IF NOT EXISTS gs1_raw_scan TEXT,
  ADD COLUMN IF NOT EXISTS serial_number VARCHAR(100)@@

CREATE INDEX IF NOT EXISTS idx_stock_batches_supplier_invoice ON pharmacy_stock_batches(supplier_id,purchase_invoice_id)@@

CREATE INDEX IF NOT EXISTS idx_stock_batches_status_expiry ON pharmacy_stock_batches(batch_status,expiry_date)@@

ALTER TABLE pharmacy_purchase_lines
  ADD COLUMN IF NOT EXISTS batch_id BIGINT REFERENCES pharmacy_stock_batches(id),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS purchase_unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS base_unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS conversion_factor_snapshot NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS unit_cost_base_snapshot NUMERIC(14,4)@@

CREATE INDEX IF NOT EXISTS idx_purchase_lines_batch_id ON pharmacy_purchase_lines(batch_id)@@

ALTER TABLE pharmacy_stock_ledger
  ADD COLUMN IF NOT EXISTS source_line_id BIGINT,
  ADD COLUMN IF NOT EXISTS unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS entered_quantity NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS conversion_factor_snapshot NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS base_quantity NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS unit_cost_snapshot NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS mrp_snapshot NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS reason_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS performed_by UUID REFERENCES app_users(id),
  ADD COLUMN IF NOT EXISTS reversal_of_ledger_id BIGINT REFERENCES pharmacy_stock_ledger(id),
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(120),
  ADD COLUMN IF NOT EXISTS correlation_id UUID@@

CREATE INDEX IF NOT EXISTS idx_stock_ledger_source_line ON pharmacy_stock_ledger(reference_type,reference_id,source_line_id)@@
CREATE INDEX IF NOT EXISTS idx_stock_ledger_actor_date ON pharmacy_stock_ledger(performed_by,transaction_at)@@

CREATE UNIQUE INDEX IF NOT EXISTS uq_stock_ledger_idempotency ON pharmacy_stock_ledger(idempotency_key) WHERE idempotency_key IS NOT NULL@@

ALTER TABLE pharmacy_sale_lines
  ADD COLUMN IF NOT EXISTS batch_number_snapshot VARCHAR(100),
  ADD COLUMN IF NOT EXISTS expiry_date_snapshot DATE,
  ADD COLUMN IF NOT EXISTS mrp_snapshot NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS unit_cost_snapshot NUMERIC(14,4),
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS unit_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS conversion_factor_snapshot NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS hsn_code_snapshot VARCHAR(20),
  ADD COLUMN IF NOT EXISTS barcode_scanned VARCHAR(100)@@

ALTER TABLE pharmacy_suppliers
  ADD COLUMN IF NOT EXISTS drug_license_expiry_date DATE,
  ADD COLUMN IF NOT EXISTS country_code CHAR(2) NOT NULL DEFAULT 'IN',
  ADD COLUMN IF NOT EXISTS currency_code CHAR(3) NOT NULL DEFAULT 'INR'@@

ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS address_line1 TEXT@@

-- PR416: database-enforced branch ownership for all operational records.
-- The application sets dlm.active_branch_id transaction-locally from the authenticated session.
DO $$
DECLARE
  t TEXT;
  branch_tables TEXT[] := ARRAY[
    'pharmacy_customers','pharmacy_doctors','pharmacy_staff','pharmacy_suppliers',
    'pharmacy_opening_stock_entries','pharmacy_stock_count_sessions',
    'pharmacy_purchase_invoices','pharmacy_sales','pharmacy_supplier_ledger',
    'pharmacy_supplier_payments','pharmacy_purchase_returns','pharmacy_sale_payments',
    'pharmacy_sales_returns','pharmacy_stock_batches','pharmacy_supplier_payment_allocations',
    'pharmacy_accounting_audit','pharmacy_journal_entries','pharmacy_journal_lines',
    'pharmacy_opening_stock_lines','pharmacy_purchase_lines','pharmacy_purchase_return_lines',
    'pharmacy_sale_lines','pharmacy_stock_blocks','pharmacy_stock_count_lines',
    'pharmacy_stock_ledger','pharmacy_sales_return_lines','pharmacy_audit_log','audit_events'
  ];
BEGIN
  FOREACH t IN ARRAY branch_tables LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS branch_id BIGINT REFERENCES branches(id)', t);
    EXECUTE format(
      'ALTER TABLE %I ALTER COLUMN branch_id SET DEFAULT NULLIF(current_setting(''dlm.active_branch_id'', TRUE), '''')::BIGINT', t);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN branch_id SET NOT NULL', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_active_branch_only ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_select ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_insert ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_update ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_delete ON %I', t);
    EXECUTE format('CREATE POLICY pr416_branch_select ON %I FOR SELECT USING (branch_id = NULLIF(current_setting(''dlm.active_branch_id'', TRUE), '''')::BIGINT AND current_setting(''dlm.active_branch_can_view'', TRUE) = ''true'')', t);
    EXECUTE format('CREATE POLICY pr416_branch_insert ON %I FOR INSERT WITH CHECK (branch_id = NULLIF(current_setting(''dlm.active_branch_id'', TRUE), '''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'', TRUE) = ''true'')', t);
    EXECUTE format('CREATE POLICY pr416_branch_update ON %I FOR UPDATE USING (branch_id = NULLIF(current_setting(''dlm.active_branch_id'', TRUE), '''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'', TRUE) = ''true'') WITH CHECK (branch_id = NULLIF(current_setting(''dlm.active_branch_id'', TRUE), '''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'', TRUE) = ''true'')', t);
    EXECUTE format('CREATE POLICY pr416_branch_delete ON %I FOR DELETE USING (branch_id = NULLIF(current_setting(''dlm.active_branch_id'', TRUE), '''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'', TRUE) = ''true'')', t);
  END LOOP;
END $$@@

CREATE INDEX IF NOT EXISTS idx_pharmacy_customers_branch ON pharmacy_customers(branch_id,id)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_suppliers_branch ON pharmacy_suppliers(branch_id,id)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_purchase_invoices_branch ON pharmacy_purchase_invoices(branch_id,created_at DESC,id DESC)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_sales_branch ON pharmacy_sales(branch_id,invoice_date DESC,id DESC)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_stock_batches_branch ON pharmacy_stock_batches(branch_id,medicine_id,expiry_date,id)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_stock_ledger_branch ON pharmacy_stock_ledger(branch_id,transaction_at DESC,id DESC)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_supplier_ledger_branch ON pharmacy_supplier_ledger(branch_id,supplier_id,transaction_at,id)@@
CREATE INDEX IF NOT EXISTS idx_pharmacy_audit_log_branch ON pharmacy_audit_log(branch_id,occurred_at DESC,id DESC)@@

-- Branch-local identifiers: identical human-facing codes may exist in different branches.
ALTER TABLE pharmacy_customers DROP CONSTRAINT IF EXISTS pharmacy_customers_customer_code_key@@
ALTER TABLE pharmacy_doctors DROP CONSTRAINT IF EXISTS pharmacy_doctors_registration_number_key@@
ALTER TABLE pharmacy_suppliers DROP CONSTRAINT IF EXISTS pharmacy_suppliers_supplier_code_key@@
ALTER TABLE pharmacy_opening_stock_entries DROP CONSTRAINT IF EXISTS pharmacy_opening_stock_entries_entry_number_key@@
ALTER TABLE pharmacy_stock_count_sessions DROP CONSTRAINT IF EXISTS pharmacy_stock_count_sessions_count_number_key@@
ALTER TABLE pharmacy_sales DROP CONSTRAINT IF EXISTS pharmacy_sales_invoice_number_key@@
ALTER TABLE pharmacy_supplier_payments DROP CONSTRAINT IF EXISTS pharmacy_supplier_payments_voucher_number_key@@
ALTER TABLE pharmacy_purchase_returns DROP CONSTRAINT IF EXISTS pharmacy_purchase_returns_return_number_key@@
ALTER TABLE pharmacy_sales_returns DROP CONSTRAINT IF EXISTS pharmacy_sales_returns_return_number_key@@
ALTER TABLE pharmacy_stock_batches DROP CONSTRAINT IF EXISTS pharmacy_stock_batches_medicine_id_batch_number_expiry_date_key@@
ALTER TABLE pharmacy_stock_blocks DROP CONSTRAINT IF EXISTS pharmacy_stock_blocks_block_number_key@@
DROP INDEX IF EXISTS uq_pharmacy_staff_employee_id@@
DROP INDEX IF EXISTS uq_pharmacy_doctors_doctor_id@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_customers_branch_code ON pharmacy_customers(branch_id,LOWER(customer_code))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_doctors_branch_registration ON pharmacy_doctors(branch_id,LOWER(registration_number))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_suppliers_branch_code ON pharmacy_suppliers(branch_id,LOWER(supplier_code))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_staff_branch_employee_id ON pharmacy_staff(branch_id,LOWER(employee_id)) WHERE employee_id IS NOT NULL AND employee_id<>''@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_doctors_branch_id ON pharmacy_doctors(branch_id,doctor_id)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_opening_stock_branch_number ON pharmacy_opening_stock_entries(branch_id,entry_number)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_stock_count_branch_number ON pharmacy_stock_count_sessions(branch_id,count_number)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_sales_branch_invoice ON pharmacy_sales(branch_id,invoice_number)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_supplier_payments_branch_voucher ON pharmacy_supplier_payments(branch_id,voucher_number)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_purchase_returns_branch_number ON pharmacy_purchase_returns(branch_id,return_number)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_sales_returns_branch_number ON pharmacy_sales_returns(branch_id,return_number)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_stock_batches_branch_lot ON pharmacy_stock_batches(branch_id,medicine_id,batch_number,expiry_date)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_stock_blocks_branch_number ON pharmacy_stock_blocks(branch_id,block_number)@@

-- Composite keys and foreign keys prevent records from linking across branches.
ALTER TABLE pharmacy_journal_entries DROP CONSTRAINT IF EXISTS pharmacy_journal_entries_journal_number_key@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_journal_entries_branch_number ON pharmacy_journal_entries(branch_id,journal_number)@@
DO $$
DECLARE
  t TEXT;
  parents TEXT[] := ARRAY[
    'pharmacy_customers','pharmacy_doctors','pharmacy_staff','pharmacy_suppliers',
    'pharmacy_opening_stock_entries','pharmacy_stock_count_sessions','pharmacy_purchase_invoices',
    'pharmacy_sales','pharmacy_supplier_ledger','pharmacy_supplier_payments','pharmacy_purchase_returns',
    'pharmacy_sale_payments','pharmacy_sales_returns','pharmacy_stock_batches','pharmacy_supplier_payment_allocations',
    'pharmacy_journal_entries','pharmacy_journal_lines','pharmacy_opening_stock_lines','pharmacy_purchase_lines',
    'pharmacy_purchase_return_lines','pharmacy_sale_lines','pharmacy_stock_blocks','pharmacy_stock_count_lines',
    'pharmacy_stock_ledger','pharmacy_sales_return_lines'
  ];
BEGIN
  FOREACH t IN ARRAY parents LOOP
    EXECUTE format('CREATE UNIQUE INDEX IF NOT EXISTS %I ON %I(branch_id,id)', 'uq_'||t||'_branch_id', t);
  END LOOP;
END $$@@
DO $$
DECLARE
  fk RECORD;
BEGIN
  FOR fk IN SELECT * FROM (VALUES
    ('pharmacy_purchase_invoices','supplier_id','pharmacy_suppliers','fk_pr416_purchase_supplier_branch'),
    ('pharmacy_supplier_ledger','supplier_id','pharmacy_suppliers','fk_pr416_supplier_ledger_supplier_branch'),
    ('pharmacy_supplier_payments','supplier_id','pharmacy_suppliers','fk_pr416_supplier_payment_supplier_branch'),
    ('pharmacy_purchase_returns','purchase_id','pharmacy_purchase_invoices','fk_pr416_purchase_return_invoice_branch'),
    ('pharmacy_purchase_returns','supplier_id','pharmacy_suppliers','fk_pr416_purchase_return_supplier_branch'),
    ('pharmacy_stock_batches','supplier_id','pharmacy_suppliers','fk_pr416_batch_supplier_branch'),
    ('pharmacy_stock_batches','purchase_invoice_id','pharmacy_purchase_invoices','fk_pr416_batch_invoice_branch'),
    ('pharmacy_stock_batches','purchase_line_id','pharmacy_purchase_lines','fk_pr416_batch_purchase_line_branch'),
    ('pharmacy_purchase_lines','purchase_id','pharmacy_purchase_invoices','fk_pr416_purchase_line_invoice_branch'),
    ('pharmacy_purchase_lines','batch_id','pharmacy_stock_batches','fk_pr416_purchase_line_batch_branch'),
    ('pharmacy_supplier_payment_allocations','payment_id','pharmacy_supplier_payments','fk_pr416_payment_allocation_payment_branch'),
    ('pharmacy_supplier_payment_allocations','purchase_id','pharmacy_purchase_invoices','fk_pr416_payment_allocation_invoice_branch'),
    ('pharmacy_stock_blocks','batch_id','pharmacy_stock_batches','fk_pr416_stock_block_batch_branch'),
    ('pharmacy_stock_ledger','batch_id','pharmacy_stock_batches','fk_pr416_stock_ledger_batch_branch'),
    ('pharmacy_stock_count_lines','session_id','pharmacy_stock_count_sessions','fk_pr416_stock_count_line_session_branch'),
    ('pharmacy_stock_count_lines','batch_id','pharmacy_stock_batches','fk_pr416_stock_count_line_batch_branch'),
    ('pharmacy_opening_stock_lines','entry_id','pharmacy_opening_stock_entries','fk_pr416_opening_line_entry_branch'),
    ('pharmacy_opening_stock_lines','batch_id','pharmacy_stock_batches','fk_pr416_opening_line_batch_branch'),
    ('pharmacy_sales','customer_id','pharmacy_customers','fk_pr416_sale_customer_branch'),
    ('pharmacy_sale_lines','sale_id','pharmacy_sales','fk_pr416_sale_line_sale_branch'),
    ('pharmacy_sale_lines','batch_id','pharmacy_stock_batches','fk_pr416_sale_line_batch_branch'),
    ('pharmacy_sale_payments','sale_id','pharmacy_sales','fk_pr416_sale_payment_sale_branch'),
    ('pharmacy_sales_returns','sale_id','pharmacy_sales','fk_pr416_sales_return_sale_branch'),
    ('pharmacy_sales_return_lines','return_id','pharmacy_sales_returns','fk_pr416_sales_return_line_return_branch'),
    ('pharmacy_sales_return_lines','sale_line_id','pharmacy_sale_lines','fk_pr416_sales_return_line_sale_line_branch'),
    ('pharmacy_sales_return_lines','batch_id','pharmacy_stock_batches','fk_pr416_sales_return_line_batch_branch'),
    ('pharmacy_purchase_return_lines','return_id','pharmacy_purchase_returns','fk_pr416_purchase_return_line_return_branch'),
    ('pharmacy_purchase_return_lines','purchase_line_id','pharmacy_purchase_lines','fk_pr416_purchase_return_line_purchase_line_branch'),
    ('pharmacy_purchase_return_lines','batch_id','pharmacy_stock_batches','fk_pr416_purchase_return_line_batch_branch'),
    ('pharmacy_journal_lines','journal_id','pharmacy_journal_entries','fk_pr416_journal_line_entry_branch'),
    ('pharmacy_journal_entries','reversal_of','pharmacy_journal_entries','fk_pr416_journal_reversal_branch'),
    ('pharmacy_accounting_audit','journal_id','pharmacy_journal_entries','fk_pr416_accounting_audit_entry_branch')
  ) AS v(child_table,child_column,parent_table,constraint_name)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname=fk.constraint_name) THEN
      EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (branch_id,%I) REFERENCES %I(branch_id,id)',
        fk.child_table,fk.constraint_name,fk.child_column,fk.parent_table);
    END IF;
  END LOOP;
END $$@@

-- Employee-owned login account relationship. Existing records remain intact.
ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS login_user_id UUID REFERENCES app_users(id) ON DELETE SET NULL@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pharmacy_staff_login_user ON pharmacy_staff(login_user_id) WHERE login_user_id IS NOT NULL@@
INSERT INTO roles(business_id,code,name,description,system_role,active)
SELECT b.id,'OWNER','Owner','Business-wide ownership and administration',TRUE,TRUE FROM businesses b
ON CONFLICT(business_id,code) DO UPDATE SET name='Owner',description='Business-wide ownership and administration',active=TRUE@@


ALTER TABLE app_users ADD COLUMN IF NOT EXISTS login_identifiers TEXT[] NOT NULL DEFAULT ARRAY['EMPLOYEE_ID','MOBILE']::TEXT[]@@
UPDATE app_users SET login_identifiers=ARRAY['EMPLOYEE_ID','MOBILE']::TEXT[] WHERE id IN (SELECT login_user_id FROM pharmacy_staff WHERE login_user_id IS NOT NULL)@@


-- PR471: business-wide master ownership and branch-owned operational records.
-- The authenticated request filter sets dlm.active_business_id from app_users/business
-- and dlm.active_branch_id from an authorised user_branch_access grant. No client value
-- is trusted as an ownership key.

-- Shared master records are owned by the pharmacy business, not by their creation branch.
ALTER TABLE pharmacy_customers ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)@@
ALTER TABLE pharmacy_doctors ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)@@
ALTER TABLE pharmacy_suppliers ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)@@
ALTER TABLE pharmacy_staff ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)@@
ALTER TABLE pharmacy_medicines ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)@@
ALTER TABLE pharmacy_manufacturers ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)@@

-- Operational records retain their branch and also carry the owning business so
-- composite foreign keys can reject cross-business master references.
DO $pr471_business_columns$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'pharmacy_opening_stock_entries','pharmacy_stock_count_sessions',
    'pharmacy_purchase_invoices','pharmacy_sales','pharmacy_supplier_ledger',
    'pharmacy_supplier_payments','pharmacy_purchase_returns','pharmacy_sale_payments',
    'pharmacy_sales_returns','pharmacy_stock_batches','pharmacy_supplier_payment_allocations',
    'pharmacy_accounting_audit','pharmacy_journal_entries','pharmacy_journal_lines',
    'pharmacy_opening_stock_lines','pharmacy_purchase_lines','pharmacy_purchase_return_lines',
    'pharmacy_sale_lines','pharmacy_stock_blocks','pharmacy_stock_count_lines',
    'pharmacy_stock_ledger','pharmacy_sales_return_lines','pharmacy_audit_log','audit_events'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id)',t);
    EXECUTE format('UPDATE %I x SET business_id=b.business_id FROM branches b WHERE x.branch_id=b.id AND x.business_id IS NULL',t);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT',t);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN business_id SET NOT NULL',t);
  END LOOP;
END
$pr471_business_columns$@@

-- Backfill shared masters from their original branch before changing their access policy.
UPDATE pharmacy_customers x SET business_id=b.business_id FROM branches b WHERE x.branch_id=b.id AND x.business_id IS NULL@@
UPDATE pharmacy_doctors x SET business_id=b.business_id FROM branches b WHERE x.branch_id=b.id AND x.business_id IS NULL@@
UPDATE pharmacy_suppliers x SET business_id=b.business_id FROM branches b WHERE x.branch_id=b.id AND x.business_id IS NULL@@
UPDATE pharmacy_staff x SET business_id=b.business_id FROM branches b WHERE x.branch_id=b.id AND x.business_id IS NULL@@

-- Shared product/manufacturer masters have no branch ownership in the new model.
ALTER TABLE pharmacy_customers ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT@@
ALTER TABLE pharmacy_doctors ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT@@
ALTER TABLE pharmacy_suppliers ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT@@
ALTER TABLE pharmacy_staff ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT@@
ALTER TABLE pharmacy_medicines ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT@@
ALTER TABLE pharmacy_manufacturers ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT@@
ALTER TABLE pharmacy_customers ALTER COLUMN business_id SET NOT NULL@@
ALTER TABLE pharmacy_doctors ALTER COLUMN business_id SET NOT NULL@@
ALTER TABLE pharmacy_suppliers ALTER COLUMN business_id SET NOT NULL@@
ALTER TABLE pharmacy_staff ALTER COLUMN business_id SET NOT NULL@@
ALTER TABLE pharmacy_medicines ALTER COLUMN business_id SET NOT NULL@@
ALTER TABLE pharmacy_manufacturers ALTER COLUMN business_id SET NOT NULL@@

-- Business-scoped identity and product keys. Identical identifiers may exist in
-- separate businesses but are unique throughout one business and all its branches.
ALTER TABLE pharmacy_customers DROP CONSTRAINT IF EXISTS pharmacy_customers_customer_code_key@@
ALTER TABLE pharmacy_doctors DROP CONSTRAINT IF EXISTS pharmacy_doctors_registration_number_key@@
ALTER TABLE pharmacy_suppliers DROP CONSTRAINT IF EXISTS pharmacy_suppliers_supplier_code_key@@
ALTER TABLE pharmacy_medicines DROP CONSTRAINT IF EXISTS pharmacy_medicines_sku_key@@
ALTER TABLE pharmacy_medicines DROP CONSTRAINT IF EXISTS pharmacy_medicines_barcode_key@@
ALTER TABLE pharmacy_manufacturers DROP CONSTRAINT IF EXISTS pharmacy_manufacturers_normalized_name_key@@
DROP INDEX IF EXISTS uq_pharmacy_customers_branch_code@@
DROP INDEX IF EXISTS uq_pharmacy_doctors_branch_registration@@
DROP INDEX IF EXISTS uq_pharmacy_suppliers_branch_code@@
DROP INDEX IF EXISTS uq_pharmacy_doctors_branch_id@@
DROP INDEX IF EXISTS uq_pharmacy_staff_branch_employee_id@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_customer_business_code ON pharmacy_customers(business_id,LOWER(customer_code))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_doctor_business_registration ON pharmacy_doctors(business_id,LOWER(registration_number))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_supplier_business_code ON pharmacy_suppliers(business_id,LOWER(supplier_code))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_staff_business_employee_id ON pharmacy_staff(business_id,LOWER(employee_id)) WHERE employee_id IS NOT NULL AND employee_id<>''@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_medicine_business_sku ON pharmacy_medicines(business_id,LOWER(sku))@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_medicine_business_barcode ON pharmacy_medicines(business_id,LOWER(barcode)) WHERE barcode IS NOT NULL AND barcode<>''@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_manufacturer_business_name ON pharmacy_manufacturers(business_id,normalized_name)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_customer_business_id ON pharmacy_customers(business_id,id)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_doctor_business_id ON pharmacy_doctors(business_id,id)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_supplier_business_id ON pharmacy_suppliers(business_id,id)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_medicine_business_id ON pharmacy_medicines(business_id,id)@@
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_manufacturer_business_id ON pharmacy_manufacturers(business_id,id)@@

-- Shared masters are visible to every authorised branch in their business.
DO $pr471_shared_master_rls$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'pharmacy_customers','pharmacy_doctors','pharmacy_suppliers',
    'pharmacy_staff','pharmacy_medicines','pharmacy_manufacturers'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_select ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_insert ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_update ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_delete ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_active_branch_only ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_business_select ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_business_insert ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_business_update ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_business_delete ON %I',t);
    EXECUTE format('CREATE POLICY pr471_business_select ON %I FOR SELECT USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT)',t);
    EXECUTE format('CREATE POLICY pr471_business_insert ON %I FOR INSERT WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_business_update ON %I FOR UPDATE USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'') WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_business_delete ON %I FOR DELETE USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
  END LOOP;
END
$pr471_shared_master_rls$@@

-- Operational tables require both the authenticated business and its selected,
-- authorised branch. The branch remains the transaction's immutable owner.
DO $pr471_operational_rls$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'pharmacy_opening_stock_entries','pharmacy_stock_count_sessions',
    'pharmacy_purchase_invoices','pharmacy_sales','pharmacy_supplier_ledger',
    'pharmacy_supplier_payments','pharmacy_purchase_returns','pharmacy_sale_payments',
    'pharmacy_sales_returns','pharmacy_stock_batches','pharmacy_supplier_payment_allocations',
    'pharmacy_accounting_audit','pharmacy_journal_entries','pharmacy_journal_lines',
    'pharmacy_opening_stock_lines','pharmacy_purchase_lines','pharmacy_purchase_return_lines',
    'pharmacy_sale_lines','pharmacy_stock_blocks','pharmacy_stock_count_lines',
    'pharmacy_stock_ledger','pharmacy_sales_return_lines','pharmacy_audit_log','audit_events'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_select ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_insert ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_update ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_delete ON %I',t);
    EXECUTE format('CREATE POLICY pr471_branch_select ON %I FOR SELECT USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_view'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_branch_insert ON %I FOR INSERT WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_branch_update ON %I FOR UPDATE USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'') WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_branch_delete ON %I FOR DELETE USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND branch_id=NULLIF(current_setting(''dlm.active_branch_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
  END LOOP;
END
$pr471_operational_rls$@@

-- Replace branch-composite links to shared supplier/customer masters with
-- business-composite constraints. This allows same-business branches to transact
-- against one shared identity while preventing cross-business references.
ALTER TABLE pharmacy_purchase_invoices DROP CONSTRAINT IF EXISTS fk_pr416_purchase_supplier_branch@@
ALTER TABLE pharmacy_supplier_ledger DROP CONSTRAINT IF EXISTS fk_pr416_supplier_ledger_supplier_branch@@
ALTER TABLE pharmacy_supplier_payments DROP CONSTRAINT IF EXISTS fk_pr416_supplier_payment_supplier_branch@@
ALTER TABLE pharmacy_purchase_returns DROP CONSTRAINT IF EXISTS fk_pr416_purchase_return_supplier_branch@@
ALTER TABLE pharmacy_stock_batches DROP CONSTRAINT IF EXISTS fk_pr416_batch_supplier_branch@@
ALTER TABLE pharmacy_sales DROP CONSTRAINT IF EXISTS fk_pr416_sale_customer_branch@@
ALTER TABLE pharmacy_purchase_invoices ADD CONSTRAINT fk_pr471_purchase_supplier_business FOREIGN KEY (business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id)@@
ALTER TABLE pharmacy_supplier_ledger ADD CONSTRAINT fk_pr471_supplier_ledger_business FOREIGN KEY (business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id)@@
ALTER TABLE pharmacy_supplier_payments ADD CONSTRAINT fk_pr471_supplier_payment_business FOREIGN KEY (business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id)@@
ALTER TABLE pharmacy_purchase_returns ADD CONSTRAINT fk_pr471_purchase_return_supplier_business FOREIGN KEY (business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id)@@
ALTER TABLE pharmacy_stock_batches ADD CONSTRAINT fk_pr471_batch_supplier_business FOREIGN KEY (business_id,supplier_id) REFERENCES pharmacy_suppliers(business_id,id)@@
ALTER TABLE pharmacy_sales ADD CONSTRAINT fk_pr471_sale_customer_business FOREIGN KEY (business_id,customer_id) REFERENCES pharmacy_customers(business_id,id)@@

-- A sale or purchase line may reference a business-wide product, while the
-- stock/batch records it creates remain branch-owned.
ALTER TABLE pharmacy_purchase_lines ADD CONSTRAINT fk_pr471_purchase_line_medicine_business FOREIGN KEY (business_id,medicine_id) REFERENCES pharmacy_medicines(business_id,id)@@
ALTER TABLE pharmacy_stock_batches ADD CONSTRAINT fk_pr471_stock_batch_medicine_business FOREIGN KEY (business_id,medicine_id) REFERENCES pharmacy_medicines(business_id,id)@@
ALTER TABLE pharmacy_sale_lines ADD CONSTRAINT fk_pr471_sale_line_medicine_business FOREIGN KEY (business_id,medicine_id) REFERENCES pharmacy_medicines(business_id,id)@@
ALTER TABLE pharmacy_medicines ADD CONSTRAINT fk_pr471_medicine_preferred_supplier_business FOREIGN KEY (business_id,preferred_supplier_id) REFERENCES pharmacy_suppliers(business_id,id)@@
ALTER TABLE medicine_catalogue DROP CONSTRAINT IF EXISTS medicine_catalogue_manufacturer_id_fkey@@
ALTER TABLE pharmacy_medicines ADD CONSTRAINT fk_pr471_medicine_manufacturer_business FOREIGN KEY (business_id,manufacturer_id) REFERENCES pharmacy_manufacturers(business_id,id)@@


-- PR471 follow-up: complete business-owned supporting masters, customer credit and online orders.
ALTER TABLE pharmacy_categories ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id);
ALTER TABLE pharmacy_customer_categories ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id);
ALTER TABLE pharmacy_accounts ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id);
ALTER TABLE pharmacy_profile ADD COLUMN IF NOT EXISTS business_id BIGINT REFERENCES businesses(id);

ALTER TABLE pharmacy_categories ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;
ALTER TABLE pharmacy_customer_categories ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;
ALTER TABLE pharmacy_accounts ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;
ALTER TABLE pharmacy_profile ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_category_business_name ON pharmacy_categories(business_id,LOWER(name)) WHERE business_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_customer_category_business_code ON pharmacy_customer_categories(business_id,category_code) WHERE business_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_accounts_business_code ON pharmacy_accounts(business_id,account_code) WHERE business_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_profile_business ON pharmacy_profile(business_id) WHERE business_id IS NOT NULL;

DO $pr471_supporting_master_rls$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['pharmacy_categories','pharmacy_customer_categories','pharmacy_accounts','pharmacy_profile'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_select ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_insert ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_update ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_branch_delete ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr416_active_branch_only ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_support_select ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_support_insert ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_support_update ON %I',t);
    EXECUTE format('DROP POLICY IF EXISTS pr471_support_delete ON %I',t);
    EXECUTE format('CREATE POLICY pr471_support_select ON %I FOR SELECT USING (business_id IS NULL OR business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT)',t);
    EXECUTE format('CREATE POLICY pr471_support_insert ON %I FOR INSERT WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_support_update ON %I FOR UPDATE USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'') WITH CHECK (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
    EXECUTE format('CREATE POLICY pr471_support_delete ON %I FOR DELETE USING (business_id=NULLIF(current_setting(''dlm.active_business_id'',TRUE),'''')::BIGINT AND current_setting(''dlm.active_branch_can_operate'',TRUE)=''true'')',t);
  END LOOP;
END
$pr471_supporting_master_rls$;

CREATE TABLE IF NOT EXISTS pharmacy_customer_credit_accounts (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  customer_id BIGINT NOT NULL,
  balance NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(balance>=0),
  credit_limit NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(credit_limit>=0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id,customer_id),
  UNIQUE(business_id,id),
  FOREIGN KEY(business_id,customer_id) REFERENCES pharmacy_customers(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_customer_credit_ledger (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  branch_id BIGINT NOT NULL REFERENCES branches(id),
  account_id BIGINT NOT NULL,
  transaction_type VARCHAR(24) NOT NULL CHECK(transaction_type IN ('OPENING','SALE','PAYMENT','RETURN','ADJUSTMENT')),
  reference_type VARCHAR(32) NOT NULL,
  reference_id BIGINT,
  debit NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(debit>=0),
  credit NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(credit>=0),
  balance_after NUMERIC(14,2) NOT NULL CHECK(balance_after>=0),
  notes VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(NOT(debit>0 AND credit>0)),
  FOREIGN KEY(business_id,account_id) REFERENCES pharmacy_customer_credit_accounts(business_id,id)
);
ALTER TABLE pharmacy_customer_credit_accounts ADD CONSTRAINT uq_pr471_credit_account_business_id UNIQUE(business_id,id);
ALTER TABLE pharmacy_online_orders ADD CONSTRAINT uq_pr471_online_order_business_branch_id UNIQUE(business_id,branch_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr471_branch_business_id ON branches(business_id,id);
ALTER TABLE pharmacy_customer_credit_ledger ADD CONSTRAINT fk_pr471_credit_ledger_branch_business FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id);
ALTER TABLE pharmacy_customer_credit_ledger ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;
ALTER TABLE pharmacy_online_orders ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;
ALTER TABLE pharmacy_online_order_lines ALTER COLUMN business_id SET DEFAULT NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT;
ALTER TABLE pharmacy_online_order_lines ALTER COLUMN branch_id SET DEFAULT NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT;
CREATE INDEX IF NOT EXISTS ix_pr471_customer_credit_ledger_account ON pharmacy_customer_credit_ledger(business_id,account_id,created_at,id);

CREATE TABLE IF NOT EXISTS pharmacy_online_orders (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  branch_id BIGINT NOT NULL REFERENCES branches(id),
  order_number VARCHAR(48) NOT NULL,
  customer_id BIGINT,
  order_source VARCHAR(24) NOT NULL DEFAULT 'EMPLOYEE' CHECK(order_source IN ('EMPLOYEE','MOBILE_APP','WEB')),
  external_order_reference VARCHAR(120),
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PLACED','CONFIRMED','READY','DISPATCHED','COMPLETED','CANCELLED')),
  customer_name VARCHAR(200),
  customer_phone VARCHAR(30),
  delivery_address TEXT,
  notes VARCHAR(1000),
  created_by UUID REFERENCES app_users(id),
  assigned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id,order_number),
  FOREIGN KEY(business_id,customer_id) REFERENCES pharmacy_customers(business_id,id)
);
CREATE TABLE IF NOT EXISTS pharmacy_online_order_lines (
  id BIGSERIAL PRIMARY KEY,
  business_id BIGINT NOT NULL REFERENCES businesses(id),
  branch_id BIGINT NOT NULL REFERENCES branches(id),
  order_id BIGINT NOT NULL,
  medicine_id BIGINT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK(quantity>0),
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(unit_price>=0),
  notes VARCHAR(300),
  FOREIGN KEY(business_id,branch_id,order_id) REFERENCES pharmacy_online_orders(business_id,branch_id,id) ON DELETE CASCADE,
  FOREIGN KEY(business_id,medicine_id) REFERENCES pharmacy_medicines(business_id,id)
);
ALTER TABLE pharmacy_online_orders ADD CONSTRAINT fk_pr471_online_order_branch_business FOREIGN KEY(business_id,branch_id) REFERENCES branches(business_id,id);
CREATE INDEX IF NOT EXISTS ix_pr471_online_orders_branch_status ON pharmacy_online_orders(business_id,branch_id,status,created_at DESC);

ALTER TABLE pharmacy_customer_credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_credit_ledger FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_credit_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_customer_credit_accounts FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_online_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_online_orders FORCE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_online_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_online_order_lines FORCE ROW LEVEL SECURITY;

CREATE POLICY pr471_credit_account_select ON pharmacy_customer_credit_accounts FOR SELECT USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT);
CREATE POLICY pr471_credit_account_insert ON pharmacy_customer_credit_accounts FOR INSERT WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
CREATE POLICY pr471_credit_account_update ON pharmacy_customer_credit_accounts FOR UPDATE USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true') WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
CREATE POLICY pr471_credit_ledger_select ON pharmacy_customer_credit_ledger FOR SELECT USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_view',TRUE)='true');
CREATE POLICY pr471_credit_ledger_insert ON pharmacy_customer_credit_ledger FOR INSERT WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
CREATE POLICY pr471_online_orders_select ON pharmacy_online_orders FOR SELECT USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_view',TRUE)='true');
CREATE POLICY pr471_online_orders_insert ON pharmacy_online_orders FOR INSERT WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
CREATE POLICY pr471_online_orders_update ON pharmacy_online_orders FOR UPDATE USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true') WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
CREATE POLICY pr471_online_order_lines_select ON pharmacy_online_order_lines FOR SELECT USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_view',TRUE)='true');
CREATE POLICY pr471_online_order_lines_insert ON pharmacy_online_order_lines FOR INSERT WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
CREATE POLICY pr471_online_order_lines_update ON pharmacy_online_order_lines FOR UPDATE USING (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true') WITH CHECK (business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT AND branch_id=NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT AND current_setting('dlm.active_branch_can_operate',TRUE)='true');
