# PR185 — A4 Vector PDF Footer Positioning

## Scope

This iteration changes only the PDF-only print CSS in `Billing.js` and its matching cache-buster. It preserves the approved A4 landscape design, native vector text, financial calculations, bill content, and existing item-row pagination behavior. The working HTML Bill Details view and `Billing.css` are unchanged.

## Implementation

- A4 landscape print area reserves a 20 mm bottom margin for the recurring footer.
- `.bill-bottom-brand` is fixed to the bottom area of each printed page, with 8 mm bottom padding to provide the intended clearance below the Hindi tagline.
- `Get Well Soon` and the tagline remain centered; the horizontal rule and existing typography are preserved.
- Source and both Spring Boot static JavaScript copies are byte-identical.
- Frontend and runtime index cache-busters use `pr185-a4-footer-clearance`.

## Verification

- JavaScript syntax checks passed.
- PR184 source regression checks passed after updating the expected cache-buster.
- Seven-item vector PDF fixture remains one A4 landscape page.
- Key bill content remains selectable vector text; no raster page image is embedded when no signature image is configured.
- 40-item fixture paginates to three pages and retains final summary and footer text.
- Maven build and live backend endpoint remain unverified in this environment.

## Important limitation

The fixture confirms page count and presence of footer text, but does not measure the exact physical distance between the tagline and paper edge for every printer driver. Verify the generated PDF at 100% in a PDF viewer and on the target printer before production use.
