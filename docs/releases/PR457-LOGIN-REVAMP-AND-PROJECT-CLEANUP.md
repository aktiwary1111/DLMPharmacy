# PR457 — Login Page Revamp and Project Structure Cleanup

## Baseline and approval

- Baseline archive: `DLM-Pharmacy-PR456-Employee-Multiselect-Rendering-Correction.zip`.
- Approved UI reference: the user's centered login card design with a navy header, DLM Pharmacy logo/tagline, soft pharmacy background, identifier selector, password field, Remember Me, Forgot Password, teal Sign In button and Secure Access notice.
- PR457 is limited to the login experience, the identifier-selection contract required by that experience, and safe repository organization. No other application page is intentionally changed.

## Login UI implementation

The former two-column login page was replaced by the approved compact branded layout. The page uses its own `login.html`, `LoginPage.js` and `LoginPage.css`; it does not import shared application stylesheets or call another page's internals. The original `dlm-leaf-logo.png` is reused. A new non-text pharmacy background asset is included for the pale pharmacy shelves, medical cross, medicine bottle/mortar and teal wave composition.

The Employee ID / Mobile Number selector changes the identifier field label, placeholder, input mode and autocomplete hint. The form submits the existing `username` and `password` properties plus `loginIdentifierType` (`EMPLOYEE_ID` or `MOBILE`). The actual identifier value is entered in the separate field beneath the selector; the selector itself is not treated as the employee ID or phone number.

## Authentication compatibility

`AuthController` now validates the selected identifier type for employee aliases against `app_users.login_identifiers` before authentication. If an input matches an employee alias, the selected alias must be the one entered and must be enabled for that employee. Invalid selector values are rejected. Established non-employee Admin usernames and active Platform Super Admin usernames are checked first and retain their existing username authentication path.

`V2UserDetailsService` continues resolving the username/employee-ID/mobile alias into the same authenticated account; its comment now documents that the controller performs the selected-type authorization check first. No password hashing, session creation, role resolution, branch selection, password-change redirect or active-branch redirect logic was otherwise changed.

## Exact application source changes

| File | Added lines | Deleted lines | Notes |
|---|---:|---:|---|
| `frontend/login.html` | 66 | 42 | Approved centered login structure and Employee ID/Mobile selector |
| `frontend/LoginPage.js` | 110 | 74 | Identifier switching, request payload and retained login interactions |
| `frontend/LoginPage.css` | 54 | 12 | Full approved visual layout and responsive rules |
| `backend/src/main/resources/static/login.html` | 66 | 42 | Exact Spring static mirror |
| `backend/src/main/resources/static/LoginPage.js` | 110 | 74 | Exact Spring static mirror |
| `backend/src/main/resources/static/LoginPage.css` | 54 | 12 | Exact Spring static mirror |
| `backend/src/main/java/com/dlmpharmacy/auth/AuthController.java` | 59 | 2 | Selected identifier validation and request contract |
| `backend/src/main/java/com/dlmpharmacy/auth/V2UserDetailsService.java` | 3 | 2 | Clarified upstream selected-identifier validation comment |
| `README.md` | 20 | 72 | Removed stale duplicate roadmap/status content; replaced with current project entry guide |
| `PROJECT-STRUCTURE.md` | 23 | 12 | Documented current ownership, QA organization and cleanup policy |
| `.gitignore` | 19 | 0 | Added Python cache, browser test output, IDE and OS exclusions |
| **Total** | **584** | **344** | Counts are line-diff counts against PR456; identical frontend/static mirror changes are counted separately. |

## New files

- `frontend/login-pharmacy-bg.png` — generated decorative login background (source asset).
- `backend/src/main/resources/static/login-pharmacy-bg.png` — identical served copy.
- `qa/pr457/pr457-static-contract.py` — source, identifier-contract and mirror checks.
- `qa/pr457/run-browser-validation.py` — desktop/mobile Chromium validation using controlled in-page API fixtures.
- `qa/pr457/evidence/PR457-Login-Desktop.png` — full-page desktop browser evidence.
- `qa/pr457/evidence/PR457-Login-Mobile.png` — full-page mobile browser evidence.
- `qa/pr457/evidence/browser-results.json` — browser measurements and interaction results.
- `qa/pr457/logs/` — Node syntax, static-contract and browser-validation console logs.
- `docs/releases/PR457-LOGIN-REVAMP-AND-PROJECT-CLEANUP.md` — this report.

