# DLM Pharmacy

Standalone pharmacy-management application built on the DLM Pharmacy V2 foundation.

## Project layout

See [PROJECT-STRUCTURE.md](PROJECT-STRUCTURE.md) for the source, QA, verification, documentation and asset ownership rules.

- `frontend/` — page-owned browser source.
- `backend/` — Spring Boot APIs and Spring-served static assets.
- `database/` — database setup utilities.
- `qa/` — PR-scoped regression tests and evidence.
- `verification/` — release verification utilities.
- `docs/releases/` — implementation and release reports.
- `docs/requirements/` — canonical detailed product requirements, Feature ID register and delivery controls.
- `templates/` — reusable templates.

## Locked product requirements

The canonical product requirements, complete Feature ID register, architecture, API catalogue, data model and delivery/readiness controls are in [DLM_Pharmacy_Locked_Requirements_and_Checklist.md](docs/requirements/DLM_Pharmacy_Locked_Requirements_and_Checklist.md). The [short requirements summary](docs/requirements/DLM-PHARMACY-LOCKED-REQUIREMENTS.md) is retained for navigation only. The 17 product areas were approved on 2026-12-18; individual Feature IDs still require explicit selection and approval. Each PR must identify its Feature IDs and provide end-to-end acceptance evidence.

## Run locally

Requirements: JDK 21, Maven and PostgreSQL. Configure `DB_URL`, `DB_USERNAME` and `DB_PASSWORD` through environment variables; do not commit credentials. From `backend/` run:

```powershell
mvn clean verify
mvn spring-boot:run
```

Open `http://localhost:8081`. For a new PR416 database, follow `docs/releases/pr-history/PR416-RESET-AND-START.md` and complete the one-time Platform Super Admin setup before sign-in.

## Production deployment

See [PRODUCTION-DEPLOYMENT.md](docs/deployment/PRODUCTION-DEPLOYMENT.md) for the production profile, required secrets, HTTPS, database migration, backup/restore, monitoring, and release gates. Production credentials must be injected by the deployment platform secret manager; never hardcode them in YAML or commit them.

## Engineering rules

- Every page owns its JavaScript, CSS, state, events, validation and API interactions. Shared code belongs in application core only when genuinely application-wide.
- Keep editable frontend assets and their Spring static mirrors byte-identical where both are served.
- Preserve API contracts, database behavior, existing workflows and authentication routes unless a reviewed PR explicitly changes them.
- Keep PR-specific evidence and temporary engineering files under `qa/prNNN/`; do not leave development artifacts at the project root.
- Do not represent a build as production-ready until target-environment database, integration, security, backup/restore and pharmacy-compliance validation has passed.

## Current increment

PR457 updates the sign-in experience and adds selected employee login-identifier enforcement while retaining established Admin and Platform Super Admin username authentication. See `docs/releases/PR457-LOGIN-REVAMP-AND-PROJECT-CLEANUP.md` for scope, code changes, cleanup inventory and validation status.
