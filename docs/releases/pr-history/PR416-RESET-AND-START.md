# PR416 clean database setup and first-run access configuration

## Clean database

1. Back up the existing `dlm_pharmacy` database if it contains anything that must be retained.
2. Run `psql -h 127.0.0.1 -p 5433 -U postgres -d postgres -f scripts/pr416-reset-create-database.sql` as a PostgreSQL DBA/superuser (adjust host/port/user if needed). It drops and recreates only `dlm_pharmacy_pr416`; it does not touch `dlm_pharmacy`.
3. Use `START-PR416-CLEAN.ps1` to enter the PostgreSQL application-role password securely. Configure `DB_URL` and `DB_USERNAME` in the process environment only if your local PostgreSQL host, port, or role differ from the documented defaults. No password fallback is stored in the source package.
4. Start the backend. Spring SQL initialization applies `db/pr416-clean-branch-schema.sql` to the new database. The clean schema now contains the role-to-page `access_level` model (`NONE`, `VIEW`, `OPERATE`).
5. Complete the one-time setup at `/api/v1/setup/first-admin`, create the Business and MAIN branch, then sign in and select an Active Branch if prompted.

## Configure roles and page access

1. Sign in using the first-run Platform Super Admin account. Platform Super Admin is a separate platform-wide identity, not a business role that an Admin can assign.
2. Open **Administration → Role & Permission Management**.
3. Select each approved business role: **Admin, Pharmacist, Delivery Executive, Accountant, Inventory Manager or Store Manager**.
4. For every listed menu/submenu page, select:
   - **No Access** — page and its APIs are denied.
   - **View** — read-only page and GET/HEAD APIs.
   - **Operate** — includes View and permits page operations.
5. Save Permissions. Changes are saved atomically and written to the audit trail. New role/page combinations default to **No Access**.
6. Open **Administration → User Management** to create user accounts, assign an approved business role, and assign only branches the administrator is authorized to manage. Platform Super Admin accounts cannot be created from User Management.

## Enforcement

- Navigation and direct SPA navigation check the effective page access.
- The backend maps every Pharmacy API endpoint to its owning page and fails closed for unmapped Pharmacy endpoints.
- Shared read APIs are also available to the pages that consume them (for example, Billing's medicine/customer/doctor pickers and Dashboard summary cards); write APIs still require the owning page's OPERATE grant or an explicitly tagged Billing inline workflow.
- Business and branch access are checked separately from page access. Branch-owned records remain protected by the branch context and PostgreSQL row-level security.
- VIEW mode hides write actions in the UI; the backend remains the authoritative enforcement point.

## Verification

Run the static menu/endpoint contract checks:

```bash
python verification/pr416/verify-role-page-access.py
```

Run the disposable PostgreSQL verification described in `verification/pr416/README.md`, then run the Maven build and two-branch API integration checks before production use.

The reset script is deliberately separate from application startup. Starting the application never drops or recreates a database.
