# DLM Pharmacy v23 — DLMClinicFlow Duplicate Validation Alignment

## Reference
Implemented from the uploaded DLMClinicFlow V2 PR304 source:
- `CoreApiController.ensureNoDuplicatePatient`
- `StaffResourceAdminController.validateDuplicate`
- `DoctorAdminController.validateDuplicateDoctor`

## Behaviour
For Customer, Staff and Doctor creation:
1. If mobile is blank, the duplicate check is skipped (the respective registration validators determine whether mobile is required).
2. Compare the normalized full name (trimmed, repeated whitespace collapsed, case-insensitive) and trimmed mobile number.
3. If the incoming email is nonblank, email must also match after trim and case-insensitive comparison.
4. If incoming email is blank, name + mobile are sufficient to identify a duplicate.
5. Only active records are considered, matching the Pharmacy master-list semantics.
6. A duplicate returns HTTP 409 with a record-type-specific message.
7. A transaction-scoped PostgreSQL advisory lock serializes these create checks.

## Schema
`pharmacy_doctors.email` is added with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` so doctor email can participate in the same ClinicFlow rule. Existing data is retained.

## Validation limitations
- JavaScript syntax and frontend/Spring static asset parity were checked.
- Source-level assertions were checked for all three creation paths and the optional-email branches.
- Maven and a live PostgreSQL instance were unavailable, so Java compilation, schema execution and live duplicate-insert integration tests were not run.
