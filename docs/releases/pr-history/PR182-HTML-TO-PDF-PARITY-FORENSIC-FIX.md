# PR-182 — HTML-to-PDF Parity Forensic Fix

## Scope

Fix only the export renderer so that Print A4 / Save PDF, Download PDF, and PDF attachments use the approved semantic HTML Service Bill template as their layout source. The working Bill Details HTML View is preserved.

## Root cause

The HTML View used `billDocumentCss()` + `billDocumentContentHtml()`, while PDF/JPG output used a separate, hand-authored canvas layout with independent text metrics, row heights, and pagination. This duplicated layout logic, allowing the PDF to diverge from the HTML even when the View was correct. The previous runtime checks verified A4 geometry and file validity but did not prove visual parity with the production HTML.

The PDF path also called `dataUrlBytes()` without a definition in the active Billing.js source, so PDF generation could fail at runtime with a `ReferenceError` in builds where no unrelated global happened to provide it.

## Implementation

- `billCanvasPages()` now mounts the existing production HTML bill in an isolated, fixed-width Chromium iframe and uses the same `billDocumentCss()` and `billDocumentContentHtml()` functions as View.
- DOM element and text ranges supply the actual box coordinates, line wrapping, text alignment, borders, and table geometry. The canvas renderer paints those measured positions at 2x raster resolution.
- Pagination measures the rendered HTML and splits only between real service rows. The final page retains the amount-in-words line, all seven financial summary rows, signature area, and clinic footer. A row that cannot fit is rejected with an explicit error rather than silently cropped.
- A small export-only vertical fit adjustment (maximum 4%) is applied only when necessary to fit a complete page within the A4 content area; it does not alter the on-screen HTML View.
- `dataUrlBytes()` is restored directly before the PDF builder so JPEG bytes can be embedded into the PDF reliably.
- The frontend Billing.js and both Spring Boot static Billing.js copies are byte-identical. The script cache-buster is advanced to PR182. Billing.css and the HTML bill template/view functions are unchanged.

## Locked design requirements preserved

- Approved Option 30 Service Bill design and clinic branding.
- `Total (₹)` values left-aligned.
- All seven summary amounts start at the same horizontal position as the `Total (₹)` values.
- A4 landscape PDF dimensions.
- No changes to bill calculations, API contracts, database schema, or email/WhatsApp implementation.
- No changes to the visible HTML Bill Details layout or its CSS.

## Changed areas

- Billing PDF/JPG page renderer and PDF JPEG byte helper in all three synchronized Billing.js copies.
- Frontend and Spring Boot static index cache-busters only.
- Regression tests and PR-182 verification notes.

## Verification boundaries

Chromium headless runtime tests generate and inspect actual PDF bytes. A 7-item bill renders as one A4 landscape page; a 40-item bill renders as four A4 landscape pages. The final multipage page is raster-checked for lower-page summary/footer content. Responsive HTML View checks pass at 1365, 1024, 820, 620, and 390 CSS-pixel viewport widths.

Maven is not installed in this execution environment, so the Java build was not run. Email SMTP and WhatsApp device delivery were not live-tested; their implementation is outside this PR's scope. Run the application locally and test Print, Download, Email PDF, and WhatsApp PDF against the same bill before production deployment.
