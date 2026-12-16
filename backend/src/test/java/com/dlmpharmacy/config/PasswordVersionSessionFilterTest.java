package com.dlmpharmacy.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

class PasswordVersionSessionFilterTest {

    private static final String SELECT_PASSWORD =
            "SELECT password_hash FROM app_users WHERE id=? AND active=TRUE AND account_status='ACTIVE'";

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void invalidatesSessionWhenPasswordHashHasChanged() throws Exception {
        UUID id = UUID.randomUUID();
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.query(eq(SELECT_PASSWORD), org.mockito.ArgumentMatchers.<RowMapper<String>>any(), eq(id)))
                .thenReturn(List.of("new-hash"));
        PasswordVersionSessionFilter filter = new PasswordVersionSessionFilter(jdbc);
        authenticate(id, "old-hash");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        request.getSession(true).setAttribute("sentinel", "session");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertNull(request.getSession(false), "stale authenticated session must be invalidated");
        assertNull(chain.getRequest(), "stale request must not reach the controller");
    }

    @Test
    void allowsSessionWhenPasswordHashStillMatches() throws Exception {
        UUID id = UUID.randomUUID();
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.query(eq(SELECT_PASSWORD), org.mockito.ArgumentMatchers.<RowMapper<String>>any(), eq(id)))
                .thenReturn(List.of("same-hash"));
        PasswordVersionSessionFilter filter = new PasswordVersionSessionFilter(jdbc);
        authenticate(id, "same-hash");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());
        assertNotNull(chain.getRequest(), "valid session must reach the controller");
    }

    @Test
    void failsClosedWhenRevocationStateCannotBeRead() throws Exception {
        UUID id = UUID.randomUUID();
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.query(eq(SELECT_PASSWORD), org.mockito.ArgumentMatchers.<RowMapper<String>>any(), eq(id)))
                .thenThrow(new DataAccessResourceFailureException("database unavailable"));
        PasswordVersionSessionFilter filter = new PasswordVersionSessionFilter(jdbc);
        authenticate(id, "current-hash");

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/auth/me");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(503, response.getStatus());
        assertNull(chain.getRequest(), "database failure must not allow an unchecked authenticated request");
    }

    private static void authenticate(UUID id, String passwordHash) {
        AuthenticatedPharmacyUser user = new AuthenticatedPharmacyUser(
                id, "security-test-user", passwordHash, true, "ACTIVE",
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
        SecurityContextHolder.setContext(context);
    }
}
