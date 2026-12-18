-- PR469: restore the complete page registry required by role-level authorization.
-- Additive and idempotent: preserves role grants and does not grant access to any role.
BEGIN;
INSERT INTO security_pages(page_code,page_name,description,module,default_supported_scope) VALUES
 ('DASHBOARD','Dashboard','Branch-scoped operational summary','Pharmacy','ACTIVE_BRANCH'),
 ('MEDICINE_MASTER','Medicine Master','Medicine catalogue and product registration','Pharmacy','ACTIVE_BRANCH'),
 ('SUPPLIERS','Suppliers','Supplier registration and maintenance','Pharmacy','ACTIVE_BRANCH'),
 ('CUSTOMERS','Customers','Customer registration and maintenance','Pharmacy','ACTIVE_BRANCH'),
 ('BILLING','Billing','Sales billing, returns and receipts','Pharmacy','ACTIVE_BRANCH'),
 ('ACCOUNTING','Accounting','Chart of accounts, journals, ledgers and financial statements','Pharmacy','ACTIVE_BRANCH'),
 ('INVENTORY','Inventory','Stock, batches and stock movements','Pharmacy','ACTIVE_BRANCH'),
 ('OPENING_STOCK','Opening Stock','Opening stock registration','Pharmacy','ACTIVE_BRANCH'),
 ('BLOCKED_STOCK','Blocked Stock','Quarantined and blocked stock','Pharmacy','ACTIVE_BRANCH'),
 ('STOCK_ALERTS','Stock Alerts','Low-stock and expiry alerts','Pharmacy','ACTIVE_BRANCH'),
 ('PURCHASE_INVOICES','Purchase Invoices','Supplier purchase invoices and goods receipt','Pharmacy','ACTIVE_BRANCH'),
 ('PURCHASE_RETURNS','Purchase Returns','Supplier purchase returns and credits','Pharmacy','ACTIVE_BRANCH'),
 ('BUSINESS_PROFILE','Business Profile','Business profile and registered details','Pharmacy','ACTIVE_BRANCH'),
 ('GST_REGISTRATIONS','GST Registrations','GST registration details','Pharmacy','ACTIVE_BRANCH'),
 ('BRANCH_MANAGEMENT','Branch Management','Branch setup and configuration','Pharmacy','ACTIVE_BRANCH'),
 ('EMPLOYEES','Employees','Employee records and employee access','Pharmacy','ACTIVE_BRANCH'),
 ('DOCTORS','Doctors','Doctor records','Pharmacy','ACTIVE_BRANCH'),
 ('USER_MANAGEMENT','User Management','Business user accounts and role assignment','Pharmacy','ACTIVE_BRANCH'),
 ('ROLE_PERMISSION_MANAGEMENT','Role & Permission Management','Platform Super Admin controlled role permissions','Pharmacy','ACTIVE_BRANCH'),
 ('PHARMACY_ACCOUNTING','Accounting (legacy code)','Legacy accounting page-code compatibility','Pharmacy','ACTIVE_BRANCH')
ON CONFLICT(page_code) DO UPDATE SET
 page_name=EXCLUDED.page_name,
 description=EXCLUDED.description,
 module=EXCLUDED.module,
 status='ACTIVE',
 updated_at=CURRENT_TIMESTAMP;
COMMIT;
