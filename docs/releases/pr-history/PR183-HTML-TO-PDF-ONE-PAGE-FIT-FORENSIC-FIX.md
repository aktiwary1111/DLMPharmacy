PR183 — HTML-to-PDF One-Page Fit Forensic Fix
================================================

Problem reproduced
------------------
The supplied BILL00000022 PDF showed a seven-row service bill split across two pages, with only two rows on page 1 and the summary/footer on page 2. A headless Chromium fixture with the same seven descriptions and service codes reproduced the same two-page output in PR182.

Root cause
----------
The pagination fit test accepted content up to CONTENT_H / 0.96, but the page painter already proportionally scales content to CONTENT_H. The fit test therefore rejected a moderately taller complete bill that the renderer could safely fit on one page. The algorithm then unnecessarily split the short bill. Removing the minimum-height constraint by itself was insufficient; the fit threshold also had to agree with the scale that the page painter applies.

Correction
----------
1. Set MIN_SINGLE_PAGE_SCALE=0.86 for the PDF pagination decision. A complete bill that can fit with no more than 14% proportional vertical reduction remains on one page. The existing paintPage() scaling preserves the HTML-derived relative positions. Longer bills still paginate.
2. Keep the min-height override scoped to the isolated PDF measurement host. It does not modify the production HTML View or shared bill CSS.
3. Leave billDocumentCss(), billDocumentContentHtml(), showBillView(), Billing.css, database/API behavior, and all email/WhatsApp delivery code untouched.
4. Advance the Billing.js cache-buster to PR183 and synchronize the source plus both Spring Boot static copies.

Verification
------------
- qa/pr183-seven-row-one-page-runtime.py generates a real Chromium PDF from a BILL00000022-style seven-row fixture with service codes and asserts exactly one A4 landscape page.
- The same test generates a 40-row bill, checks multi-page pagination, and checks that the final page includes summary/footer content.
- qa/pr183-pdf-one-page-fit-regression.py checks locked HTML functions, unchanged CSS, synchronized runtime copies, cache-busters, source renderer fit threshold, and JavaScript syntax.
- Maven and live Spring Boot/database verification remain environment-dependent and are not claimed here.
