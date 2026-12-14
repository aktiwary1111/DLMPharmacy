-- Run with psql as a PostgreSQL administrator.
-- Reuses the existing PR-309 application role; its password is not duplicated here.
CREATE DATABASE dlm_pharmacy_pr416 OWNER dlmclinicflow_pr17_app;
\connect dlm_pharmacy_pr416
GRANT ALL ON SCHEMA public TO dlmclinicflow_pr17_app;
ALTER SCHEMA public OWNER TO dlmclinicflow_pr17_app;
