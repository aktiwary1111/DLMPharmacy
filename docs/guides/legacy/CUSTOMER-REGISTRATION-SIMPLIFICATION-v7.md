# DLM Pharmacy — Customer Registration Simplification v7

## Changes
- Removed Emergency contact name, Emergency contact relationship, and Emergency phone from the pharmacy customer registration form.
- Renamed the address section to **Address Information**.
- Moved Country into the main address row so the address section has no second emergency-contact row.
- Retained the Customer Category & Discount fields and the Business & Tax Information fields; these are presented as compact pharmacy-specific sections rather than removed.
- Kept Gender and Blood Group.
- Kept DOB-to-Age auto-calculation and editable Age field unchanged.
- Removed emergency-contact phone from the pharmacy customer submission payload.
- Updated frontend asset cache versions and synchronized frontend assets to backend static resources.

## Verification
- `node --check frontend/Pharmacy.js`
- `node scripts/test-pharmacy-customer-form-routing.js`
- Frontend/backend Pharmacy.js and Pharmacy.css copies compared byte-for-byte.

No Maven build, PostgreSQL migration, or live browser/API test was performed.
