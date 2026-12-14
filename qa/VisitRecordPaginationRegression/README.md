# Visit Record Pagination / Zoom Regression

This harness validates the locked Visit Record contract without changing production filters or column definitions.

## Acceptance matrix

- 100%: 10 / 15 / 20 rows must fit with no visible vertical scrollbar caused by pagination selection.
- 110%: 10 / 15 / 20 must fit when the equal-height geometry is physically possible.
- 125%: 10 / 15 / 20 must fit when physically possible; genuine insufficient viewport height may enable the record/main scrollbar.
- Pagination must never overlap the last rendered record or the application footer.
- All displayed rows must have equal rendered heights in fit mode.
- Column widths must remain stable across 10 / 15 / 20.
- The table body must never become an independent scrollbar owner.

The regression script uses Chromium via Playwright and also includes a deliberately tight 125% viewport case to prove that genuine overflow produces a visible scrollbar without pagination overlap.
