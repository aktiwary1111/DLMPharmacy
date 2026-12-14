# PR455 — Employee Access Layout & Add Product Action Visibility Fix

## Baseline and approval
- Approved base archive: `DLM-Pharmacy-PR454-Opening-Blocked-Stock-Form-Visual-Parity.zip`.
- User approved the full-page previews, then separately approved the PR455 proposal before implementation.
- Scope: Register Employee Login Account & Branch Access layout/multiselect presentation, and Add Product Cancel/Save Product action visibility.

## Application source files modified
Exactly six existing application source files were modified:
1. `source/frontend/Employees/Employees.js`
2. `source/frontend/Employees/Employees.css`
3. `source/backend/src/main/resources/static/Employees/Employees.js`
4. `source/backend/src/main/resources/static/Employees/Employees.css`
5. `source/frontend/AddProduct.css`
6. `source/backend/src/main/resources/static/AddProduct.css`

`AddProduct.js` was not modified. Its existing Cancel and Save Product controls and handlers were retained.

## Code-level changes

### Register Employee
- Replaced the generic access section grid with a page-owned `.employee-access-grid`.
- First row: Employee ID, Temporary Password, Password actions (Generate Password and Show/Hide).
- Second row: Roles, Authorized Branches, Default Branch.
- Edit-only login metadata (Login Username, Login Account Status, Last Login) stays in a separate equal-column row.
- Removed the legacy `pharmacy-roles` styling hook from the page's Roles control; no dependency on Register Customer or Register Doctor was added.
- Matched Employee ID, password, role selector summary, branch selector summary and default-branch control to the application page control height (28px in the active shell). Password action buttons retain the shell's 24px action-button height.
- Kept Employee ID read-only and preserved the existing automatically generated temporary password flow.
- Retained searchable checkbox multi-selects for roles and branches. Selected labels remain comma-separated; the summary controls use single-line ellipsis, `title` hover text and `aria-label` with the complete selected value.
- Existing selected role codes, branch IDs, default branch validation and API submission logic remain unchanged.

### Add Product
- Removed the inherited `bottom:-12px` offset from the original `.ap-actions` declaration. This offset moved the action row below its reserved grid row and caused the footer to cover the bottom of the buttons.
- Kept the page as a fixed-height three-row grid (header, independently scrolling form, action row).
- Replaced the mobile auto-height/visible-overflow/sticky-action behaviour with the same contained grid, an independently scrollable `.ap-scroll`, and a non-sticky action row in grid row 3.
- Cancel and Save Product remain in the existing form action row; no JS or save/cancel handler was changed.

## Exact line diff against PR454
| File | Added | Deleted |
|---|---:|---:|
| `frontend/Employees/Employees.js` | 4 | 4 |
| `frontend/Employees/Employees.css` | 18 | 13 |
| `backend/.../Employees/Employees.js` | 4 | 4 |
| `backend/.../Employees/Employees.css` | 18 | 13 |
| `frontend/AddProduct.css` | 4 | 4 |
| `backend/.../AddProduct.css` | 4 | 4 |
| **Total** | **52** | **42** |

No other existing file in the PR454 archive changed. PR455 adds its release report and QA evidence under `source/docs/releases/` and `source/qa/pr455/`.

## Browser validation
Chromium ran the actual page-owned Employee and Add Product JavaScript/CSS with the shared application styles and the same outer shell structure. API calls were stubbed with fixture responses; this is a browser layout/interaction validation, not a live backend run.

- Register Employee create mode: 5/5 viewport checks passed at 1796×829, 1366×768, 1024×768, 768×1024 and 480×900.
- Register Employee edit mode: 1/1 check passed at 1366×768. The additional login metadata row and existing-account password action note rendered; existing role, branch and default branch values hydrated.
- Add Product: 6/6 viewport checks passed at 1796×829, 1366×768, 1024×768, 768×1024, 480×900 and 480×600.
- Browser runtime errors: 0.
- Employee checks confirmed three first-row columns; three second-row columns; standard 28px input/summary controls; generated password present; comma-separated role and branch selections; branch summary ellipsis at constrained width; full selected values retained in the title tooltip; no horizontal document overflow.
- Add Product checks confirmed both Cancel and Save Product buttons remain fully above the footer; the action row occupies the reserved grid row; the form content scrolls independently; no horizontal document overflow.

## Static and source validation
- Static contract: 22/22 passed.
- `node --check frontend/Employees/Employees.js`: passed.
- `node --check frontend/AddProduct.js`: passed.
- Frontend/backend Employee JS parity: passed.
- Frontend/backend Employee CSS parity: passed.
- Frontend/backend Add Product CSS parity: passed.
- Add Product JS unchanged from PR454 in both frontend and backend copies.
- Source change audit: exactly the six approved application files above.

## Evidence included
- Full-page Register Employee desktop/mobile screenshots.
- Full-page Add Product desktop/mobile screenshots.
- Browser metrics JSON, browser harness HTML files, validation runner and static contract.

## Limitations
- No live Spring Boot server, authenticated browser session, or PostgreSQL persistence test was run in this environment.
- Employee API payload and Add Product save/cancel logic were not changed; the browser tests used controlled fixture API responses.
- The browser screenshots are Chromium renders using the real page JS/CSS and shared styles in a reconstructed shell, not screenshots captured from the user's running server.
