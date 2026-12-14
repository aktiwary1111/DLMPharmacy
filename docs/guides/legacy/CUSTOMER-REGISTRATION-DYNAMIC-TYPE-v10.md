# DLM Pharmacy — Dynamic Customer Registration v10

## Form structure
1. Customer Information: Customer Type is the first field and defaults to Individual.
   - Individual: salutation, first/middle/last name, gender, mobile, alternate phone, email, DOB, editable age and blood group.
   - Business: business name, contact person, mobile, alternate phone, email, GSTIN and PAN.
   - Default Discount (%) is common to both types and defaults to 0%.
2. Address Information: shared address, city/district, state, PIN and country.

## Behaviour
- Switching customer type hides and disables the other type's fields; disabled values are not submitted.
- Business records use Business Name as customer_name and store Contact Person separately.
- Individual records retain the existing name/DOB/age/gender/blood-group validation. Business records do not require personal DOB, age, gender or blood group.
- Contact mobile is required for both types.
- The existing database structure is extended additively with contact_person; no destructive migration.

## Verification
JavaScript syntax, route/form behaviour and package integrity checked. Maven/database integration tests are not run in this environment.
