package com.dlmpharmacy.core;

import com.dlmpharmacy.api.AppApiException;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Page-level authorization: NONE by default, VIEW for read-only, OPERATE for all page actions. */
@Service
public class AuthorizationService {
    private final JdbcTemplate db;
    private final OperationContextService operationContext;

    public AuthorizationService(JdbcTemplate db, OperationContextService operationContext) {
        this.db = db;
        this.operationContext = operationContext;
    }

    public UUID userId(HttpServletRequest req) { return operationContext.userId(req); }
    public long businessId(HttpServletRequest req) { return operationContext.businessId(req); }
    public long activeBranch(HttpServletRequest req) { return operationContext.activeBranchId(req); }

    public boolean passwordChangeRequired(HttpServletRequest req) {
        Boolean required=db.queryForObject("SELECT password_change_required FROM app_users WHERE id=?",Boolean.class,userId(req));
        return Boolean.TRUE.equals(required);
    }

    public String effectiveLevel(HttpServletRequest req, String pageCode) {
        String code = normalizePage(pageCode);
        if (operationContext.isPlatformSuperAdmin(req)) return "OPERATE";
        String level = db.queryForObject("""
            SELECT CASE COALESCE(MAX(CASE rpp.access_level WHEN 'OPERATE' THEN 2 WHEN 'VIEW' THEN 1 ELSE 0 END),0)
                     WHEN 2 THEN 'OPERATE' WHEN 1 THEN 'VIEW' ELSE 'NONE' END
            FROM app_users u
            JOIN user_roles ur ON ur.user_id=u.id
            JOIN roles r ON r.id=ur.role_id AND r.business_id=u.business_id AND r.active=TRUE
            JOIN role_page_permissions rpp ON rpp.role_id=r.id
            JOIN security_pages sp ON sp.id=rpp.page_id AND sp.page_code=? AND sp.status='ACTIVE'
            WHERE u.id=? AND u.active=TRUE AND u.account_status='ACTIVE'
            """, String.class, code, userId(req));
        return level == null ? "NONE" : level;
    }

    public boolean hasPageLevel(HttpServletRequest req, String pageCode, String level) {
        String requested = normalizeLevel(level);
        if ("NONE".equals(requested)) return true;
        String actual = effectiveLevel(req, pageCode);
        return "OPERATE".equals(actual) || ("VIEW".equals(actual) && "VIEW".equals(requested));
    }

    public void requirePageLevel(HttpServletRequest req, String pageCode, String level) {
        String requested = normalizeLevel(level);
        if (!hasPageLevel(req, pageCode, requested)) {
            throw new AppApiException(HttpStatus.FORBIDDEN,
                "You do not have " + requested + " access to " + normalizePage(pageCode));
        }
    }

    public void requirePage(HttpServletRequest req, String pageCode) {
        requirePageLevel(req, pageCode, "VIEW");
    }

    public void requireOperation(HttpServletRequest req, String pageCode, String operation) {
        requirePageLevel(req, pageCode, "OPERATE");
    }

    public boolean canOperation(HttpServletRequest req, String pageCode, String operation) {
        return "OPERATE".equals(effectiveLevel(req, pageCode));
    }

    public void requireBranchView(HttpServletRequest req, long branchId) {
        operationContext.requireBranchView(req, branchId);
    }
    public void requireBranchOperate(HttpServletRequest req, long branchId) {
        operationContext.requireBranchOperate(req, branchId);
    }
    public void requireRecordWriteBranch(HttpServletRequest req, long recordBranchId) {
        requireBranchOperate(req, recordBranchId);
    }

    private String normalizePage(String pageCode) {
        if (pageCode == null || !pageCode.matches("[A-Za-z0-9_]{1,80}"))
            throw new AppApiException(HttpStatus.BAD_REQUEST, "Invalid page code");
        return pageCode.toUpperCase(Locale.ROOT);
    }
    private String normalizeLevel(String level) {
        String value = level == null ? "" : level.trim().toUpperCase(Locale.ROOT);
        if (!Set.of("NONE", "VIEW", "OPERATE").contains(value))
            throw new AppApiException(HttpStatus.BAD_REQUEST, "Invalid access level");
        return value;
    }
}
