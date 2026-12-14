# PR447 — Inventory Summary Cards and Register Layout Correction

**Baseline:** PR445 Inventory UI Polish source  
**Status:** User-approved; consolidated ZIP packaged and archive integrity verified.  
**Scope:** Inventory landing page only. No API, database, stock calculation, batch, purchase, or ledger behavior changed.

## User-approved behavior

- Four summary cards occupy equal full-width columns with no horizontal gutters, retain the four distinct professional colours, and align to the register's outer boundaries.
- The Batch stock register table uses the full available register width and stable proportional columns rather than equal-width compression.
- The Search, Expiry status, Clear filters, and Columns controls retain their existing 36px height and visual design.
- Column-filter popups close on an outside pointer interaction and on Escape.
- Every table header retains its full label through the existing hover/focus tooltip; no column is widened to display a long label.
- Existing responsive breakpoints remain in place; the cards switch to two columns at the existing 820px breakpoint.

## Files changed

| File | Added lines | Deleted lines | Purpose |
|---|---:|---:|---|
| `frontend/Inventory/Inventory.css` | 5 | 4 | Remove summary-card gutters, create contiguous equal cards, preserve the final right boundary, keep the card label readable, and explicitly bottom-pin pagination. |
| `frontend/Inventory/Inventory.js` | 4 | 3 | Use pointerdown for outside-filter dismissal and apply normalized proportional table-column widths. |
| `backend/src/main/resources/static/Inventory/Inventory.css` | 5 | 4 | Exact Spring Boot static-resource mirror of the frontend CSS. |
| `backend/src/main/resources/static/Inventory/Inventory.js` | 4 | 3 | Exact Spring Boot static-resource mirror of the frontend JS. |
| **Code total** | **18** | **14** | Two page-owned files, each mirrored byte-for-byte. |

New QA artifacts are included under `verification/pr447/`: the browser harness, 15-point static contract test, browser results, and validation screenshot. This release report is also new.

## Code changes

### 1. Original summary-card CSS rules edited directly

```css
.pharmacy-inventory .inventory-kpi-strip{
 box-sizing:border-box;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));flex:0 0 auto;
 gap:0;margin:0;padding:0 10px;min-width:0;width:100%;
}
.pharmacy-inventory .inventory-kpi{
 box-sizing:border-box;display:flex;align-items:center;gap:9px;min-width:0;height:48px;min-height:48px;
 padding:0 14px;border:1px solid #d5e2ef;border-left-width:3px;border-right:0;border-radius:0;background:#fff;box-shadow:none;
}
```

The four existing background colours remain unchanged. The last card receives its right border so the complete strip has a clean outer boundary. Card height remains 48px.

### 2. Filter dismissal corrected in the existing Inventory.js handler

```javascript
const close=()=>{if(pop.isConnected)pop.remove();document.removeEventListener('pointerdown',dismissOutside,true);document.removeEventListener('keydown',dismissEscape,true);if(activeFilterClose===close)activeFilterClose=null};
document.addEventListener('pointerdown',dismissOutside,true);
document.addEventListener('keydown',dismissEscape,true);
```

The duplicate click listener was removed. Existing Escape handling remains intact.

### 3. Proportional table columns added to the existing row renderer

```javascript
const widths={sku:8,medicine_name:13,generic_name:13,batch_number:9,expiry_date:9,purchase_rate:11,mrp:8,saleable_quantity:12,reorder_level:10,__details:7};
const totalWidth=defs.reduce((sum,[k])=>sum+(widths[k]||10),0);
```

The renderer writes a `<colgroup>` using normalized percentages. The widths remain proportional when the user hides columns, and the table remains `width:100%` with `table-layout:fixed`.

### 4. Pagination explicitly anchored to the bottom of the register

The original `.landing-pagination` rule now uses `margin:auto 0 0` instead of `margin:0`. This makes the pagination row consume any remaining vertical space above it and keeps its lower edge directly above the application footer. The table working area remains the flexible region above pagination, and the existing `sizeRows()` calculation continues to divide the usable table height (minus the header) by the selected page size.

## Corrected full-shell validation results

The earlier PR447 browser screenshot used a reduced test shell and did not include the actual application workspace and footer dimensions. That harness was insufficient to validate pagination pinning. It is superseded by the full-shell test below; the earlier result must not be used as pagination evidence.

- Chromium/Playwright test embeds the actual `ApplicationCore.css`, `Pharmacy.css`, `core/ApplicationShell.css`, `Inventory.css`, and actual page-owned `Inventory.js` into a full-height DLM shell with the application footer.
- Pagination/footer alignment and row-height formula: **12/12 combinations passed** across four viewport sizes (1774×889, 1366×768, 1024×768, 768×1024) and page sizes 10, 15, and 20.
- Pagination bottom edge is consistently **1px above the footer top** at all 12 combinations.
- At 1774×889, the row heights measured **61.50px (10 rows), 41.00px (15 rows), and 30.75px (20 rows)**. The computed expected heights were 61.51px, 41.01px, and 30.76px respectively; each passed within 1.5px tolerance.
- At 1366×768, row heights measured 50.61px, 33.73px, and 25.30px for 10, 15, and 20 rows respectively; all passed the same formula.
- At 1024×768 and 768×1024, all three page sizes also passed the row-height calculation and pagination remained pinned.
- Empty-state check: pagination remains 1px above the footer and no synthetic blank table rows or unused-space divider lines are inserted.
- Static UI contract test: **18/18 checks passed**.
- `node --check frontend/Inventory/Inventory.js`: passed.
- Frontend/backend Inventory.js and Inventory.css copies: byte-identical.
- Filter popup open, outside-pointer dismissal, and Escape dismissal remain exercised in Chromium using the actual Inventory.js handler.
- Control heights remain Search 36px, Expiry status 36px, Clear filters 36px, Columns 36px.

The browser test uses fixture responses for the two inventory read APIs; no live backend/database write was needed because this PR changes only presentation and client-side popup behavior. The screenshot and measured results are stored in `verification/pr447/full-shell/`.

## Architecture and CSS-rule compliance

- Read the complete original `frontend/Inventory/Inventory.css` before editing.
- Modified the original `.inventory-kpi-strip`, `.inventory-kpi`, and `.inventory-kpi-label` declarations directly; no corrective CSS block was appended.
- No other page's JavaScript or CSS is referenced or modified.
- Inventory remains page-owned through `frontend/Inventory/Inventory.js` and `frontend/Inventory/Inventory.css`.
- Backend static copies are exact byte-for-byte mirrors of the frontend page resources.
- No database migration, API contract, stock logic, or data was changed.

## Approval gate

## Packaging and approval

The user approved PR447 after reviewing the cumulative implementation and corrected full-shell pagination validation. The consolidated archive is `DLM-Pharmacy-PR447-Inventory-Summary-Register-Layout.zip`. Archive integrity was checked with `unzip -t`; all entries passed. The ZIP contains the complete consolidated project source under `source/`, including the release report and browser-validation evidence.
