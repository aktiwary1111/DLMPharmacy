# PR341 — Customer and Doctor registration desktop fit

## Scope

Only the desktop registration-form layout for:
- Register Customer
- Register Doctor

## Change

- Reduced excess vertical spacing in the two registration forms at desktop widths (901px and above).
- Tightened section header, grid padding, field gaps, label spacing and input height while preserving the existing field order and four-column layout.
- Kept the registration content region scrollable when its content genuinely exceeds the available workspace. At the tested 100%-zoom desktop viewport sizes, the complete form fits and no vertical scrollbar is needed.
- Left Employee registration, landing pages, APIs, payloads, validation, DOB/Age behaviour, navigation, and shared application shell unchanged.
- Mirrored the two updated CSS files into Spring Boot static resources and updated CSS cache versions.

## Validation

- Browser measurements at 1918×883, 1534×706 and 1280×588 CSS-pixel viewports.
- Customer and Doctor registration forms have no vertical overflow at those tested sizes.
- No horizontal overflow at those tested sizes.
- Existing PR340 module, DOB/Age, Billing handoff and Customer UI regression suites rerun.

## Scope boundary

This is a layout-only change. It does not modify form logic, required fields, validation, request bodies, backend endpoints, database schema, or module boundaries.
