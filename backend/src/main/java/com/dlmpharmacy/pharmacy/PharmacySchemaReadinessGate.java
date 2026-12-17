package com.dlmpharmacy.pharmacy;

import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Fail-closed release gate for the PR468 medicine catalogue schema.
 * The application must never expose the catalogue against a pre-PR468 database.
 */
@Component
public class PharmacySchemaReadinessGate implements ApplicationRunner {
    private static final List<String> REQUIRED_TABLES = List.of(
        "medicine_dosage_forms", "medicine_strengths", "medicine_families",
        "medicine_substitute_links"
    );
    private final JdbcTemplate jdbc;

    public PharmacySchemaReadinessGate(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String table : REQUIRED_TABLES) {
            Boolean exists = jdbc.queryForObject(
                "SELECT to_regclass(?) IS NOT NULL", Boolean.class, "public." + table);
            if (!Boolean.TRUE.equals(exists)) {
                throw new IllegalStateException(
                    "DATABASE UPGRADE REQUIRED: PR468 schema is incomplete; missing table public."
                    + table + ". Application startup is blocked to prevent runtime catalogue failures. "
                    + "Back up the database and apply the approved PR468 migration. "
                    + "No automatic migration or database reset was attempted.");
            }
        }

        Boolean migrationRegistryExists = jdbc.queryForObject(
            "SELECT to_regclass(?) IS NOT NULL", Boolean.class, "public.dlm_schema_migrations");
        if (!Boolean.TRUE.equals(migrationRegistryExists)) {
            throw new IllegalStateException(
                "DATABASE UPGRADE REQUIRED: PR468 migration registry public.dlm_schema_migrations is missing. "
                + "Application startup is blocked. No automatic migration or database reset was attempted.");
        }

        Integer version = jdbc.queryForObject(
            "SELECT count(*) FROM public.dlm_schema_migrations WHERE version = ? AND status = 'APPLIED'",
            Integer.class, "PR468");
        if (version == null || version != 1) {
            throw new IllegalStateException(
                "DATABASE UPGRADE REQUIRED: PR468 migration is not recorded as APPLIED. "
                + "Application startup is blocked. No automatic migration or database reset was attempted.");
        }

        List<String> requiredColumns = List.of("medicine_family_id", "dosage_form_id", "strength_id");
        for (String column : requiredColumns) {
            Integer count = jdbc.queryForObject(
                "SELECT count(*) FROM information_schema.columns "
                + "WHERE table_schema='public' AND table_name='pharmacy_medicines' AND column_name=?",
                Integer.class, column);
            if (count == null || count != 1) {
                throw new IllegalStateException(
                    "DATABASE UPGRADE REQUIRED: PR468 column public.pharmacy_medicines."
                    + column + " is missing. Application startup is blocked.");
            }
        }
    }
}
