# PR-259 Release Notes

## Universal pagination Rows dropdown
- Standardized pagination page-size selectors to 68px width (maximum 72px) and 28px height.
- Applied via `frontend/ApplicationLayout.css` so the rule is shared across paginated pages rather than duplicated in page stylesheets.
- Updated the stylesheet cache version in `frontend/index.html`.
- Mirrored the changes into Spring Boot runtime assets under `backend/src/main/resources/static/`.

## Validation limitation
Source/runtime parity and archive integrity were checked. Live browser testing at the required zoom levels and a Maven build remain outstanding.
