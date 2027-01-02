package com.dlmpharmacy.core;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;
import jakarta.servlet.FilterChain;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.TransactionSystemException;
import org.springframework.transaction.support.SimpleTransactionStatus;

/** The browser must never receive "success" before the data is committed. */
class BranchDatabaseContextFilterCommitOrderTest {
    private final MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/pharmacy/procurement/invoices");
    private final MockHttpServletResponse response = new MockHttpServletResponse();
    private final List<String> events = new ArrayList<>();
    private boolean failCommit;

    private final JdbcTemplate db = new JdbcTemplate() {
        @Override public List<Map<String, Object>> queryForList(String sql, Object... args) {
            return List.of(Map.of("can_view", true, "can_operate", true, "business_id", 1L));
        }
        @Override public <T> T queryForObject(String sql, Class<T> type, Object... args) { return null; }
        @Override public <T> T queryForObject(String sql, Class<T> type) { return null; }
    };
    private final PlatformTransactionManager transactions = new PlatformTransactionManager() {
        @Override public TransactionStatus getTransaction(TransactionDefinition definition) { return new SimpleTransactionStatus(); }
        @Override public void commit(TransactionStatus status) {
            events.add((status.isRollbackOnly() ? "rollback" : "commit") + " with " + response.getContentAsByteArray().length + " bytes sent, flushed=" + response.isCommitted());
            if (failCommit) throw new TransactionSystemException("commit failed");
        }
        @Override public void rollback(TransactionStatus status) { events.add("rollback"); }
    };
    private final BranchDatabaseContextFilter filter = new BranchDatabaseContextFilter(db, transactions);

    @BeforeEach void signIn() {
        request.getSession(true).setAttribute(OperationContextService.ACTIVE_BRANCH_SESSION_KEY, 1L);
        AuthenticatedPharmacyUser user = new AuthenticatedPharmacyUser(UUID.randomUUID(), "tester", "x", true, "ACTIVE", List.of());
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, null, List.of()));
    }
    @AfterEach void signOut() { SecurityContextHolder.clearContext(); }

    private FilterChain reply(int status) {
        return (req, res) -> {
            ((jakarta.servlet.http.HttpServletResponse) res).setStatus(status);
            res.getOutputStream().write("saved".getBytes());
            res.flushBuffer();
        };
    }

    @Test void successIsSentOnlyAfterCommit() throws Exception {
        filter.doFilter(request, response, reply(200));
        assertEquals(List.of("commit with 0 bytes sent, flushed=false"), events);
        assertEquals("saved", response.getContentAsString());
        assertEquals(200, response.getStatus());
    }

    @Test void failedCommitNeverReportsSuccess() {
        failCommit = true;
        assertThrows(TransactionSystemException.class, () -> filter.doFilter(request, response, reply(200)));
        assertEquals(0, response.getContentAsByteArray().length);
        assertTrue(!response.isCommitted());
    }

    @Test void errorReplyIsRolledBackAndStillDelivered() throws Exception {
        filter.doFilter(request, response, reply(409));
        assertTrue(events.get(0).startsWith("rollback"));
        assertEquals("saved", response.getContentAsString());
        assertEquals(409, response.getStatus());
    }
}
