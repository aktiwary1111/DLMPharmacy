-- PR416 clean database reset. Run as a PostgreSQL superuser/DBA, outside a transaction.
-- This drops ONLY the dedicated dlm_pharmacy_pr416 database; legacy dlm_pharmacy is untouched.
DROP DATABASE IF EXISTS dlm_pharmacy_pr416 WITH (FORCE);
CREATE DATABASE dlm_pharmacy_pr416 OWNER dlmclinicflow_pr17_app ENCODING 'UTF8';
