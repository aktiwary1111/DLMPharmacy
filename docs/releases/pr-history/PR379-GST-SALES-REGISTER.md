# PR379 — GST Sales Register

## Scope
- Add a dedicated GST Sales Register workspace under the existing independently owned Reports page.
- Follow the supplied reference layout: month selector, report type, payment mode, Go, More Filters, total, search, register table, Print, Excel/CSV export and pagination.
- Provide Sales and Sales Return report types using existing read-only transaction endpoints.
- Advanced filters: tax type, invoice status, minimum total and maximum total.
- Records per page: 10, 15 or 20.
- Include customer mobile in the existing sales list response as an additive field for the register's search/display.
- Keep frontend and Spring Boot static Reports JS/CSS copies byte-identical.

## Data boundaries
- Sales rows use `/api/v1/pharmacy/sales`; returns use `/api/v1/pharmacy/reports/sales-returns`.
- The Sales endpoint returns persisted `payment_mode`, tax totals, invoice status and customer name/mobile. The register filters the stored invoice payment mode; it does not infer split payment modes from payment allocations.
- Sales Return records do not currently expose a payment mode or tax type in their source schema, so those two filters are meaningful only where the source record contains the relevant field; no missing values are inferred.
- B2B/B2C segmentation, GST portal JSON, GSTR-3B and GSTN filing are not enabled because the current source model and validations do not establish those outputs.
- Excel download is an Excel-readable `.xls` table export; CSV is a separate CSV export.

## Verification
- `node --check frontend/Reports/Reports.js`.
- Existing PR377 and PR378 Reports source contracts.
- PR379 source contract.
- Frontend/backend Reports asset parity.
- ZIP integrity check.

## Not performed
- Full Maven/Spring Boot build, live PostgreSQL execution, browser-to-live-API end-to-end testing, scanner/device tests or GST portal/GSTN validation. These remain deployment verification items.
