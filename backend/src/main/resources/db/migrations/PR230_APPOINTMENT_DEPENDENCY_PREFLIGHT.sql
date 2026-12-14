-- PR-230 dependency audit: run BEFORE the retirement migration.
-- 1) Foreign keys that reference appointments:
SELECT conrelid::regclass AS dependent_table, conname AS constraint_name,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE contype='f' AND confrelid='public.appointments'::regclass;

-- 2) Database views/functions that mention Appointment:
SELECT schemaname, viewname
FROM pg_views
WHERE definition ILIKE '%appointments%';
SELECT n.nspname AS schema_name, p.proname AS function_name
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prokind='f' AND pg_get_functiondef(p.oid) ILIKE '%appointments%';

-- 3) Existing rows to be archived:
SELECT COUNT(*) AS active_appointment_rows FROM appointments;
