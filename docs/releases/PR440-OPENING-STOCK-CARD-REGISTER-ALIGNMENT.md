# DLM Pharmacy – PR440 Opening Stock Card/Register Alignment

## Scope

Approved implementation of the Opening Stock preview. This release is limited to the Opening Stock page-owned stylesheet and its Spring Boot static-resource mirror. No JavaScript, API, database, schema, business workflow, or shared application stylesheet changes are included.

## Implemented layout

- Page heading remains bold at 18px; the page-header row is fixed at 36px.
- The three summary cards are reduced to 44px high and share a 20px horizontal inset with the register panel.
- The register panel uses the same 20px horizontal inset, so the summary-card group and register content occupy the same available width.
- The register toolbar is 34px high, removing the previous extra vertical space before the table header.
- Search, Clear filters, and Columns controls remain in the register toolbar and retain their existing behavior.
- The table remains full-width within the register content area, with fixed layout and a 760px minimum width for narrow viewports; its six columns and their existing filter/sort behavior are unchanged.
- The empty-state workspace remains white through the pagination row.
- Existing responsive rules remain in place for narrow screens.

## Forensic change audit

Compared with PR437, exactly two existing files changed:

1. `frontend/OpeningStock/OpeningStock.css`
2. `backend/src/main/resources/static/OpeningStock/OpeningStock.css`

The frontend and backend CSS copies are byte-for-byte identical. No JavaScript or page files were deleted: the Opening Stock HTML route references the page JavaScript and stylesheet, so removing either would break the page. No unreferenced Opening Stock page file was identified for safe deletion in this scoped change.

The stylesheet was edited in its existing page-owned rules; no appended corrective override block and no `!important` declarations were introduced. Existing mobile media queries are retained as responsive behavior, not desktop corrective overrides.

## Verification

- CSS parsed with `tinycss2`: passed; no parser error tokens.
- CSS brace balance: passed.
- Frontend/backend Opening Stock CSS parity: passed.
- `!important` scan in Opening Stock CSS: zero occurrences.
- JavaScript diff against PR437: no changes.
- ZIP integrity (`unzip -t`): passed.
- Visual preview: `OpeningStock-PR440-Preview.png` (generated before approval and used as the approved target).

## Limitations

This environment did not run the application against a live PostgreSQL database or perform an authenticated end-to-end browser session. This release changes only page styling; no database behavior is affected.

## Change counts

Relative to PR437:

- Modified files: 2
- Added files: 1 (this release report)
- Deleted files: 0
- JavaScript changes: 0
- API/database changes: 0

The stylesheet files are mirrored copies, so the same CSS change is intentionally present in both frontend and backend static resources.
