# DLM Pharmacy — Customer Registration Update

- Replaced the reused Register Patient action with a pharmacy-specific Register Customer form.
- Removed patient-only DOB-to-age, blood group, marital status, emergency relationship and clinical validation from the customer registration workflow.
- Added responsive multi-column ClinicFlow registration grids, section headers and fixed bottom action bar.
- Added configurable customer categories and discount policy ranges (Retail, Loyalty, Senior Citizen, Corporate and Wholesale).
- Added category-derived default discount, server-side range enforcement, credit limit/terms, loyalty ID, GST/business profile, tax profile, preferred contact, marketing consent and service preferences.
- Added schema additions to `schema.sql`; apply the schema to an existing database before using the new registration fields.

## Verification

- `node --check` passed for frontend and backend-static Pharmacy.js.
- Maven compilation was not run because Maven is not installed in this environment.
- PostgreSQL migration and browser runtime tests remain to be run against the user's local database and application.
