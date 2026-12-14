# PR386 — Medicine Master catalogue enrichment from invoice A001348

## Scope
Update **Medicine & Product Master only** using the two photographed pages of GST invoice A001348 dated 13-Nov-2026. The purchase-invoice module, purchase records, supplier records, batch records, stock, stock ledger, invoice rates, MRP, expiry dates and invoice quantities are explicitly out of scope and are not written by this change.

## What changed
- Added an idempotent startup SQL seed for the 20 distinct product lines printed on the two invoice pages.
- Captured invoice product spelling, pack notation, HSN where fully legible, and the 5% GST rate (2.5% SGST + 2.5% CGST) shown on the invoice.
- Enriched active ingredients, strengths, dosage forms, routes, therapeutic categories and marketers only where an online product listing or manufacturer catalogue supported the match.
- Added structured catalogue ingredient rows for the verified compositions.
- Added **Composition / Ingredients**, **Route**, and **HSN** columns to Medicine & Product Master; search includes the new fields.
- Mirrored MedicineMaster.js and MedicineMaster.css to Spring Boot static resources byte-for-byte.

## Product names captured from the invoice

| # | Product name as printed | Pack notation | HSN | Master enrichment status |
|---:|---|---|---|---|
| 1 | CYPOLACTIN SYP | 200ML | 21069099 | Product identity captured; composition/manufacturer pending label verification |
| 2 | KOFCLEAR LS SYP | 100ML | 30042019 | Composition and Alkem marketer verified |
| 3 | P 40 DSR CAP | 20*10 | 30049039 | Composition and Alkem manufacturer verified |
| 4 | CIPCAL HD12 | 20*15T | 30049021 | Product identity captured; exact variant composition pending |
| 5 | ALKEMVIT CEE TAB 20*15 | 20*15T | 30049099 | Ascorbic Acid + Sodium Ascorbate + Zinc; Alkem verified; individual amounts unavailable |
| 6 | DR EXCEL D3 NANO SHOT | 4*5ML | 30049099 | Product identity captured; exact Vitamin D strength pending |
| 7 | GABAVILE 100 TAB | 10*10T | 30049099 | Gabapentin 100 mg; Dr. Reddy’s listing verified |
| 8 | PREDNIKEM-4MG 1*10 | 10*10T | 30049099 | Methylprednisolone 4 mg; Alkem listing verified |
| 9 | SITASURE-M50 | 10*15T | 30049099 | Sitagliptin 50 mg + Metformin 500 mg; Alkem verified |
| 10 | ARTIFLEX SP FORT TAB | 20*10T | 30049069 | Product identity captured; exact variant composition pending |
| 11 | ARTIFLEX-MR TAB | 20*10T | 30049069 | Aceclofenac 100 mg + Paracetamol 325 mg + Chlorzoxazone 250 mg; Glenmark listing matched |
| 12 | ETORIS-90 | 10*10T | Not fully legible | Etoricoxib 90 mg; HSN deliberately left blank because invoice text is truncated |
| 13 | HEMOGLEN-XT TAB | 10*10T | 30049099 | Product identity captured; composition pending |
| 14 | MULTIVOTOL TOTAL 200ML | 70*200 | 30049069 | Invoice spelling and pack notation retained; composition pending |
| 15 | D3 GREAT 60K TAB | 10*1*1 | 30049099 | Product identity captured; exact composition pending carton verification |
| 16 | LINEZO-ACTION TAB | 10*1*1 | 30049099 | Linezolid 600 mg; Mankind Prime Labs listing verified |
| 17 | PANTAPOINT-40 TAB | 20*15T | 30049099 | Pantoprazole 40 mg; Mankind Pharma listing verified |
| 18 | PANTAPOINT-DSR CAP | 10*15C | 30049099 | Pantoprazole 40 mg + Domperidone 30 mg; Mankind listing verified |
| 19 | GEMSOLIN-D3 MAX | 10*10T | Not fully legible | Product identity captured; HSN/composition deliberately left blank pending verification |
| 20 | P40 MG | 10 TAB | Not fully legible | Product identity captured; molecule/manufacturer not inferred from short name |

