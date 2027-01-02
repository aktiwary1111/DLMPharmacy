package com.dlmpharmacy.auth;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Loads business administrators by their established username first. Employee
 * Employee ID and registered mobile aliases are considered only after that
 * lookup. This keeps platform/admin authentication independent of employee
 * identifier handling while allowing either employee identifier at sign-in.
 */
@Service
public class V2UserDetailsService implements UserDetailsService {
    private final JdbcTemplate jdbcTemplate;

    public V2UserDetailsService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return LoginLookupScope.read(jdbcTemplate, () -> findUser(username));
    }

    private UserDetails findUser(String username) {
        if (username == null || username.isBlank()) {
            throw new UsernameNotFoundException("Invalid username or password");
        }
        String identifier = username.trim();

        // Existing Admin and Platform Super Admin username login must not depend
        // on pharmacy_staff or the PR420.5 login_identifiers column.
        List<UserRow> users = jdbcTemplate.query("""
            SELECT u.id, u.username, u.password_hash, u.active, u.account_status,
                   COALESCE(array_agg(r.code) FILTER (WHERE r.code IS NOT NULL), ARRAY[]::text[]) AS roles
            FROM app_users u
            LEFT JOIN user_roles ur ON ur.user_id = u.id
            LEFT JOIN roles r ON r.id = ur.role_id AND r.business_id = u.business_id AND r.active = TRUE
            WHERE LOWER(u.username) = LOWER(?)
              AND (NOT EXISTS (SELECT 1 FROM pharmacy_staff e WHERE e.login_user_id = u.id)
                   OR EXISTS (SELECT 1 FROM platform_super_admins p WHERE p.user_id = u.id AND p.active = TRUE))
            GROUP BY u.id, u.username, u.password_hash, u.active, u.account_status
            ORDER BY u.created_at, u.id
            LIMIT 2
            """, this::mapUser, identifier);

        if (users.isEmpty()) {
            // AuthController has already validated the selected employee identifier
            // against login_identifiers. Resolve the selected Employee ID or mobile alias
            // here while keeping this UserDetailsService independent of page/UI concerns.
            try {
                users = jdbcTemplate.query("""
                    SELECT u.id, u.username, u.password_hash, u.active, u.account_status,
                           COALESCE(array_agg(r.code) FILTER (WHERE r.code IS NOT NULL), ARRAY[]::text[]) AS roles
                    FROM app_users u
                    JOIN pharmacy_staff e ON e.login_user_id = u.id
                    LEFT JOIN user_roles ur ON ur.user_id = u.id
                    LEFT JOIN roles r ON r.id = ur.role_id AND r.business_id = u.business_id AND r.active = TRUE
                    WHERE LOWER(e.employee_id) = LOWER(?)
                       OR (regexp_replace(COALESCE(e.mobile, ''), '[^0-9]', '', 'g') = regexp_replace(?, '[^0-9]', '', 'g')
                           AND length(regexp_replace(?, '[^0-9]', '', 'g')) >= 8)
                    GROUP BY u.id, u.username, u.password_hash, u.active, u.account_status
                    ORDER BY u.created_at, u.id
                    LIMIT 2
                    """, this::mapUser, identifier, identifier, identifier);
            } catch (DataAccessException ex) {
                // Do not block established Admin/Super Admin logins if an older
                // database has not yet received the additive employee migration.
                if (!isMissingLoginIdentifierColumn(ex)) throw ex;
                throw new UsernameNotFoundException("Employee login setup is not yet migrated. An administrator must apply the PR420.5 database migration.");
            }
        }

        if (users.isEmpty()) throw new UsernameNotFoundException("Invalid username or password");
        if (users.size() > 1) {
            throw new UsernameNotFoundException("This login identifier matches more than one account. Contact your administrator.");
        }

        UserRow row = users.get(0);
        List<String> roleCodes = new ArrayList<>(Arrays.asList(row.roles()));
        Boolean platformAdmin = jdbcTemplate.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM platform_super_admins WHERE user_id=? AND active=TRUE)",
            Boolean.class, row.id());
        if (Boolean.TRUE.equals(platformAdmin)) roleCodes.add("SUPER_ADMIN");
        List<GrantedAuthority> authorities = roleCodes.stream()
            .map(code -> new SimpleGrantedAuthority(code.startsWith("ROLE_") ? code : "ROLE_" + code))
            .collect(Collectors.toList());
        return new AuthenticatedPharmacyUser(row.id(), row.username(), row.passwordHash(), row.active(),
            row.accountStatus(), authorities);
    }

    private UserRow mapUser(java.sql.ResultSet rs, int rowNum) throws java.sql.SQLException {
        java.sql.Array array = rs.getArray("roles");
        return new UserRow(rs.getObject("id", UUID.class), rs.getString("username"),
            rs.getString("password_hash"), rs.getBoolean("active"), rs.getString("account_status"),
            array == null ? new String[0] : (String[]) array.getArray());
    }

    private boolean isMissingLoginIdentifierColumn(DataAccessException exception) {
        Throwable cause = exception;
        while (cause != null) {
            String message = cause.getMessage();
            if (message != null && message.toLowerCase().contains("login_identifiers")
                    && (message.toLowerCase().contains("does not exist") || message.toLowerCase().contains("undefined column"))) {
                return true;
            }
            cause = cause.getCause();
        }
        return false;
    }

    public record UserRow(UUID id, String username, String passwordHash, boolean active,
                          String accountStatus, String[] roles) {}
}
