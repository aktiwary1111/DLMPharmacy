# DLM Pharmacy — Customer Registration Profile Update

## Scope
This update replaces the pharmacy customer registration use of the shared ClinicFlow patient form with a pharmacy-specific full-page customer form. It does not alter the ClinicFlow patient registration page.

## Form behaviour
- Page title and action labels are Register Customer / Save Customer.
- Date of birth is required (no Optional label).
- Age is editable. Entering or changing DOB automatically fills Age; the user may still type or adjust Age directly.
- Gender and Blood Group are retained and required.
- Clinic-only Allergies, Existing conditions and Current medications fields are not rendered in pharmacy customer registration.
- Customer Category loads from `/api/v1/pharmacy/customer-categories`.
- Set Default Discount (%) is initialized from the selected category and constrained to that category's configured min/max range.
- Business Name, Business Type, GSTIN and PAN are captured.
- Address, emergency contact, credit limit, credit terms, opening balance, loyalty ID, preferred contact, preferred branch and marketing opt-in are captured.

## API and database
- Customer creation remains on `POST /api/v1/pharmacy/customers`.
- Controller now persists gender, age, blood group, PAN, opening balance and emergency contact details alongside the existing customer profile fields.
- Server validates required DOB, future/invalid DOB, age consistency, gender and blood group.
- Schema adds PAN and account note columns idempotently; existing pharmacy customer columns are reused.

## Files changed
- `frontend/Pharmacy.js`
- `frontend/MasterLanding.js` (customer Register action now opens the pharmacy-specific form, not the shared patient form)
- `frontend/PatientRegistrationPage.css` (pharmacy-scoped styles only)
- `frontend/index.html` (cache-busting versions for Pharmacy.js and MasterLanding.js)
- `backend/src/main/resources/static/Pharmacy.js`
- `backend/src/main/resources/static/PatientRegistrationPage.css`
- `backend/src/main/resources/static/index.html`
- `backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java`
- `backend/src/main/resources/db/schema.sql`

## Verification performed
- `node --check frontend/Pharmacy.js`
- `node --check frontend/PatientRegistrationPage.js`
- Frontend/backend static copies compared byte-for-byte.
- Customer INSERT placeholder count compared with argument count (38/38).
- Static checks confirmed the pharmacy customer form excludes clinical fields and contains DOB, Age, Gender, Blood Group, default discount, GSTIN and PAN.

## Not verified in this environment
- Maven compile/package (Maven is not installed in this environment).
- PostgreSQL schema execution and API integration.
- Browser end-to-end form submission and visual rendering.

Apply the updated `schema.sql` to the pharmacy database before testing the new fields. Use the app's normal schema deployment procedure; do not run against production without a backup and review.

## Follow-up routing correction (v6)
- Root cause of the screenshot mismatch: `MasterLanding.js` customer Register action called `window.patientForm()`, which rendered the shared ClinicFlow patient form including Allergies, Existing Conditions, Current Medications and Notes.
- The customer Register action now calls `window.customerForm('customers')`, which renders the pharmacy-specific form.
- Cache-busting versions were incremented for both `Pharmacy.js` and `MasterLanding.js`.
- The pharmacy form wrapper now uses the pharmacy-specific CSS class.