**Note:** The invoice is the authority for the exact product strings and pack notation. `70*200` is preserved exactly as printed; its packaging interpretation needs a carton check. HSN values that are visibly truncated are left blank rather than guessed.

## Online references used for verified enrichment
- Alkem product catalogue — Kofclear LS syrup composition: https://www.alkemlabs.com/our-offerings/alkem-generics
- 1mg — Kofclear LS composition and marketer: https://www.1mg.com/drugs/kofclear-ls-expectorant-838826
- Alkem product catalogue — P40 / P40 DSR compositions: https://uat.alkemlabs.com/our-offerings/alkem-generics
- Apollo Pharmacy — P40 DSR: https://www.apollopharmacy.in/medicine/p40-dsr-capsule-10-s
- Apollo Pharmacy — Sitasure-M50 composition and manufacturer: https://www.apollopharmacy.in/medicine/sitasure-m50-tablet-15-s
- Ishwar Pharma — Gabavile 100 mg tablet / Dr. Reddy’s listing: https://counterfoil.in/medicines/brand/gabavile/
- Ishwar Pharma — Prednikem 4 / Methylprednisolone 4 mg / Alkem: https://ishwarpharma.com/products/alkem/prednikem-4/
- Alkem Healthcare product list — Alkemvit CEE composition and 15-tablet pack: https://img1.wsimg.com/blobby/go/f3c775e9-d862-4e52-aba9-876cf48d58d1/downloads/2e6bcf22-a992-4510-84c1-34f82e088899/ALKEM.pdf?ver=1783598214196#page=2
- Med50 — Sitasure M50 ingredients and Alkem manufacturer: https://www.med50.com/products/sitasure-m50-tablets-15s-sitagliptin-50-mg-metformin-500-mg-by-alkem1
- Healthcare Mankind product brochure — Pantapoint 40 and Pantapoint DSR: https://www.scribd.com/document/951491830/Healthcare-Mankind-Product-Brochure-2026-High
- Apollo Pharmacy — Pantapoint-40: https://www.apollopharmacy.in/medicine/pantapoint-40-tablet-15-s
- Apollo Pharmacy — Pantapoint-DSR: https://www.apollopharmacy.in/medicine/pantapoint-dsr-capsule-15-s
- Apollo Pharmacy — Linezo-Action 600 mg: https://www.apollopharmacy.in/medicine/linezo-action-600-mg-tablet-10-s
- Glenmark product list — Artiflex-MR composition: https://img1.wsimg.com/blobby/go/f3c775e9-d862-4e52-aba9-876cf48d58d1/downloads/cdb3d759-32d0-4666-99f7-21c4a9d96ce3/ALKEMAXX.pdf
- IRIS Biosciences product list — Etoris-90 composition: https://www.irisbiosciences.in/wp-content/uploads/2019/04/pricelist1.pdf

## Important data boundaries
- Invoice-only batch IDs, expiry dates, MRP, purchase rates, discounts, billed quantities, invoice totals and supplier identity were not added to Medicine Master.
- Product creation does not create stock. Opening stock / goods receipt remains a separate workflow.
- No purchase-invoice JavaScript, CSS, API controller, database table, migration or UI was modified.
- Unverified compositions remain blank with a verification note. They must be completed from the physical carton/leaflet or a reliable manufacturer listing before use in dispensing.

## Verification status
- Static SQL contract and 20-row catalogue manifest: checked by PR386 QA script.
- JavaScript syntax and frontend/backend static asset parity: checked.
- Medicine Master browser rendering: checked using mocked product API responses.
- Live PostgreSQL execution and full Maven build: not available in this environment; the migration has not been applied to a live pharmacy database here.
