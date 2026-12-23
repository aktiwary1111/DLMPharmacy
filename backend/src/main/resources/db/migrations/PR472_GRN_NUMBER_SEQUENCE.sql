-- PR472: branch/year scoped, concurrency-safe internal GRN numbering.
-- Additive only; no existing GRN or inventory records are changed.
BEGIN;
CREATE TABLE IF NOT EXISTS pharmacy_grn_number_counters (
 branch_id BIGINT NOT NULL REFERENCES branches(id),
 grn_year INTEGER NOT NULL CHECK(grn_year BETWEEN 2000 AND 9999),
 last_number BIGINT NOT NULL DEFAULT 0 CHECK(last_number>=0),
 PRIMARY KEY(branch_id,grn_year)
);
COMMIT;
