-- PR392: ensure the business-scoped branch code counter exists on upgraded databases.
-- The INSERT ... ON CONFLICT counter update in PharmacyBusinessAdminController
-- serializes concurrent branch creation for the same business.
CREATE TABLE IF NOT EXISTS pharmacy_branch_code_sequence (
  business_id BIGINT PRIMARY KEY REFERENCES businesses(id),
  last_value BIGINT NOT NULL CHECK (last_value >= 0)
);

-- Seed counters from existing numeric branch codes without changing any existing code.
INSERT INTO pharmacy_branch_code_sequence(business_id, last_value)
SELECT h.id, COALESCE(MAX(SUBSTRING(b.code FROM 4)::BIGINT), 0)
FROM businesses h
LEFT JOIN branches b ON b.business_id = h.id AND b.code ~ '^BR-[0-9]+$'
GROUP BY h.id
ON CONFLICT (business_id) DO UPDATE
SET last_value = GREATEST(pharmacy_branch_code_sequence.last_value, EXCLUDED.last_value);
