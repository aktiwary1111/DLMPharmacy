-- PR472 F-166: procurement audit events are append-only.
-- Corrections must be represented by a new event, never by mutating history.
BEGIN;

CREATE OR REPLACE FUNCTION prevent_pharmacy_procurement_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  RAISE EXCEPTION 'pharmacy_procurement_audit is append-only; UPDATE and DELETE are prohibited'
    USING ERRCODE = '55000';
END;
$function$;

DROP TRIGGER IF EXISTS trg_pr472_procurement_audit_immutable
  ON pharmacy_procurement_audit;

CREATE TRIGGER trg_pr472_procurement_audit_immutable
BEFORE UPDATE OR DELETE ON pharmacy_procurement_audit
FOR EACH ROW
EXECUTE FUNCTION prevent_pharmacy_procurement_audit_mutation();

INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_REQUISITION_AUDIT_IMMUTABILITY_F166','APPLIED')
ON CONFLICT(version) DO NOTHING;

COMMIT;
