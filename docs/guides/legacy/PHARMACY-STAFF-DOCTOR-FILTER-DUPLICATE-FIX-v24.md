# DLM Pharmacy v24 — Staff/Doctor registration, filters and duplicate feedback

## Changes
- Replaced the text `▽` filter marker in Pharmacy master tables with an inline funnel SVG. Sort arrows remain separate controls.
- Improved frontend API error extraction: Spring `detail`/`message`/`reason` fields are preferred; generic HTTP 409 `Conflict` is replaced with a human-readable instruction that points to possible duplicate identity or unique registration-number conflicts.
- Rebuilt Staff registration with the shared personal fields (salutation, first/middle/last name, gender, mobile, alternate phone, email, DOB, age, blood group and PAN), address fields, Employee ID and the two role checkboxes.
- Rebuilt Doctor registration with the same shared personal/address fields plus Medical Registration Number, Specialization and Clinic/Hospital Name. No Qualification field was added.
- Staff and Doctor create APIs now persist the additional personal and address fields. Schema includes idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements for existing databases.
- Kept the existing ClinicFlow-style duplicate matching implementation and registration-number uniqueness constraint.
- Synchronized frontend JS/CSS with Spring Boot static resources.

## Validation performed
- `node --check frontend/Pharmacy.js` passed.
- Frontend JS and Spring-served JS copies compared identical.
- Frontend CSS and Spring-served CSS copied from the same source.
- Static source assertions and ZIP integrity check performed.

## Not validated in this environment
- Maven is not installed, so Java compilation and Spring Boot tests were not run.
- No live PostgreSQL database was available, so schema execution, insert/read-back and duplicate-registration scenarios were not exercised.
- This package has not been certified through a live application/browser + backend end-to-end run.
