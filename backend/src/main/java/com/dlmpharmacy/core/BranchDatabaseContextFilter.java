package com.dlmpharmacy.core;

import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

/**
 * Binds the authenticated user's Active Branch and branch grants to the PostgreSQL transaction.
 * Branch-owned tables enforce these values through forced row-level security.
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE - 100)
public class BranchDatabaseContextFilter extends OncePerRequestFilter {
    private final JdbcTemplate db;
    private final TransactionTemplate transaction;

    public BranchDatabaseContextFilter(JdbcTemplate db, PlatformTransactionManager transactionManager) {
        this.db = db;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (!path.startsWith("/api/") || isBranchlessEndpoint(path)) {
            chain.doFilter(request, response);
            return;
        }
        Object selected = request.getSession(false) == null ? null
            : request.getSession(false).getAttribute(OperationContextService.ACTIVE_BRANCH_SESSION_KEY);
        if (!(selected instanceof Number number) || number.longValue() <= 0) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Active Branch is required before using Pharmacy operations");
            return;
        }
        Object principal = SecurityContextHolder.getContext().getAuthentication() == null ? null
            : SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (!(principal instanceof AuthenticatedPharmacyUser user) || user.id() == null) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Authentication required");
            return;
        }

        // Hold the reply until the transaction has committed. Otherwise the browser can be told
        // "success" before the data is saved, or even when the commit then fails.
        ContentCachingResponseWrapper reply = new ContentCachingResponseWrapper(response);
        try {
            transaction.executeWithoutResult(status -> {
                List<Map<String, Object>> grants = db.queryForList("""
                    SELECT uba.can_view,uba.can_operate,b.business_id
                    FROM user_branch_access uba
                    JOIN branches b ON b.id=uba.branch_id AND b.active=TRUE
                    JOIN app_users u ON u.id=uba.user_id AND u.business_id=b.business_id
                    WHERE uba.user_id=? AND uba.branch_id=? AND u.active=TRUE AND u.account_status='ACTIVE'
                    """, user.id(), number.longValue());
                if (grants.isEmpty() || !Boolean.TRUE.equals(grants.get(0).get("can_view"))) {
                    throw new InvalidActiveBranchException();
                }
                boolean canOperate = Boolean.TRUE.equals(grants.get(0).get("can_operate"));
                db.queryForObject("SELECT set_config('dlm.active_business_id', ?, TRUE)", String.class,
                    grants.get(0).get("business_id").toString());
                db.queryForObject("SELECT set_config('dlm.active_branch_id', ?, TRUE)", String.class,
                    Long.toString(number.longValue()));
                db.queryForObject("SELECT set_config('dlm.active_branch_can_view', 'true', TRUE)", String.class);
                db.queryForObject("SELECT set_config('dlm.active_branch_can_operate', ?, TRUE)", String.class,
                    Boolean.toString(canOperate));
                try {
                    chain.doFilter(request, reply);
                    // MVC resolves controller exceptions into HTTP responses. Roll back the
                    // request transaction for every error response, including nested @Transactional failures.
                    if (reply.getStatus() >= HttpServletResponse.SC_BAD_REQUEST) {
                        status.setRollbackOnly();
                    }
                } catch (IOException | ServletException ex) {
                    throw new BranchRequestException(ex);
                }
            });
            reply.copyBodyToResponse();
        } catch (InvalidActiveBranchException ex) {
            request.getSession(false).removeAttribute(OperationContextService.ACTIVE_BRANCH_SESSION_KEY);
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "The selected Active Branch is not authorized for this account");
        } catch (BranchRequestException ex) {
            Throwable cause = ex.getCause();
            if (cause instanceof IOException io) throw io;
            if (cause instanceof ServletException servlet) throw servlet;
            throw ex;
        }
    }

    static boolean isBranchlessEndpoint(String path) {
        return path.startsWith("/api/v1/auth/")
            || path.startsWith("/api/v1/setup/")
            || path.equals("/api/v1/context/branches")
            || path.equals("/api/v1/pharmacy/business-admin/business")
            || path.equals("/api/v1/pharmacy/business-admin/branches")
            || path.startsWith("/api/v1/pharmacy/business-admin/branches/")
            || path.equals("/api/v1/pharmacy/business-admin/gst")
            || path.startsWith("/api/v1/pharmacy/business-admin/gst/")
            || path.equals("/api/v1/pharmacy/business-admin/admin-users")
            || path.startsWith("/api/v1/pharmacy/business-admin/admin-users/")
            || path.equals("/api/v1/health")
            || path.equals("/api/public/branding");
    }

    private static final class InvalidActiveBranchException extends RuntimeException {}
    private static final class BranchRequestException extends RuntimeException {
        private BranchRequestException(Exception cause) { super(cause); }
    }
}
