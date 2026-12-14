-- PR320: Draft purchase lines may be incomplete. Batch and expiry are mandatory only at posting.
ALTER TABLE pharmacy_purchase_lines
    ALTER COLUMN batch_number DROP NOT NULL,
    ALTER COLUMN expiry_date DROP NOT NULL;
