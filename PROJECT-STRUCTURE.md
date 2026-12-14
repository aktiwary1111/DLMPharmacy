# DLM Pharmacy — project structure

Open this directory directly in IntelliJ IDEA or VS Code.

## Application source

- `frontend/` — editable browser entry points and page-owned JavaScript/CSS. Each feature page owns its markup/rendering, state, events, validation and API calls.
- `backend/` — Spring Boot application, Java services/controllers, database resources and the Spring-served static asset mirror.
- `database/` — database setup and operator-run SQL utilities.
- `templates/` — reusable pharmacy data-capture templates.

## Engineering support

- `qa/prNNN/` — PR-specific regression scripts, fixtures, logs, JSON results and screenshots. Keep generated evidence beside the test that produced it; do not place scratch files at the project root.
- `qa/evidence/` — retained cross-PR and legacy evidence.
- `verification/prNNN/` — release verification utilities for increments whose release process uses this location.
- `scripts/` — project-wide maintenance/operations scripts and legacy test scripts whose paths are referenced by historical release reports. New one-off PR scripts belong in the corresponding `qa/prNNN/tools/` folder.
- `docs/releases/` — current release reports and notes.
- `docs/releases/pr-history/` — historical PR implementation, correction and release reports.
- `docs/guides/legacy/` — superseded, versioned implementation notes retained for traceability.

## Runtime and source ownership

`frontend/` is the editable browser source. Where Spring Boot serves a mirrored page asset from `backend/src/main/resources/static/`, both copies must remain byte-identical. Do not change public URL paths, Java package names, Spring resource mappings, API routes, or database object names as part of file organisation without a separately reviewed migration.

`backend/src/main/resources/static/frontend/` is a retained compatibility mirror used by legacy entry-point references and release checks. Do not remove it solely because it overlaps the primary static directory.

## Cleanup policy

- Never package local secrets, database dumps, runtime data, dependency caches, build output or Python bytecode.
- Keep PR screenshots, browser fixtures, temporary logs and one-off scripts under the relevant `qa/prNNN/` directory.
- Keep historical reports and regression checks unless a reference audit proves they are obsolete and safe to retire.
- Do not delete source assets based only on age or filename. Verify runtime references and mirrored copies first.
