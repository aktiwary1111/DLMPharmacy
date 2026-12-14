# PR376 – Inventory registration root-cause correction

## Root cause
`inventory` is declared inside the Inventory.js IIFE, but the module export was placed after the IIFE closed. The outside assignment referenced the out-of-scope identifier `inventory`, throwing a ReferenceError before `window.DLMInventory.openLanding` could be registered. This explains the route failure.

## Correction
Moved `window.DLMInventory.openLanding = inventory` inside the IIFE, after the function declaration and before the closure. Synchronized all three Inventory.js copies and both index/router resource trees.

## Verification
Node syntax checks and static export-scope assertions passed; all deployed Inventory.js copies are byte-identical. ZIP integrity passed. Live browser/API/database verification remains outstanding.
