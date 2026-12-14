# PR311 – Employee and Doctor actions

- Renamed the Administration navigation item `Staff Master` to `Employee` and `Doctor Master` to `Doctor`.
- Renamed the corresponding landing-page headings and list titles.
- Added View and Edit actions to Employee and Doctor list rows while retaining Activate/Deactivate.
- Added a read-only record details dialog.
- Added edit-mode form prepopulation and PUT update endpoints for staff and doctors.
- Kept the existing registration workflows and page layout.

Validation performed: `node --check` on `Pharmacy.js` and ZIP integrity check. Java/Maven integration and live database/browser tests remain to be run in the project environment.
