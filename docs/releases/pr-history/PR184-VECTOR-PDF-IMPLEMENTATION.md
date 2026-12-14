# PR184 — Native Vector PDF Rendering

## Objective
Improve PDF clarity to match the working HTML Service Bill by removing the page-sized JPEG from the PDF export path. The visible HTML Bill View remains locked and unchanged.

## Implementation
- `billPdfFile()` posts the self-contained HTML generated from the existing approved bill template to `/api/v1/bill-pdf/render`.
- The new `BillPdfRenderController` uses Playwright for Java with the host's Chrome/Chromium executable to call Chromium's native `Page.pdf()` print engine.
- PDF-only print CSS is injected into the submitted export document. It sets A4 landscape, uses compact print-only vertical spacing so the seven-row fixture fits on one page, and retains natural pagination for longer bills.
- Print A4 / Save PDF, Download PDF, Email PDF, and WhatsApp PDF attachment generation all use the same `billPdfFile()` path.
- JPG output remains raster by design; this PR changes the PDF path only.
- The renderer accepts only the generated self-contained Service Bill HTML and rejects scripts, external resources, CSS imports, and over-sized payloads.
- `DLM_CHROME_PATH` can explicitly identify the Chrome/Chromium executable. Otherwise common Linux, Windows Chrome, and Windows Edge paths are checked.

## Locked areas
The following are byte-for-byte unchanged from PR183:
- `billDocumentCss()`
- `billDocumentContentHtml()`
- `showBillView()`
- `frontend/Billing/Billing.css`

The frontend source and both Spring Boot runtime `Billing.js` copies are byte-identical. No database, schema, billing calculation, email service, WhatsApp service, or unrelated UI changes were made.

## Verification
Run:

```bash
python qa/pr184-vector-pdf-source-regression.py
python qa/pr184-vector-pdf-regression.py
```

The Chromium fixture test verifies:
- `BILL00000022` with seven items fits on one A4 landscape page.
- All item rows, summary labels/amounts, signature label, and footer are selectable PDF text.
- The no-signature PDF fixture contains no raster page image and has font resources.
- A 40-item bill paginates to multiple pages and retains the final summary/footer.

## Verification limitations
- The Chromium renderer fixture was exercised in this environment and the output PDF was inspected.
- Maven was unavailable, so the Java project and the new Playwright dependency were not compiled here.
- The Java controller was not exercised as a live HTTP endpoint, and Print/Download/Email/WhatsApp were not run in the user's local application. Those are required local smoke tests before production use.
