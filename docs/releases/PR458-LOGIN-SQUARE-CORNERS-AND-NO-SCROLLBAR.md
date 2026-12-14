# PR458 — Login Square Corners and No-Scrollbar Correction

**Status:** Approved and packaged  
**Baseline:** DLM Pharmacy PR457 — Login Revamp and Project Cleanup  
**Scope:** Login page only. No authentication, API, database, or other application-page changes.

## 1. Implemented changes

- Removed rounded corners from the outer login frame, top navigation/branding bar, and centered login card.
- Kept the login form controls at a restrained 6px radius, consistent with the application's standard field treatment.
- Constrained the login page to the viewport and disabled document/body overflow so the unnecessary browser page scrollbar is not shown.
- Kept the login scene clipped within the available viewport.
- Preserved the pharmacy background, DLM Pharmacy logo and tagline, centered login card, Employee ID/Mobile Number selector, password visibility control, Remember Me, Forgot Password, Sign In, and secure-access notice.
- Updated the LoginPage.css cache token to `pr458`.

## 2. Exact source-file changes and line counts

Line counts are calculated against the actual PR457 ZIP baseline using unified text diffs.

| File | Added | Deleted | Purpose |
|---|---:|---:|---|
| `frontend/LoginPage.css` | 22 | 22 | Square outer/card corners, viewport fit, no document scrollbar, consistent control radius |
| `backend/src/main/resources/static/LoginPage.css` | 22 | 22 | Exact backend static mirror |
| `frontend/login.html` | 1 | 1 | CSS cache token `pr457` → `pr458` |
| `backend/src/main/resources/static/login.html` | 1 | 1 | Exact backend static mirror |
| **Total** | **46** | **46** | |

No JavaScript, Java, API, database, or other application-page source files changed.

## 3. Full project comparison against PR457

A file-by-file SHA-256 comparison against the PR457 ZIP found:

- 4 modified source files: the two frontend login files and their two backend static mirrors listed above.
- 4 PR458 additions: this release report, browser-results JSON, desktop preview, and mobile preview.
- 0 deleted files.
- 0 unrelated modified application files.

## 4. Validation evidence

Browser measurements are recorded in `source/qa/pr458/pr458-browser-results.json`.

| Check | Result |
|---|---|
| Desktop viewport 1918×877: document/body scroll dimensions equal viewport | Pass |
| Mobile viewport 390×844: document/body scroll dimensions equal viewport | Pass |
| Outer login frame border radius | 0px |
| Login card border radius | 0px |
| Form control border radius | 6px |
| Desktop and mobile browser page errors | 0 |
| Frontend/backend `LoginPage.css` parity | Byte-identical |
| Frontend/backend `login.html` parity | Byte-identical |
| ZIP archive integrity | Pass |

Preview evidence:
- `source/qa/pr458/evidence/PR458-Login-Desktop-Preview.png`
- `source/qa/pr458/evidence/PR458-Login-Mobile-Preview.png`

## 5. Compatibility and limitations

The PR458 change is limited to login-page presentation and cache refresh. The PR457 authentication implementation and employee identifier selection logic are unchanged. This PR does not claim a new live PostgreSQL authentication test or a Maven build; neither is part of the PR458 source diff.

## 6. Release contents

This is the cumulative DLM Pharmacy source based on PR457 with the approved PR458 correction and its evidence included. Historical release reports and existing project files are retained.
