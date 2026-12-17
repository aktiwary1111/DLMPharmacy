-- RETIRED: this file intentionally performs no database operation.
-- The former DROP DATABASE / CREATE DATABASE statements were unsafe because
-- this SQL file had no environment checks, allowlist or interactive confirmation.
-- Do not restore destructive SQL here.
-- For an explicitly approved DEVELOPMENT reset, use:
--   scripts/reset-development-database.ps1
-- That script requires the dev profile, a development environment label,
-- explicit opt-in, loopback PostgreSQL, an exact allowlist and typed confirmation.
DO $retire$
BEGIN
    RAISE EXCEPTION
        'This reset SQL utility is retired and performs no operation. Use scripts/reset-development-database.ps1 for an explicitly approved DEVELOPMENT reset.';
END
$retire$;
