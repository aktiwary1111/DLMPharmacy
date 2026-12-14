# PR381 — Reports layout and GST filter drawer correction

## Defect
The Reports category navigation and GST Sales Register's More Filters drawer visually overlapped, obscuring the register workspace and filter controls.

## Correction
- The Reports page now explicitly occupies the available workspace width.
- The report catalogue is constrained to a dedicated 320px desktop grid column.
- The report workspace occupies the remaining grid width and cannot collapse beneath the catalogue.
- The catalogue and report workspace have explicit stacking contexts.
- The GST filter drawer is anchored to the right viewport edge with a higher stacking order than the catalogue.
- The GST backdrop is independently viewport-anchored.
- At widths up to 900px, the catalogue and workspace stack rather than overlap.
- Frontend and Spring Boot static Reports CSS copies are synchronised.

## Verification performed
- CSS patch presence checked in frontend and backend copies.
- Frontend/backend Reports CSS byte equality checked.
- ZIP integrity checked after packaging.

## Not performed
No live browser session, full Maven/Spring Boot build, or PostgreSQL end-to-end test was available for this correction. Please verify in the running application at desktop and narrow viewport widths.
