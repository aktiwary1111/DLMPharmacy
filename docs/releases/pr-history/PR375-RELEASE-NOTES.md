# DLM Pharmacy PR375 — Inventory Operations

Built on the supplied PR374 archive. Adds the dedicated Opening Stock and Blocked Stock workflows, persistent batch-level data, audit records, stock-ledger movements and billing availability enforcement. Existing DLM Pharmacy shell, colour language and compact table conventions are retained.

See `PR375-INVENTORY-OPERATIONS-OPENING-BLOCKED-STOCK.md` for transaction rules, schema details and verification limits. Apply the idempotent `backend/src/main/resources/db/schema.sql` on deployment (or the standalone `backend/src/main/resources/db/pr375-inventory-operations.sql` if the environment uses versioned migrations).
