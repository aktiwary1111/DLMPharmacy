package com.dlmpharmacy.core;

import com.dlmpharmacy.api.AppApiException;
import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Authoritative business/branch operating context for an authenticated user.
 * Read scope and Active Branch are deliberately separate concepts.
 */
@Service
public class OperationContextService {
    public static final String ACTIVE_BRANCH_SESSION_KEY = "DLM_ACTIVE_BRANCH_ID";
    private final JdbcTemplate db;

    public OperationContextService(JdbcTemplate db) { this.db = db; }

    public UUID userId(HttpServletRequest req) {
        if (req.getUserPrincipal() == null) throw deny(HttpStatus.UNAUTHORIZED, "Authentication required");
        Object principal = org.springframework.security.core.context.SecurityContextHolder.getContext()
            .getAuthentication() == null ? null : org.springframework.security.core.context.SecurityContextHolder
            .getContext().getAuthentication().getPrincipal();
        if (!(principal instanceof AuthenticatedPharmacyUser authenticated) || authenticated.id() == null)
            throw deny(HttpStatus.UNAUTHORIZED, "Authenticated identity is invalid; please sign in again");
        UUID id = authenticated.id();
        Boolean active = db.queryForObject("SELECT EXISTS(SELECT 1 FROM app_users WHERE id=? AND active=TRUE AND account_status='ACTIVE')", Boolean.class, id);
        if (!Boolean.TRUE.equals(active)) throw deny(HttpStatus.UNAUTHORIZED, "Authenticated user is not available");
        return id;
    }

    public long businessId(HttpServletRequest req) {
        Long id = db.queryForObject("SELECT business_id FROM app_users WHERE id=?", Long.class, userId(req));
        if (id == null) throw deny(HttpStatus.FORBIDDEN, "Business context is not available");
        return id;
    }

    /** Platform authority is derived only from the immutable platform allow-list, never a tenant role code. */
    public boolean isPlatformSuperAdmin(HttpServletRequest req) {
        return Boolean.TRUE.equals(db.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM platform_super_admins WHERE user_id=? AND active=TRUE)",
            Boolean.class, userId(req)));
    }

    public void requirePlatformSuperAdmin(HttpServletRequest req) {
        if (!isPlatformSuperAdmin(req))
            throw deny(HttpStatus.FORBIDDEN, "Platform Super Admin authority is required");
    }

    /** Requires a real, authorized Active Branch. Never silently falls back to branch 1. */
    public long activeBranchId(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        Object value = session == null ? null : session.getAttribute(ACTIVE_BRANCH_SESSION_KEY);
        if (!(value instanceof Number)) throw deny(HttpStatus.BAD_REQUEST, "Active Branch is required");
        long branchId = ((Number) value).longValue();
        if (branchId <= 0) throw deny(HttpStatus.BAD_REQUEST, "Active Branch is invalid");
        requireBranchView(req, branchId);
        return branchId;
    }

    public List<Map<String,Object>> authorizedBranches(HttpServletRequest req) {
        return db.queryForList("""
            SELECT b.id,b.code,b.name,b.active,uba.is_default,uba.can_operate,uba.can_view
            FROM user_branch_access uba
            JOIN branches b ON b.id=uba.branch_id
            WHERE uba.user_id=? AND b.active=TRUE AND b.business_id=?
            ORDER BY uba.is_default DESC,b.name
            """, userId(req), businessId(req));
    }

    /** Sets Active Branch after confirming view access; PostgreSQL RLS separately enforces write access. */
    public void setActiveBranch(HttpServletRequest req, long branchId) {
        requireBranchView(req, branchId);
        req.getSession(true).setAttribute(ACTIVE_BRANCH_SESSION_KEY, branchId);
    }

    public void requireBranchView(HttpServletRequest req, long branchId) {
        boolean allowed = Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(
                SELECT 1
                FROM user_branch_access uba
                JOIN branches b ON b.id=uba.branch_id
                WHERE uba.user_id=? AND uba.branch_id=? AND uba.can_view=TRUE
                  AND b.active=TRUE AND b.business_id=?
            )
            """, Boolean.class, userId(req), branchId, businessId(req)));
        if (!allowed) throw deny(HttpStatus.FORBIDDEN, "You are not authorized to view this branch");
    }

    public void requireBranchOperate(HttpServletRequest req, long branchId) {
        long active = activeBranchId(req);
        if (active != branchId) throw deny(HttpStatus.FORBIDDEN, "Write operations must use the Active Branch");
        boolean allowed = Boolean.TRUE.equals(db.queryForObject("""
            SELECT EXISTS(
                SELECT 1 FROM user_branch_access
                WHERE user_id=? AND branch_id=? AND can_operate=TRUE
            )
            """, Boolean.class, userId(req), branchId));
        if (!allowed) throw deny(HttpStatus.FORBIDDEN, "You are not authorized to operate in this branch");
    }

    public void requireRecordWriteBranch(HttpServletRequest req, long recordBranchId) {
        requireBranchOperate(req, recordBranchId);
    }

    public Map<String,Object> snapshot(HttpServletRequest req) {
        long uidBranch = activeBranchId(req);
        UUID uid = userId(req);
        Map<String,Object> out = new LinkedHashMap<>();
        out.put("business", one("SELECT h.* FROM businesses h WHERE h.id=?", businessId(req)));
        out.put("activeBranch", one("""
            SELECT b.*,uba.is_default,uba.can_operate,uba.can_view
            FROM branches b JOIN user_branch_access uba ON uba.branch_id=b.id
            WHERE b.id=? AND uba.user_id=?
            """, uidBranch, uid));
        out.put("branchAccess", authorizedBranches(req));
        out.put("userId", uid);
        out.put("businessId", businessId(req));
        out.put("activeBranchId", uidBranch);
        return out;
    }

    private Map<String,Object> one(String sql, Object... args) {
        List<Map<String,Object>> rows = db.queryForList(sql, args);
        if (rows.isEmpty()) throw deny(HttpStatus.NOT_FOUND, "Operational context record not found");
        return rows.get(0);
    }

    private AppApiException deny(HttpStatus status, String message) {
        return new AppApiException(status, message);
    }
}
