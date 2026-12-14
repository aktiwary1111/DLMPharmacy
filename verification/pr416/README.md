# PR416 disposable PostgreSQL verification

This verification creates a uniquely named disposable PostgreSQL database, applies the active PR416 business/branch-first clean schema, and runs the clean-bootstrap and branch-isolation assertions. It does not connect to or modify `dlm_pharmacy` or `dlm_pharmacy_pr416`.

## Run

From PowerShell:

```powershell
.\Run-PR416-Local-Verification.ps1 -HostName 127.0.0.1 -Port 5433 -AdminUser postgres
```

The script prompts for explicit confirmation and the PostgreSQL administrator password. It creates a database named `dlm_pharmacy_pr416_verify_<timestamp>`, applies `pharmacy-clean-schema-candidate.sql`, runs `assert-clean-bootstrap.sql`, then runs `assert-branch-rls.sql`. The disposable database is retained for follow-up Spring/API smoke tests; the script does not drop it automatically.

## What is checked

- Pharmacy-only clean bootstrap with no seeded application users or business rows
- Required reference data and immutable ledger triggers
- Branch-owned tables enforce Active Branch row-level security
- View-only branch grants cannot mutate records
- Branch A cannot read or update Branch B supplier records
- Composite foreign keys reject cross-branch supplier/invoice relationships
- Requests without an Active Branch cannot read branch-owned records

The database tests must be run with PostgreSQL available. The Python source-contract check is separate and does not substitute for these live SQL assertions.

## Role and menu access checks

Run the role-to-page authorization source-contract test from the repository root:

```bash
python verification/pr416/verify-role-page-access.py
```

It checks the 20 registered menu/submenu page keys, the `NONE`/`VIEW`/`OPERATE` schema, Super Admin-only permission configuration, the fail-closed Pharmacy API interceptor, all 89 handlers in the endpoint matrix v4, navigation/direct-route filtering, read-only UI behaviour, and frontend/Spring static-resource parity. It is a static contract test; it does not replace Maven compilation or live PostgreSQL authorization tests.
