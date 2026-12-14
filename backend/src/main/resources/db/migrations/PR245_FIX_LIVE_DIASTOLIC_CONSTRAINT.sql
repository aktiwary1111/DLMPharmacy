-- PR-245: replace the legacy production diastolic check that rejects values 1..19.
-- Apply once to the SAME PostgreSQL database used by the running application.
BEGIN;
DO $$
DECLARE c RECORD;
BEGIN
  IF to_regclass('public.vital_readings') IS NULL THEN
    RAISE EXCEPTION 'public.vital_readings table not found; confirm database/schema before applying';
  END IF;
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.vital_readings'::regclass AND contype='c'
      AND pg_get_constraintdef(oid) ~* 'diastolic_bp'
  LOOP
    EXECUTE format('ALTER TABLE public.vital_readings DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.vital_readings
  ADD CONSTRAINT vital_readings_diastolic_bp_pr245_check
  CHECK (diastolic_bp IS NULL OR diastolic_bp BETWEEN 1 AND 300) NOT VALID;
COMMIT;
