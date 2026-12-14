ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS address_line1 TEXT;
ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS address_line2 TEXT;
ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS city VARCHAR(120);
ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS state VARCHAR(120);
ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS postal_code VARCHAR(12);
ALTER TABLE pharmacy_business_profile ADD COLUMN IF NOT EXISTS country VARCHAR(80) NOT NULL DEFAULT 'India';
UPDATE pharmacy_business_profile SET address_line1=COALESCE(address_line1,registered_address) WHERE address_line1 IS NULL AND registered_address IS NOT NULL;
