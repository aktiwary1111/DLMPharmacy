# PR-260 Release Notes

## Universal Rows dropdown sizing
- Reduced the shared Rows/page-size dropdown from 68px × 28px to **56px × 24px**.
- Set width, min-width, max-width, height, min-height and max-height explicitly; use `border-box`, compact padding and a fixed flex basis to prevent flex growth.
- Applied the shared rule in `frontend/ApplicationLayout.css` and synchronized the Spring Boot runtime copy.
- Updated the shared stylesheet cache identifier to `pr260-rows-dropdown-20261014`.
- Pagination logic, page-size options and page navigation are unchanged.
- `Booking.js` and `Booking.css` remain unchanged.

## Validation limitation
Syntax, source/runtime parity and archive integrity checks are documented in `PR-260-IMPLEMENTATION-REPORT.md`. Maven build and live browser/zoom regression testing were not performed.
