package com.dlmpharmacy.config;

import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Revokes every pre-reset authenticated session on its next request.
 * The immutable password hash captured in the authenticated principal is
 * compared with the current database value. This works across app instances
 * and does not depend on an in-memory HttpSession registry.
 */
@Component
public final class PasswordVersionSessionFilter extends OncePerRequestFilter {
    private final JdbcTemplate jdbc;

    public PasswordVersionSessionFilter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthenticatedPharmacyUser user)) {
            chain.doFilter(request, response);
            return;
        }

        final List<String> currentHashes;
        try {
            currentHashes = jdbc.query(
                "SELECT password_hash FROM app_users WHERE id=? AND active=TRUE AND account_status='ACTIVE'",
                (rs, rowNum) -> rs.getString(1), user.id());
        } catch (DataAccessException ex) {
            // Fail closed: a database outage must not silently preserve sessions
            // whose revocation status cannot be checked.
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"message\":\"Authentication status is temporarily unavailable. Please retry.\"}");
            return;
        }

        if (currentHashes.size() != 1 || !user.password().equals(currentHashes.get(0))) {
            SecurityContextHolder.clearContext();
            var session = request.getSession(false);
            if (session != null) session.invalidate();
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"message\":\"Your credentials changed or the account is no longer active. Please sign in again.\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
