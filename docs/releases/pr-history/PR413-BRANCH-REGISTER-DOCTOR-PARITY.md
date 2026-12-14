# PR413 — Register Branch / Register Doctor UI parity

## Baseline

- Starting archive: `DLM-Pharmacy-PR395-Business-Profile-and-Login-Fix.zip`
- Scope: Register Branch form presentation and layout only.
- Register Doctor's active registration-page CSS and DOM pattern were used as the visual reference.

## Changes

1. Removed the `Branch identity and registered address` subtitle. The page header now contains only `Register Branch` and `Back to Branch List`, matching Register Doctor.
2. Rebuilt the two form-section headers using the same Doctor registration section-header pattern and icons.
3. Matched the Doctor reference typography and control styling: labels 10px / `#526a80` / weight 850; input values 12px / `#29445f`; control height uses the same responsive `--dlm-control-height` token; section header, border and teal action colours match the active Doctor form.
4. Kept the two existing sections and every existing field, including GST Registration association.
5. Kept Branch Code read-only, and kept it out of the browser POST payload so the server remains responsible for code generation.
6. Kept full-page form navigation, Cancel/Close, Create Branch, and existing create/edit API routes.
7. Pinned the action row to the bottom of the workspace, matching the Doctor registration action-row contract.
8. Updated the Branch asset cache token to `PR413-BRANCH-DOCTOR-FORM-PARITY`.
9. Synchronized frontend and Spring Boot static copies byte-for-byte.

## Files and exact line counts

Counts are unified-diff added/deleted source lines against PR395.

| File | Added | Deleted |
|---|---:|---:|
| `frontend/BranchManagement/BranchManagement.js` | 32 | 1 |
| `frontend/BranchManagement/BranchManagement.css` | 25 | 1 |
| `frontend/index.html` | 2 | 2 |
| `backend/src/main/resources/static/BranchManagement/BranchManagement.js` | 32 | 1 |
| `backend/src/main/resources/static/BranchManagement/BranchManagement.css` | 25 | 1 |
| `backend/src/main/resources/static/index.html` | 2 | 2 |
| **Total** | **118** | **8** |

No files were added or deleted. No Java controller, API contract, SQL migration, database schema, or configuration file was changed.

## Verification evidence

- JavaScript syntax check: PASS (frontend and backend static copy).
- CSS parser check: PASS.
- Frontend/backend Branch JavaScript and CSS: byte-identical.
- Browser smoke test in headless Chromium using the actual Branch JS/CSS and mocked API responses: PASS.
  - Register Branch heading present; subtitle absent.
  - Two sections, all 10 input fields and both selects present.
  - GST registration choices populated from the mocked GST response.
  - Branch Code is read-only.
  - Cancel returns to Branch List.
  - Create request succeeds against the mock and does not include `code` in its payload.
- Visual style comparison against a Doctor registration reference element: PASS (label font size, colour and weight; input font size, colour and height match).
- Layout checks at 90%, 100%, 110%, and 125% viewport-equivalent sizes: PASS (no horizontal overflow, no vertical page overflow, action row remains pinned to the workspace bottom).
- Existing backend source still contains hospital-scoped sequential branch-code generation (`pharmacy_branch_code_sequence`, `BR-%06d`); this backend implementation was not changed.

## Verification not performed

- Live backend API / PostgreSQL integration was not run. The browser workflow used mocked API responses. The backend branch-code implementation and migration were unchanged, but sequential code creation against a live database is therefore not newly verified by this UI-only change.
- Full Maven build was not run; no backend Java or dependency files were changed.

## Release gate

This is the PR413 review proposal only. The release ZIP has not been created or delivered. ZIP packaging will follow approval of this proposal.
