# PR339 — Medicine Master Module Isolation

## Changes
- Removed the legacy inline `medicineRows`, `medicineForm`, and `pharmacyProductForm` implementation from `Pharmacy.js`.
- Extracted Medicine Master list, editor, API access, validation, rendering and event handlers into `MedicineMaster.js`.
- Extracted Medicine Master-only editor/list styles into `MedicineMaster.css`; removed those rules from `Pharmacy.css`.
- `Pharmacy.js` now delegates the Medicine Master route to `window.DLMMedicineMaster.open()`; it does not call another page's form code.
- `MasterLanding.js` now owns only the Customer landing page and no longer intercepts the Medicine Master route or calls a removed medicine-form global.
- The Medicine Master module owns its API helper and toast rendering; it does not call `DLMPageShell`, another page module, or a global form function.
- Added matching frontend source copies.

## Architecture boundary
Medicine Master is now page-isolated. The application still has a central `Pharmacy.js` navigation/router and other pharmacy pages remain in that file; this PR does **not** claim that every other page has already been extracted. The next architectural step is to migrate each remaining page to its own `<Page>.js` and `<Page>.css` module behind the central router, preserving each page's existing APIs and workflows.

## Verification
Syntax, static-route wiring, absence of the old form symbols, asset parity, and ZIP integrity were checked. Live backend/database save workflows require the user's running application and database and are not represented as passed here.
