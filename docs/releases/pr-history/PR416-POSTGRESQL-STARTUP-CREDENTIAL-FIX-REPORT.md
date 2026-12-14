# PR416 — PostgreSQL Startup Credential Compatibility Fix

## Root cause
The PR416 cleanup changed the datasource default role from the established `dlmclinicflow_pr17_app` to `dlm_pharmacy_app` and removed the existing local password fallback. The Windows launcher still defaulted to `dlmclinicflow_pr17_app`. This made direct `mvn spring-boot:run` fail without `DB_PASSWORD`, and the attempted `dlm_pharmacy_app` login was rejected by PostgreSQL in the supplied log.

## Changes
- Restored the datasource username and existing password fallback exactly from the preceding PR415 baseline. The credential value is intentionally not reproduced in this report.
- Kept `DB_USERNAME` and `DB_PASSWORD` environment overrides.
- Aligned `.env.example` and `database/README.md` with the established role.
- Kept the PowerShell launcher aligned with the established role and secure password prompt.
- Updated Windows startup documentation to explain direct Maven startup and environment overrides.
- Left the active schema path and SQL initialization mode unchanged. No schema migration or database content was changed.

## Exact line-count delta
Compared with the supplied PR416 cleanup snapshot:

| File | Added | Deleted |
|---|---:|---:|
| `backend/src/main/resources/application.yml` | 2 | 2 |
| `.env.example` | 1 | 1 |
| `database/README.md` | 1 | 1 |
| `backend/Start-Backend.ps1` | 0 | 0 |
| `backend/DATABASE-STARTUP-WINDOWS.md` | 1 | 1 |
| **Total** | **5** | **5** |

## Verification performed here
- YAML parse: PASS.
- Datasource assertions (established role, non-empty fallback, active schema path unchanged): PASS.
- PowerShell launcher consistency check: PASS.
- ZIP CRC/integrity and required-file presence: PASS.

## Not verified
- Maven build / Spring Boot startup: not run; Maven is unavailable in this environment.
- PostgreSQL authentication: not run; this environment cannot access the user's local PostgreSQL instance.
- Schema initialization and live API persistence: not run.

The supplied log's authentication error should be resolved if the local database is still configured with the same role and password as the preceding PR415 baseline. If the local role/password has since changed, the environment overrides remain available. No claim of live PostgreSQL success is made.
