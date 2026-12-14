# PR375 – Stock menu grouping

## Change
All stock-control destinations are grouped under one top-level **Stock** menu with a dropdown submenu:
- Inventory
- Opening Stock
- Blocked Stock
- Stock Alerts

The active stock page keeps the Stock parent highlighted and the submenu open. Existing route keys and page entry points are unchanged. Purchases and Purchase Returns remain under Purchases; Billing remains independent.

## Synchronisation
The authoritative frontend ApplicationRouter.js is copied byte-for-byte to both Spring Boot static router locations. Navigation CSS changes are mirrored in frontend and backend static resources.

## Verification
Source-level route/menu contract, JavaScript syntax and archive integrity checks are run for this package. Live browser and backend end-to-end checks are not claimed.
