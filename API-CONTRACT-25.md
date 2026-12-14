# DLMClinicFlow V2 — Locked 25 API Contract

## Core APIs 01–20
1. Hospital / Branch / User Operational Context + Branch Authorization
2. Patient Master
3. Doctor Master
4. Doctor Schedule & Availability
5. Journey
6. Payment & Official Bill Generation
7. Supplementary Billing
8. Appointment
9. Queue, Check-in & Work Assignment
10. Clinical Care
11. Services & Charges
12. Users, Roles & Branch Access
13. Documents
14. Notifications & Messaging
15. Audit & Activity
16. Hospital / Branch Administration
17. Branch Settings
18. Payment Configuration
19. Reports & Analytics
20. Pharmacy

## Extended APIs 21–25
21. Authentication & Session
- POST /api/v1/auth/login
- POST /api/v1/auth/logout
- POST /api/v1/auth/refresh
- POST /api/v1/auth/change-password
- POST /api/v1/auth/forgot-password
- POST /api/v1/auth/reset-password
- GET /api/v1/auth/me
- GET /api/v1/auth/session

22. Reference / Master Data
- Aggregate/type and typed GET endpoints for departments, specializations, journey purposes, operating modes, activity/payment/document/investigation/procedure categories, units, countries/states/cities.
- Administrative create/update/activate/deactivate operations where configured.

23. Clinical Catalog & Execution Configuration
- Investigation and procedure definitions, distinct from API #11 pricing.
- Investigation items support INTERNAL/EXTERNAL execution configuration.
- Activate/deactivate catalog definitions.

24. Prescription & Medication
- POST /api/v1/journeys/{journeyId}/prescriptions
- GET /api/v1/journeys/{journeyId}/prescriptions
- GET /api/v1/prescriptions/{prescriptionId}
- PUT /api/v1/prescriptions/{prescriptionId}
- finalize/cancel prescription operations
- patient prescription retrieval
- activity-level output mode: DIGITAL / DIGITAL_AND_PHYSICAL / PHYSICAL_ONLY
- Pharmacy does not modify prescriptions.

25. Document Delivery & Sharing
- Document representations and delivery/share operations owned by API #13.
- Supports email and WhatsApp delivery, registered or alternate recipient.
- Delivery history/audit is retained.

## Locked workflow rules
- Patient is a hospital-level master.
- Every Journey belongs permanently to exactly one Branch.
- All Journey purposes support ONLINE/OFFLINE except Procedure, which is OFFLINE only.
- Output Mode is activity-level, not a generic Journey creation field.
- Procedure Journey: Consultation MUST -> Procedure Order MUST -> execution MUST; Prescription OPTIONAL.
- Investigation Order can contain multiple items; each item can execute INTERNAL or EXTERNAL.
- Successful payment confirmation is the trigger for official bill generation.
- Supplementary billing never creates a new Journey.
- Appointment never creates a Journey.
- Queue/work assignment is activity-specific and automatic by default.
- Mixed Journey means Allied Service + Investigation.
- No Flyway in V2. Database is bootstrapped from the controlled schema.sql for a fresh dedicated database.

## Booking endpoint ownership clarification (PR-67)
Booking is a workflow endpoint set within the existing Journey / Visit domain (API #5). It is not a new numbered API.

- GET /api/v1/bookings
- GET /api/v1/bookings/{id}
- POST /api/v1/bookings
- PUT /api/v1/bookings/{id}
- POST /api/v1/bookings/{id}/cancel

A successful booking transaction creates the planned Journey first and then the Booking record linked to that Journey. The Booking therefore receives its Journey/Visit identity immediately.
