# Customer DOB/Age locking and duplicate validation — v21

## Agreed behaviour

- Entering Date of birth calculates Age using the current local date. Age becomes read-only while DOB remains editable.
- Clearing DOB clears the calculated Age and unlocks Age for manual entry.
- Entering Age manually makes DOB read-only. DOB is not fabricated from an age-only value because age does not identify an exact date of birth.
- Clearing manually entered Age unlocks DOB again and makes Age required.
- When DOB is supplied, the backend derives Age from DOB rather than trusting a separately submitted age value.
- When DOB is absent, the backend requires and validates Age (0–130).

## Backend duplicate rule

- Individual: normalized full name must match and either normalized 10-digit mobile or non-empty normalized email must also match.
- Business: normalized business name must match and at least one of mobile, email, or GSTIN must match.
- Salutation and punctuation/case differences are ignored in the name comparison. Phone formatting and email case/outer whitespace are normalized.
- A duplicate returns HTTP 409 with a clear message; it is not silently inserted.
- A PostgreSQL transaction-scoped advisory lock serializes the duplicate-check/insert section, preventing two simultaneous registrations from passing the check together.
- Existing records are not deleted or merged by this change.

## Validation performed

- `node --check frontend/Pharmacy.js`: passed.
- Playwright Chromium regression at zoom-equivalent 90%, 100%, 110%, 125%: passed.
- Verified DOB -> Age calculation and read-only lock, Age -> DOB read-only lock, clearing Age unlocks DOB, no browser page errors, and no horizontal overflow at the four viewports.
- Verified backend source includes DOB-derived age, 0–130 validation, HTTP 409 duplicate response, individual name+phone/email matching, business name+phone/email/GSTIN matching, and transaction advisory lock.
- Frontend and Spring-served `Pharmacy.js` copies are byte-identical.

## Not run / limitations

- Maven is not installed in the execution environment; backend compilation and JUnit execution were not run.
- No live PostgreSQL database is connected; the duplicate SQL and advisory-lock behaviour were source-audited but not integration-tested against PostgreSQL. Apply to a backed-up test database and run the backend build/integration tests before production deployment.
