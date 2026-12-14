# PR-270 — Patients Column Filter Counts and Multi-select

- Replaced clickable column-label styling with separate filter icons; sorting remains independent.
- Added active-selection count badges for categorical filters.
- Added multi-select checkbox options for Gender, Status, and Blood Group; Male + Female produces a badge count of 2.
- Extended the patient-list API to support multi-value gender, status, and blood-group filters.
- Left-aligned patient values and vertically centered cells; patient names remain regular weight.
- Preserved two-character type-ahead, pinned pagination, and ApplicationLayout.css.
- Updated the Universal UI Rules Manual. Maven/live-browser regression not run in this environment.
