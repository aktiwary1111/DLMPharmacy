# PR336 — Medicine Master Dropdown Improvements

Based on PR335. This release converts fields with controlled vocabularies into dropdowns while retaining free-text inputs for values that vary by product or manufacturer.

## Dropdown fields
- Product category and product type (already dropdowns; retained)
- Medicine sub-category (loaded from configured categories; retained)
- Dosage form (retained)
- Route of administration (new dropdown)
- Purchase unit and base stock unit (new dropdowns)
- GST treatment (retained)
- GST rate (new dropdown: 0%, 5%, 12%, 18%, 28%)
- Drug schedule (new dropdown: OTC, G, H, H1, X, C, C1, NDPS, Not Applicable, Other)
- Storage condition (retained)

## Kept as free text / numeric fields intentionally
Product name, SKU, generic/salt, brand, manufacturer, marketer, strength, concentration, composition, pack description, material, size, capacity, volume, barcode/GTIN, HSN, licence details, image URL, stock thresholds, description and notes. These values are not safely constrained to a short universal list.

Existing values are preserved as selectable options when editing older records, even if they are not in the current standard option list. The backend payload field names are unchanged.

## Validation
- `node --check` passed for Pharmacy.js.
- Static cache-busting token updated to PR336 in both backend and frontend index.html copies.
- Maven, PostgreSQL migration, browser interaction and end-to-end tests were not run in this environment.
