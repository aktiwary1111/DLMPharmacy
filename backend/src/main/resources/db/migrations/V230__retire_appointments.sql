-- PR-230: retire the Appointment entity.
-- Run once against an existing database BEFORE deploying the PR-230 application.
-- Historical rows are archived as JSONB; active Appointment table is then dropped.
-- Intentionally does NOT use CASCADE: an unknown FK dependency aborts the migration.
BEGIN;

CREATE TABLE IF NOT EXISTS appointments_archive (
    id BIGINT PRIMARY KEY,
    record_data JSONB NOT NULL,
    archived_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DO $pr230$
BEGIN
    IF to_regclass('public.appointments') IS NOT NULL THEN
        INSERT INTO appointments_archive(id, record_data)
        SELECT a.id, to_jsonb(a) FROM appointments a
        ON CONFLICT (id) DO NOTHING;
    END IF;
END
$pr230$;

-- Known in-repository FK dependency. The Journey remains the queue identity.
ALTER TABLE IF EXISTS queue_entries DROP COLUMN IF EXISTS appointment_id;

-- Deliberately omit CASCADE so any un-audited database dependency stops deployment.
DROP TABLE IF EXISTS appointments;

ALTER TABLE IF EXISTS scheduling_owners DROP COLUMN IF EXISTS appointment_enabled;

DELETE FROM security_pages WHERE page_code='APPOINTMENT';

COMMIT;
