# DLM Pharmacy — Customer Landing and Schema Startup Fix v20

## Confirmed startup failure

The supplied application log showed Spring Boot failing while executing `db/schema.sql` statement 246. PostgreSQL reported an unterminated dollar quote for a `DO $$ ... END $$` block. Spring Boot's default `ResourceDatabasePopulator` statement separator is `;`, so it split the PL/pgSQL block at its internal semicolons and sent an incomplete block to PostgreSQL.

## Correction

Removed the anonymous PL/pgSQL block. The migration now uses ordinary idempotent SQL statements:

1. Add `opening_balance` temporarily if it is absent.
2. Copy only non-zero legacy opening balances into `credit_balance`.
3. Drop `opening_balance` with `IF EXISTS`, along with other approved unused customer columns.

This works with Spring's default semicolon statement splitting and is safe to rerun. A zero legacy opening balance does not overwrite a non-zero `credit_balance`.

## Customer UI and identity checks

The v19 customer landing/notification implementation is retained:

- Success and failure messages render in the global toast host, with accessible status/alert roles and distinct styling.
- Successful save returns to the PR-309 Customers master landing page.
- Customer table uses `City`, not `City / District`.
- Customer ID format for new records: `CUS-YYYYMM-NNNNNN`; existing IDs are not rewritten.

## Validation executed for v20

- Re-ran the Chromium/Playwright customer landing feedback audit against Spring-served static assets: passed.
- Re-ran the Chromium/Playwright customer registration layout audit (Individual/Business, DOB-to-Age, manual age override, field placement, desktop zoom-equivalent viewports, tablet/mobile overflow): passed.
- Re-ran the submit-payload audit: completed without browser errors.
- Confirmed the schema no longer contains a PostgreSQL `DO $$` block and the migration uses semicolon-terminated standalone statements.

## Remaining validation boundary

No Maven executable/wrapper or PostgreSQL server is available in this build environment. Therefore a Maven compile, actual PostgreSQL schema execution, and live database integration test are **not** claimed. Back up the target database before applying the schema change.
