# PR375 — Opening Stock and Blocked Stock

## Scope
- Adds a dedicated Opening Stock register and draft/review/post workflow.
- Adds a dedicated Blocked Stock register with quantity-level block, partial release and disposal actions.
- Opening balances create batch records and `OPENING_BALANCE` stock-ledger movements; they do not create purchase invoices, supplier payables or goods receipts.
- Block/release does not change physical on-hand quantity. Disposal reduces physical quantity and records an immutable stock-ledger movement.
- FEFO billing now subtracts active blocked quantities from each batch's saleable balance while preserving the physical batch balance.
- Inventory batch response exposes `blocked_quantity` and `saleable_quantity` for product detail calculations.

## Database
`backend/src/main/resources/db/schema.sql` contains an idempotent additive PR375 extension. The standalone copy is `backend/src/main/resources/db/pr375-inventory-operations.sql` for deployments that apply versioned migrations separately. It creates `pharmacy_opening_stock_entries`, `pharmacy_opening_stock_lines`, and `pharmacy_stock_blocks`, plus batch rack/shelf metadata.

## Workflow rules
1. Opening stock is entered batch-wise. Multiple batches for the same product are allowed.
2. Expired stock can be recorded as an opening balance for reconciliation; expiry rules continue to exclude it from billing.
3. Posting is transactional and cannot be repeated. Posted entries are immutable; corrections must use stock adjustments.
4. Block quantity cannot exceed current physical quantity minus active blocked quantity.
5. Release restores saleable quantity without increasing physical quantity.
6. Disposal decreases physical quantity and writes a `BLOCKED_DISPOSAL` ledger movement.
7. Active block quantity is `quantity_blocked - quantity_released - quantity_disposed`.
8. Existing full-batch recalled/quarantined flags continue to exclude those batches from billing.

## UI / architecture
- New independent module files: `frontend/InventoryOperations/InventoryOperations.js` and `.css`.
- Routes: `openingStock` and `blockedStock`, linked from the existing DLM Pharmacy navigation.
- Existing Inventory page remains independently owned; its existing module is exported through `window.DLMInventory` for the existing router.
- Frontend assets are copied byte-for-byte to Spring Boot static resources.

## Verification status
Static JavaScript syntax checks, static route/schema contracts and frontend/backend asset parity are performed for this archive. Full Maven build, live PostgreSQL migration, API integration, browser interaction and concurrent transaction tests require the deployment runtime and database and are not claimed as passed here.
