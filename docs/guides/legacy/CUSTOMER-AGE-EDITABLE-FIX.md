# Customer registration — editable age correction

- Date of birth remains required and valid dates are checked on the server.
- Entering or changing DOB automatically fills the Age field.
- Age remains editable after auto-fill; the user may enter or adjust it directly.
- Submission preserves the age entered by the user instead of recalculating and overwriting it.
- Server validation accepts whole-number ages from 0 through 130 and no longer rejects a manually entered age solely because it differs from the DOB-derived value.
- Gender and Blood Group remain in the form.

Validation performed: `node --check frontend/Pharmacy.js`; frontend and backend static Pharmacy.js copies compared identical. Maven/PostgreSQL/browser end-to-end validation was not run.