## Authentication request example

```json
{
  "username": "EMP-0001",
  "password": "<entered-password>",
  "loginIdentifierType": "EMPLOYEE_ID"
}
```

For mobile login, `loginIdentifierType` is `MOBILE` and `username` contains the registered mobile number. The server validates that the selected identifier is enabled in the employee's saved `login_identifiers` array. The actual password is never included in the release evidence.

## Project cleanup and structure changes

The archive had development screenshots, one-off scripts, test fixture HTML and logs at the project root, outside the documented `source/` project. These were moved into PR-owned QA folders or removed when byte-identical canonical evidence already existed there.

### 17 files moved into PR-owned QA folders

- `qa/pr454/tools/`: `doctor_compare.py`, `modify.py`.
- `qa/pr455/tools/`: `audit_pr455.py`, `implement_pr455.py`.
- `qa/pr455/fixtures/`: `product-test.html`.
- `qa/pr456/tools/`: `run_browser.py`, `validate.py`, `validate_final.py`.
- `qa/pr456/fixtures/`: `employee-test.html`.
- `qa/pr456/evidence/`: five viewport captures (`roles-480.png`, `roles-768.png`, `roles-1024.png`, `roles-1366.png`, `roles-1796.png`).
- `qa/pr456/logs/`: `browser-run.log`, `validation-final.log`, `validation-log.txt`.

### Removed duplicate or generated clutter

- Removed 17 duplicate root-level image, JSON and fixture copies after confirming identical canonical copies existed under `qa/pr452`, `qa/pr454`, `qa/pr455` or `qa/pr456`.
- Removed the generated Python bytecode file `backend/ocr/__pycache__/paddle_invoice_ocr.cpython-313.pyc`.
- The archive root is now clean; all project content is under the `source/` project directory.

### Deliberately retained

- Historical release reports, legacy guides, existing QA regressions, templates and project-specific scripts were retained for traceability and because historical documentation references them.
- `backend/src/main/resources/static/frontend/` was retained as a compatibility mirror; the reference audit found historical entry-point/release dependencies. It was not deleted simply because it overlaps the primary static folder.
- No production page modules, database migrations, SQL schemas, environment files, or unrelated assets were deleted.

## Validation results

| Check | Result |
|---|---|
| `node --check frontend/LoginPage.js` | PASS |
| PR457 static contract | PASS — 10/10 |
| Chromium browser interaction/layout checks | PASS — 23/23 |
| Desktop viewport 1600×900 | No horizontal overflow; full page captured |
| Responsive 1366×768, 1024×768, 768×1024, 390×844, 320×700 | No horizontal overflow; card fits |
| Identifier selector Employee ID | PASS — label and `EMPLOYEE_ID` request payload |
| Identifier selector Mobile Number | PASS — label, phone input mode and `MOBILE` request payload |
| Password visibility toggle | PASS |
| Successful-login redirect state | PASS in controlled browser fixture |
| Frontend/Spring static login assets | PASS — byte-identical HTML, JS, CSS, logo and background |
| Python QA script syntax | PASS |
| Cache cleanup | PASS — no `__pycache__` or `.pyc` remains |
| ZIP integrity | PASS — `unzip -t` reported no archive errors |

Browser tests used the actual page markup, CSS and JavaScript, with controlled in-page API fixtures. They validate UI behavior and request shape, not live authentication against PostgreSQL.

## Limitations / not claimed

- Maven is not installed in this execution environment, so Spring Boot compilation and JUnit execution were not run.
- No live PostgreSQL instance or configured employee/admin credentials were available; the selected-identifier authorization query was source-reviewed and statically checked but not integration-tested against a live database.
- Admin and Platform Super Admin compatibility was preserved in the source path and covered by static contract review, not a live sign-in test.
- The login background is a generated decorative asset, not a photograph of a specific pharmacy.

## Release boundary

PR457 changes the login page and the narrow authentication request validation needed to make the Employee ID/Mobile Number selector meaningful. Other modules and their page-owned JavaScript/CSS remain untouched. The ZIP should be treated as a source candidate with the above runtime limitations clearly retained in the release record.


## Package verification

- ZIP: `DLM-Pharmacy-PR457-Login-Revamp-Project-Cleanup.zip`
- Package size: approximately 12 MB.
- Archive integrity: passed.
