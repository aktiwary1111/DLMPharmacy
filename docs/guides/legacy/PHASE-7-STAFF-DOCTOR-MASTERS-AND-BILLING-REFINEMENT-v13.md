# DLM Pharmacy v13 — Staff & Doctor Masters / Billing Refinement

## Approved changes
- Salesperson and Dispensed By remain separate selections, displayed vertically in one shared Staff Details box.
- Staff Master supports creating staff records with either or both role assignments and activating/deactivating records.
- Billing dropdowns are populated from active staff records by role.
- Doctor Master supports registration with doctor name, medical registration number, mobile, specialization, clinic/hospital and address; active records can be deactivated.
- Billing doctor lookup uses the pharmacy Doctor Master and supports name, registration number and mobile via the suggestion list.
- Register Doctor from Billing opens the registration form and returns to Billing with the newly saved doctor selected.
- Removed the duplicate Payment selector from the billing header. Payment Mode remains in Payment Information.
- Replaced the Medicines / Prescription Optional tabs with one Medicine Items section. Prescription applicability is communicated contextually rather than presented as a separate tab.
- Administration dropdown contains Staff Master and Doctor Master.
- Customer registration now places Customer Type and Default Discount together at the top, lays out individual fields across the available width, puts Gender on its own row, and places DOB/Age on the following row with Blood Group alongside; Address remains common to both customer types.

## Data model
- `pharmacy_staff`: employee identity/contact, Salesperson and Dispensing Pharmacist role flags, active status.
- `pharmacy_doctors`: doctor identity, unique medical registration number, mobile, specialization, clinic/hospital, address and active status.
- Schema is added to the existing PostgreSQL `db/schema.sql` bootstrap, which is configured to initialize on application startup.

## API
- `GET/POST /api/v1/pharmacy/staff`
- `PUT /api/v1/pharmacy/staff/{id}/status`
- `GET/POST /api/v1/pharmacy/doctors`
- `PUT /api/v1/pharmacy/doctors/{id}/status`

## Limitations / verification
- Staff and doctor masters persist through the new pharmacy endpoints, subject to database bootstrap running successfully.
- Invoice posting remains blocked as in v12; these changes do not implement stock deduction, batch allocation, payment persistence or invoice delivery.
- Java/Maven compilation and live PostgreSQL integration were not run in this environment.
