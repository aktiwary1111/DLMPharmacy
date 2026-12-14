# DLM Pharmacy — Customer Landing, Feedback and Customer Schema v18

## Changes

1. Customer success and failure notifications now render as a compact, accessible toast child inside the global `#toast` host. Success uses the teal/green treatment; failures use the red treatment. Client-side validation failures also use the failure toast.
2. On successful registration from the Customers module, the app now returns to the PR-309 master landing component (`MasterLanding.js`) rather than the legacy plain HTML table in `Pharmacy.js`.
3. The post-save list preserves the master landing controls: sort, column filters, Clear Filters, Export, Columns, and page sizes 10/15/20.
4. The Customers landing page column label is `City` (not `City / District`).
5. New customer IDs use `CUS-YYYYMM-NNNNNN`, backed by a PostgreSQL sequence. Existing customer codes are intentionally not rewritten, to avoid changing identifiers already copied outside the database.
6. Customer persistence now writes only the approved pharmacy customer fields. The schema retains the approved identity/contact/address fields, customer type, PAN/GSTIN/business name, default discount, internal discount category and credit balance.
7. Legacy unused customer fields were removed from the customer table definition and are dropped idempotently for existing databases. Existing `opening_balance` values are copied to `credit_balance` before the old column is dropped.
8. Frontend and Spring-served copies of `Pharmacy.js`, `Pharmacy.css`, and `MasterLanding.js` are synchronised byte-for-byte. Asset cache keys were advanced to v18.

## Customer database fields retained

- `id`, `customer_code`, `customer_name`, `customer_type`
- `salutation`, `middle_name`, `date_of_birth`, `age`, `gender`, `blood_group`
- `phone`, `alternate_phone`, `email`
- `address_line1`, `city`, `state`, `postal_code`, `country`
- `business_name`, `gstin`, `pan`
- `category_code`, `discount_pct`, `credit_balance`, `active`, `created_at`, `updated_at`

`category_code` remains an internal link to the discount-policy table; it is not a customer-facing form field. `discount_pct` stores the customer's default discount. `credit_balance` is read-only in the registration form and defaults to zero.

## Removed legacy customer columns

`marital_status`, `occupation`, `address_line2`, `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `emergency_contact`, `referred_by`, `allergies`, `existing_conditions`, `current_medications`, `credit_limit`, `credit_terms`, `loyalty_id`, `preferred_contact`, `marketing_opt_in`, `tax_profile`, `business_type`, `preferred_branch`, `service_preference`, `occasion_date`, `account_note`, `acquisition_source`, `contact_person`, `opening_balance`, and customer `notes`.

These fields were not used by the pharmacy customer UI or other pharmacy JavaScript/controller workflows after the create path was refactored. Supplier `contact_person` and supplier `opening_balance` are separate supplier fields and are not changed.

## Browser validation

Executed Chromium/Playwright against the exact files under `backend/src/main/resources/static` with stubbed API responses:

- Customers landing uses the PR-309 master layout.
- Customer column label is `City`; `City / District` is absent.
- Successful registration returns to the styled Customers landing page and displays the generated customer code.
- Success notification is compact and has the success class.
- API failure displays a red failure notification.
- No JavaScript page errors.
- No horizontal document overflow at 1366×768, 768×1024 or 390×844.

See `qa/customer-registration-ui-audit/customer-landing-feedback-audit.json` and screenshots in `qa/customer-registration-ui-audit/screenshots/`.

## Not claimed as tested

Maven is not installed in the build environment and PostgreSQL is not available here. Therefore this package does not claim a successful Maven build or a live database migration/integration test. The SQL changes are included in `backend/src/main/resources/db/schema.sql`, which this application configures to run at startup (`spring.sql.init.mode: always`). Back up the database before deploying schema changes.
