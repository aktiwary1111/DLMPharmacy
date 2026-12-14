-- PR-244: align persisted Vitals ranges with the API contract and retire Pain Score.
-- Run once against the target PostgreSQL database during a controlled deployment.
BEGIN;

DO $$
DECLARE c RECORD;
BEGIN
  -- Remove legacy/auto-named CHECK constraints on the affected Vitals columns,
  -- including the production-generated vital_readings_diastolic_bp_check.
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'vital_readings'::regclass
      AND contype = 'c'
      AND (pg_get_constraintdef(oid) ~* '(systolic_bp|diastolic_bp|pulse_bpm|temperature_c|respiratory_rate|spo2_percent|weight_kg|height_cm|bmi|pain_score)')
  LOOP
    EXECUTE format('ALTER TABLE vital_readings DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE vital_readings
  ALTER COLUMN examination_notes TYPE VARCHAR(5000),
  DROP COLUMN IF EXISTS pain_score;

ALTER TABLE vital_readings
  ADD CONSTRAINT vital_readings_systolic_bp_pr244_check CHECK (systolic_bp IS NULL OR systolic_bp BETWEEN 1 AND 350) NOT VALID,
  ADD CONSTRAINT vital_readings_diastolic_bp_pr244_check CHECK (diastolic_bp IS NULL OR diastolic_bp BETWEEN 1 AND 300) NOT VALID,
  ADD CONSTRAINT vital_readings_pulse_bpm_pr244_check CHECK (pulse_bpm IS NULL OR pulse_bpm BETWEEN 1 AND 250) NOT VALID,
  ADD CONSTRAINT vital_readings_temperature_c_pr244_check CHECK (temperature_c IS NULL OR temperature_c BETWEEN 21.11 AND 48.89) NOT VALID,
  ADD CONSTRAINT vital_readings_respiratory_rate_pr244_check CHECK (respiratory_rate IS NULL OR (respiratory_rate BETWEEN 1 AND 80 AND respiratory_rate = TRUNC(respiratory_rate))) NOT VALID,
  ADD CONSTRAINT vital_readings_spo2_percent_pr244_check CHECK (spo2_percent IS NULL OR (spo2_percent BETWEEN 0 AND 100 AND spo2_percent = TRUNC(spo2_percent))) NOT VALID,
  ADD CONSTRAINT vital_readings_weight_kg_pr244_check CHECK (weight_kg IS NULL OR weight_kg BETWEEN 0.1 AND 500) NOT VALID,
  ADD CONSTRAINT vital_readings_height_cm_pr244_check CHECK (height_cm IS NULL OR height_cm BETWEEN 20 AND 250) NOT VALID,
  ADD CONSTRAINT vital_readings_bmi_pr244_check CHECK (bmi IS NULL OR bmi BETWEEN 5 AND 100) NOT VALID;

COMMIT;
