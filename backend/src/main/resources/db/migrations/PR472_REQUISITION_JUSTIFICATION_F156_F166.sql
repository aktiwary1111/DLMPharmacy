-- PR472 F-156-F166: persist the requisition-level business justification.
-- Additive only; existing requisition records remain valid with a NULL justification.
BEGIN;
ALTER TABLE pharmacy_purchase_requisitions
 ADD COLUMN IF NOT EXISTS business_justification VARCHAR(1000);
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_REQ_JUSTIFICATION_F156_F166','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
