# PR314 — Doctor & Employee DOB/Age Mutual-Exclusion Fix

## Scope
- Correct Employee and Doctor registration/edit forms to match the Customer DOB/Age interaction.
- Keep Customer registration unchanged.
- No database migration required: `pharmacy_staff` and `pharmacy_doctors` already persist `date_of_birth` and `age`.

## Behaviour
- Date of Birth is optional; Age remains the required value.
- When a valid DOB is entered, Age is calculated using the local calendar date and becomes read-only. DOB remains editable.
- When Age is entered manually, DOB is cleared and becomes read-only; the request explicitly sends `dateOfBirth: null`.
- Clearing Age unlocks DOB; clearing DOB unlocks manual Age.
- Age must be a whole number from 0 through 130. DOB must be between 01-01-1900 and today.
- On edit, DOB takes precedence and Age is recalculated; records with no DOB retain their manually stored Age and lock DOB.
- The same shared helper is used by Employee and Doctor forms, including Doctor registration launched from Billing.

## Files
- EDIT `frontend/Pharmacy.js`
- EDIT `backend/src/main/resources/static/Pharmacy.js` (kept byte-for-byte synchronized with frontend source)
- EDIT `frontend/Pharmacy.css`
- EDIT `backend/src/main/resources/static/Pharmacy.css` (kept byte-for-byte synchronized with frontend source)

## Verification
- `node --check` passed for both synchronized Pharmacy.js copies.
- Frontend and Spring static copies compared identical.
- Backend age resolution already recalculates age from DOB and validates manual age when DOB is null; no backend behaviour change required.
- Maven/runtime integration test not run in this environment (Maven executable/wrapper unavailable).
