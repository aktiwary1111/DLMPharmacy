# PR376 – Stock navigation, Inventory routing and Operations page isolation

## User-reported defects addressed
- Inventory navigation could fail with an undefined `openLanding` module reference.
- Stock submenu was forced open whenever a Stock route was active.
- Opening Stock and Blocked Stock used a combined InventoryOperations JS/CSS module and displayed an inconsistent INVENTORY CONTROL eyebrow/subtitle.

## Changes
- Inventory route now checks module registration and reports a useful load error rather than dereferencing an undefined global.
- Inventory module explicitly initialises and registers `window.DLMInventory.openLanding`.
- Cache-busting versions updated for Inventory and ApplicationRouter.
- Stock dropdown no longer receives the `open` attribute from active route rendering. The parent remains highlighted; the submenu closes after a child selection.
- Opening Stock and Blocked Stock now each own a dedicated JS and CSS file:
  - `OpeningStock/OpeningStock.js` + `OpeningStock/OpeningStock.css`
  - `BlockedStock/BlockedStock.js` + `BlockedStock/BlockedStock.css`
- Each page module owns its own API helper, escaping, page rendering, forms and event handlers. Neither calls the other page's functions.
- Both pages use the compact page header, KPI cards, panels and table visual language aligned to Stock Alerts.
- Removed the combined `InventoryOperations` JS/CSS assets and script references.
- Frontend and Spring Boot static resource copies synchronised.

## Verification
- Node syntax check: all 61 frontend JavaScript files passed.
- Frontend/backend parity checked for changed JS, CSS and index assets.
- Navigation route and submenu source contracts checked.
- ZIP integrity checked after packaging.

## Not run
- Live browser interaction and visual regression test.
- Full Maven build, PostgreSQL migration execution, and live API end-to-end tests.
