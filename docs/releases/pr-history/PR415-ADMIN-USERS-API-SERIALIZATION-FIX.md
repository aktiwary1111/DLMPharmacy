# PR415 — Admin Users API Serialization Fix

## Root cause
The `GET /api/v1/pharmacy/business-admin/admin-users` endpoint returned `JdbcTemplate.queryForList` maps containing a PostgreSQL `PgArray` in the `roles` field. Jackson attempted to serialize the JDBC driver's internal object graph and failed with `InvalidDefinitionException` / `HttpMessageConversionException`, producing HTTP 500.

## Changes
- Replaced raw `queryForList` response mapping for admin users with an explicit `RowMapper`.
- Converted the PostgreSQL `roles` SQL array into a plain Java `List<String>` before building the JSON response.
- Preserved the endpoint path, selected columns, role contents, branch names, hospital scoping, and authorization check.
- Updated Admin Users frontend error handling to show a safe user-facing message rather than dumping raw Spring error JSON.
- Kept frontend and backend static copies of `AdminUsers.js` byte-identical.

## Verification
- Static source inspection confirms no `PgArray`/`java.sql.Array` is placed in the response; `roles` is a Java `List<String>`.
- Frontend/backend `AdminUsers.js` mirror comparison: performed by build script.
- Maven build, authenticated API request, and PostgreSQL-backed runtime verification: not run in this environment; must be confirmed locally.

## Scope boundaries
No schema, migration, role assignment, account creation, authentication, or business rules were changed.
