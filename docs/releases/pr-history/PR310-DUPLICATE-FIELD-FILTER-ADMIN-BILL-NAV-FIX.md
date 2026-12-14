# PR310 — Duplicate field feedback, filter icon and Pharmacy navigation

## Scope
DLM Pharmacy PR309 v24 remains the baseline. This change is limited to Pharmacy master duplicate feedback, Staff/Doctor filters, and Pharmacy navigation.

## Duplicate feedback
- Customer duplicates identify the exact composite fields matched: Full Name (or Business Name), Mobile Number, and Email when supplied; without an email, the message names Full Name/Business Name and Mobile Number.
- Staff duplicates identify Full Name, Mobile Number and Email when supplied, or Full Name and Mobile Number when email is blank.
- Doctor duplicates identify Full Name, Mobile Number and Email when supplied, or Full Name and Mobile Number when email is blank.
- Employee ID and Medical Registration Number uniqueness are pre-checked and return field-specific messages before PostgreSQL's unique constraint can produce a generic conflict.
- Existing active-record matching semantics are retained for the composite identity checks.

## Filter icon
- Updated the Pharmacy Staff/Doctor column filter SVG path and sizing/hover styling.
- Kept filter popup, apply/clear, sorting, export, columns and pagination behaviour unchanged.

## Navigation
- Added the missing Doctor Master page loader. Previously the Administration > Doctor Master route referenced `doctorMaster` without defining it, causing a runtime ReferenceError.
- Pharmacy navigation now uses one delegated click handler so navigation remains wired after menu re-renders.
- Added `bill` as an alias for the existing `billing` route.
- Billing/Administration navigation errors now render an actionable retry panel rather than failing silently with only a toast.
- Administration dropdown layering is explicitly raised above the workspace.

## Important billing limitation
The Billing navigation opens the existing Pharmacy bill-entry screen. The existing Save Bill handler still intentionally does not post an invoice because batch inventory and stock-linked billing APIs are not implemented in this baseline. This change does not fabricate invoice persistence or stock deductions.

## Validation
- `node --check frontend/Pharmacy.js` passed.
- Frontend and Spring static Pharmacy JS/CSS copies synchronized.
- Java/Maven compilation and live PostgreSQL/browser end-to-end validation remain to be run in an environment with the required build/runtime dependencies.
