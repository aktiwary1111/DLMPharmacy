-- PR321: local invoice intake, OCR review metadata and richer invoice-line capture.
ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS ocr_payload JSONB;
ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS ocr_reviewed_at TIMESTAMPTZ;
ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS supplier_gstin_snapshot VARCHAR(15);
ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS invoice_kind VARCHAR(20) NOT NULL DEFAULT 'TAX_INVOICE';
ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS place_of_supply VARCHAR(100);
ALTER TABLE pharmacy_purchase_invoices ADD COLUMN IF NOT EXISTS reverse_charge BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS pack_size VARCHAR(80);
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS units_per_pack NUMERIC(14,3) NOT NULL DEFAULT 1;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS hsn_code VARCHAR(20);
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS ptr NUMERIC(14,4) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS scheme_amount NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS taxable_value NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE pharmacy_purchase_lines ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2) NOT NULL DEFAULT 0;
