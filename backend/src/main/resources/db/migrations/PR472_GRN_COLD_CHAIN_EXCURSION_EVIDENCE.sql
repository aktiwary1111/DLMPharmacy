-- PR472 F-201: persist the measured cold-chain excursion duration as structured release evidence.
-- Additive and safe for databases where the original cold-chain release table already exists.
BEGIN;
ALTER TABLE pharmacy_grn_cold_chain_releases
 ADD COLUMN IF NOT EXISTS observed_excursion_minutes NUMERIC(8,2) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_grn_cold_chain_releases
 DROP CONSTRAINT IF EXISTS ck_pr472_cold_chain_excursion_nonnegative;
ALTER TABLE pharmacy_grn_cold_chain_releases
 ADD CONSTRAINT ck_pr472_cold_chain_excursion_nonnegative
 CHECK(observed_excursion_minutes>=0);
INSERT INTO dlm_schema_migrations(version,status)
VALUES ('PR472_GRN_COLD_CHAIN_EXCURSION_EVIDENCE','APPLIED')
ON CONFLICT(version) DO NOTHING;
COMMIT;
