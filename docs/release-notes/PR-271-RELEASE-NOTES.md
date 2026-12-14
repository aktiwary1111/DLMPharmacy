# PR-271 — Patients Dynamic Column Widths and Outer Alignment

- Replaced static grid-template width strings with visible-column-aware preferred weights and label-length weighting.
- Prevented filter icons from flex-growing and squeezing column labels.
- Added explicit Patients-owned left/right frame boundaries and aligned the page header, list, table, and pinned pager to the same border-box.
- Removed the forced empty scrollbar gutter and obsolete center-alignment declarations that conflicted with the approved record alignment.
- Kept pagination pinning, filter interactions, categorical selection counts, two-character type-ahead, sorting, and column visibility behavior intact.
- Updated the Patients asset cache keys and synchronized frontend assets with Spring Boot static copies.
- No changes to `ApplicationLayout.css`.
- Validation: JavaScript syntax and frontend/runtime parity passed. Maven and live-browser visual tests were unavailable in this environment.
