-- PR462: align role-page permission storage with the effective-access API.
-- Preserve existing granular grants when converting to VIEW/OPERATE.
ALTER TABLE role_page_permissions
    ADD COLUMN IF NOT EXISTS access_level VARCHAR(12) NOT NULL DEFAULT 'NONE';

UPDATE role_page_permissions
SET access_level = CASE
    WHEN allow_create OR allow_edit OR allow_update OR allow_delete
      OR allow_merge OR allow_export OR allow_bill OR allow_schedule
      OR allow_clinical_modify THEN 'OPERATE'
    WHEN page_enabled OR allow_active_branch_read OR allow_selected_branch_read
      OR allow_view_360 THEN 'VIEW'
    ELSE 'NONE'
END
WHERE access_level = 'NONE';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'ck_role_page_permissions_access_level'
          AND conrelid = 'role_page_permissions'::regclass
    ) THEN
        ALTER TABLE role_page_permissions
            ADD CONSTRAINT ck_role_page_permissions_access_level
            CHECK (access_level IN ('NONE','VIEW','OPERATE'));
    END IF;
END $$;
