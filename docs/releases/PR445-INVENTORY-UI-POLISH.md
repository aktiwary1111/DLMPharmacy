# DLM Pharmacy — PR445 Inventory UI Polish Proposal

**Status:** Approved; corrected implementation and browser-fixture validation complete.  
**Scope:** Inventory landing page only. The approved scope is retained; the unused-space border defect was corrected before packaging.

## Requirements covered

1. Four summary cards use distinct professional colours (blue, green, amber and red).
2. A column-filter popup closes on outside click and Escape; opening another column filter replaces the previous popup; Apply/Clear closes it.
3. All ten column labels expose their complete names on hover/focus without widening the table.
4. Unnecessary vertical whitespace around the search, expiry selector, Clear filters and Columns toolbar was removed; the controls remain compact and aligned.
5. Record row height follows the agreed rule:

   `row height = (available table working height − table header height) ÷ selected page size`

   Page sizes 10, 15 and 20 are supported. Only actual data rows are rendered. Unused working space remains plain white, with no placeholder rows or horizontal borders.

## Impacted files and exact line counts

Counts are relative to the PR443 source baseline. Frontend and backend static copies are identical.

| File | Added | Deleted | Purpose |
|---|---:|---:|---|
| `frontend/Inventory/Inventory.css` | 32 | 22 | Summary cards, compact toolbar, hover labels, responsive controls; table height changed to natural content height |
| `frontend/Inventory/Inventory.js` | 15 | 8 | Filter dismissal, accessible full labels, data-only rows and pagination-driven row-height calculation |
| `backend/src/main/resources/static/Inventory/Inventory.css` | 32 | 22 | Exact mirror of frontend Inventory CSS |
| `backend/src/main/resources/static/Inventory/Inventory.js` | 15 | 8 | Exact mirror of frontend Inventory JS |
| **Total** | **94** | **60** | |

Only these four files are changed. Customer, Doctor and Employee source files are not modified.

## Key code changes

### 1. Pagination-driven row height — `Inventory.js`

**Before**

```javascript
const available=Math.max(0,w.getBoundingClientRect().height-headerHeight),rh=available/Math.max(1,pageSize);
```

**After**

```javascript
const headerHeight=w.querySelector('thead')?.getBoundingClientRect().height||0,
 available=Math.max(0,w.getBoundingClientRect().height-headerHeight),
 rh=available/Math.max(1,pageSize);
```

The previous 34px minimum was removed because it prevented the selected page size from determining the row height. Only actual data rows are rendered. The table itself uses natural content height (`height:auto`), so the remaining working area stays plain white and has no filler-row borders.

### 2. Row content fits the calculated height — `Inventory.css`

**Before**

```css
padding:5px 8px;
line-height:1.25;
```

**After**

```css
padding:1px 8px;
line-height:1;
```

The View product button height is now constrained by the calculated row height rather than forcing a fixed 26px minimum:

```css
height:clamp(12px,calc(var(--inventory-row-height,34px) - 5px),25px);
min-height:12px;
```

### 3. Unused working space — `Inventory.js` and `Inventory.css`

**Removed:** the generated `inventory-empty-row` filler rows.

**Updated original table rule:**

```css
.pharmacy-inventory .inventory-table{width:100%;height:auto;min-width:0;table-layout:fixed;border-collapse:collapse}
```

Only actual records receive row borders. The table does not stretch its body to fill the available area; unused space remains blank white.

### 4. Existing approved PR445 UI behaviours retained

- KPI card backgrounds and accent borders are defined in their original card rules.
- The existing filter close handler now safely handles pointer targets and Escape.
- Every column label has a full-name title/accessible label and hover/focus tooltip.
- Toolbar spacing is corrected in the original `.panel-head`, filter-row and column-tools declarations.
- No corrective CSS block was appended. Original declarations were edited in place.

## Validation evidence

### Row-height measurements (Chromium, 1918 × 876 viewport)

| Selected page size | Available working height | Expected row height | Measured row height | Rendered slots |
|---:|---:|---:|---:|---:|
| 10 | 603.39 px | 60.34 px | 60.33 px | 1 actual record row in the filtered test |
| 15 | 603.39 px | 40.23 px | 40.22 px | 1 actual record row in the filtered test |
| 20 | 603.39 px | 30.17 px | 30.16 px | 1 actual record row in the filtered test |

Difference between expected and measured row height is less than 0.02px in these checks.

### Other UI checks

- Four summary cards have four distinct computed background colours — passed.
- All ten column labels expose their complete label on hover/focus — passed.
- Filter opens, closes on outside click, closes on Escape, replaces an existing popup, and closes on Apply/Clear — passed.
- Toolbar controls are 36px high and aligned within a 38px toolbar row — passed.
- No filler rows are rendered; a filtered single-record result produces one bordered row only, with the remaining table area plain white — passed.
- No horizontal document overflow at 1440px, 1024px, 768px and 390px viewport widths — passed.
- Customer, Doctor and Employee landing-page smoke navigation in the browser harness — passed.
- JavaScript `node --check` — passed.
- Frontend/backend Inventory CSS and JS byte-for-byte parity — passed.
- Browser console errors in the test run — none.

### Testing boundary / remaining limitation

The local HTTP server returns the actual frontend files successfully, but Chromium navigation to `localhost`/`127.0.0.1` is blocked by the runtime browser policy (`ERR_BLOCKED_BY_ADMINISTRATOR`). The screenshots and interaction checks therefore use Chromium with the actual application shell and Inventory source embedded, with controlled API fixture responses. This verifies the page code and UI behaviour, but it is **not** a live browser session against the running HTTP server, and PostgreSQL/API integration was not tested. No database data was changed.

## Approval gate

The implementation and test evidence are ready for review. The PR445 ZIP is packaged after the approved scope and the unused-space correction. The archive was checked for ZIP integrity.
