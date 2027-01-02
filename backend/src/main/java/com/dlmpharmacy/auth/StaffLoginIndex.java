package com.dlmpharmacy.auth;

import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Employee ID and mobile sign-in must find the employee before any business is known, and the database hides
 * pharmacy_staff until then. pharmacy_staff_login_index holds only what sign-in needs: the login account, the
 * employee ID and a hash of the mobile number. A database without that migration keeps using pharmacy_staff.
 */
record StaffLoginIndex(String table, String mobileMatches) {
    private static final String DIGITS = "regexp_replace(?,'[^0-9]','','g')";

    static StaffLoginIndex of(JdbcTemplate jdbc) {
        boolean indexed = Boolean.TRUE.equals(jdbc.queryForObject(
            "SELECT to_regclass('pharmacy_staff_login_index') IS NOT NULL", Boolean.class));
        return indexed
            ? new StaffLoginIndex("pharmacy_staff_login_index", "e.mobile_hash=encode(sha256(convert_to(" + DIGITS + ",'UTF8')),'hex')")
            : new StaffLoginIndex("pharmacy_staff", "regexp_replace(COALESCE(e.mobile,''),'[^0-9]','','g')=" + DIGITS);
    }

    /** Replaces the two markers used in the sign-in queries. */
    String sql(String query) {
        return query.replace("{staff}", table).replace("{mobile}", mobileMatches);
    }
}
