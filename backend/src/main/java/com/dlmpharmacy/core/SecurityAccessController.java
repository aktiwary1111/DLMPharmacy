package com.dlmpharmacy.core;

import com.dlmpharmacy.api.AppApiException;
import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;
import jakarta.servlet.http.HttpServletRequest;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Super Admin-controlled role-to-page access configuration. */
@RestController
@RequestMapping("/api/v1/security")
public class SecurityAccessController {
    private final JdbcTemplate db;
    private final OperationContextService context;

    public SecurityAccessController(JdbcTemplate db, OperationContextService context) {
        this.db = db;
        this.context = context;
    }

    private void requireSuperAdmin(HttpServletRequest req) {
        if (req.getUserPrincipal() == null)
            throw new AppApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        context.requirePlatformSuperAdmin(req);
    }

    private UUID userId() {
        Object principal = org.springframework.security.core.context.SecurityContextHolder.getContext()
            .getAuthentication() == null ? null : org.springframework.security.core.context.SecurityContextHolder
            .getContext().getAuthentication().getPrincipal();
        if (!(principal instanceof AuthenticatedPharmacyUser user) || user.id() == null)
            throw new AppApiException(HttpStatus.UNAUTHORIZED, "Authenticated identity is invalid");
        return user.id();
    }

    @GetMapping("/roles")
    public List<Map<String,Object>> roles(HttpServletRequest req) {
        requireSuperAdmin(req);
        return db.queryForList("SELECT id,code,name,description,active FROM roles WHERE business_id=? AND active=TRUE ORDER BY name", context.businessId(req));
    }

    @GetMapping("/pages")
    public List<Map<String,Object>> pages(HttpServletRequest req) {
        requireSuperAdmin(req);
        return db.queryForList("SELECT id,page_code,page_name,description,module,status FROM security_pages WHERE status='ACTIVE' ORDER BY module,page_name");
    }

    @GetMapping("/roles/{roleId}/pages")
    public List<Map<String,Object>> rolePages(@PathVariable long roleId, HttpServletRequest req) {
        requireSuperAdmin(req);
        roleInBusiness(roleId, context.businessId(req));
        return db.queryForList("""
            SELECT sp.page_code,sp.page_name,sp.module,COALESCE(rpp.access_level,'NONE') access_level
            FROM security_pages sp
            LEFT JOIN role_page_permissions rpp ON rpp.page_id=sp.id AND rpp.role_id=?
            WHERE sp.status='ACTIVE'
            ORDER BY sp.module,sp.page_name
            """, roleId);
    }

    @PutMapping("/roles/{roleId}/pages/{pageCode}")
    @Transactional
    public Map<String,Object> save(@PathVariable long roleId, @PathVariable String pageCode,
                                   @RequestBody Map<String,Object> body, HttpServletRequest req) {
        requireSuperAdmin(req);
        roleInBusiness(roleId, context.businessId(req));
        String code = normalizePage(pageCode);
        String level = String.valueOf(body.getOrDefault("accessLevel", "NONE")).trim().toUpperCase(Locale.ROOT);
        if (!Set.of("NONE", "VIEW", "OPERATE").contains(level))
            throw new AppApiException(HttpStatus.BAD_REQUEST, "Access level must be NONE, VIEW or OPERATE");
        if ("ROLE_PERMISSION_MANAGEMENT".equals(code) && !"NONE".equals(level))
            throw new AppApiException(HttpStatus.BAD_REQUEST, "Role & Permission Management is reserved for Platform Super Admin.");
        Map<String,Object> page = one("SELECT id,page_code,page_name FROM security_pages WHERE page_code=? AND status='ACTIVE'", code);
        if (page == null) throw new AppApiException(HttpStatus.NOT_FOUND, "Security page not found: " + code);
        long pageId = ((Number) page.get("id")).longValue();
        Map<String,Object> old = one("SELECT access_level FROM role_page_permissions WHERE role_id=? AND page_id=?", roleId, pageId);
        db.update("""
            INSERT INTO role_page_permissions(role_id,page_id,access_level,created_by,updated_by)
            VALUES(?,?,?,?,?)
            ON CONFLICT(role_id,page_id) DO UPDATE
              SET access_level=EXCLUDED.access_level,updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP
            """, roleId, pageId, level, userId(), userId());
        audit(req, pageId, "UPDATE", Map.of("roleId", roleId, "pageCode", code,
            "oldAccessLevel", old == null ? "NONE" : old.get("access_level"), "newAccessLevel", level));
        return db.queryForMap("SELECT sp.page_code,sp.page_name,rpp.access_level,rpp.updated_at FROM role_page_permissions rpp JOIN security_pages sp ON sp.id=rpp.page_id WHERE rpp.role_id=? AND rpp.page_id=?", roleId, pageId);
    }

    @PutMapping("/roles/{roleId}/permissions")
    @Transactional
    public Map<String,Object> saveAll(@PathVariable long roleId, @RequestBody Map<String,Object> body, HttpServletRequest req) {
        requireSuperAdmin(req);
        roleInBusiness(roleId, context.businessId(req));
        Object raw = body.get("pages");
        if (!(raw instanceof Map<?,?> requested))
            throw new AppApiException(HttpStatus.BAD_REQUEST, "A page permission map is required");
        List<Map<String,Object>> registry = db.queryForList("SELECT id,page_code FROM security_pages WHERE status='ACTIVE'");
        Map<String,Long> ids = new HashMap<>();
        for (Map<String,Object> row : registry) ids.put(String.valueOf(row.get("page_code")), ((Number)row.get("id")).longValue());
        UUID actor = userId();
        int changed = 0;
        for (Map.Entry<?,?> entry : requested.entrySet()) {
            String code = normalizePage(String.valueOf(entry.getKey()));
            if (!ids.containsKey(code)) throw new AppApiException(HttpStatus.BAD_REQUEST, "Unknown page code: " + code);
            String level = String.valueOf(entry.getValue()).trim().toUpperCase(Locale.ROOT);
            if (!Set.of("NONE", "VIEW", "OPERATE").contains(level))
                throw new AppApiException(HttpStatus.BAD_REQUEST, "Invalid access level for " + code);
            if ("ROLE_PERMISSION_MANAGEMENT".equals(code) && !"NONE".equals(level))
                throw new AppApiException(HttpStatus.BAD_REQUEST, "Role & Permission Management is reserved for Platform Super Admin.");
            Long pageId = ids.get(code);
            Map<String,Object> old = one("SELECT access_level FROM role_page_permissions WHERE role_id=? AND page_id=?", roleId, pageId);
            String previous = old == null ? "NONE" : String.valueOf(old.get("access_level"));
            if (previous.equals(level)) continue;
            db.update("""
                INSERT INTO role_page_permissions(role_id,page_id,access_level,created_by,updated_by)
                VALUES(?,?,?,?,?) ON CONFLICT(role_id,page_id) DO UPDATE
                SET access_level=EXCLUDED.access_level,updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP
                """, roleId, pageId, level, actor, actor);
            audit(req, pageId, "UPDATE", Map.of("roleId", roleId, "pageCode", code,
                "oldAccessLevel", previous, "newAccessLevel", level));
            changed++;
        }
        return Map.of("roleId", roleId, "updatedPages", changed, "message", "Role permissions saved");
    }

    @GetMapping("/matrix")
    public List<Map<String,Object>> matrix(HttpServletRequest req) {
        requireSuperAdmin(req);
        return db.queryForList("""
            SELECT r.id role_id,r.code role_code,r.name role_name,sp.page_code,sp.page_name,sp.module,
                   COALESCE(rpp.access_level,'NONE') access_level
            FROM roles r CROSS JOIN security_pages sp
            LEFT JOIN role_page_permissions rpp ON rpp.role_id=r.id AND rpp.page_id=sp.id
            WHERE r.business_id=? AND r.active=TRUE AND sp.status='ACTIVE'
            ORDER BY sp.module,sp.page_name,r.name
            """, context.businessId(req));
    }

    @PostMapping("/roles/{roleId}/pages/{pageCode}/copy-from/{sourceRoleId}")
    @Transactional
    public Map<String,Object> copyFromRole(@PathVariable long roleId, @PathVariable String pageCode,
                                           @PathVariable long sourceRoleId, HttpServletRequest req) {
        requireSuperAdmin(req);
        long businessId = context.businessId(req);
        roleInBusiness(roleId, businessId);
        roleInBusiness(sourceRoleId, businessId);
        String code = normalizePage(pageCode);
        if ("ROLE_PERMISSION_MANAGEMENT".equals(code))
            throw new AppApiException(HttpStatus.BAD_REQUEST, "Role & Permission Management is reserved for Platform Super Admin.");
        Map<String,Object> page = one("SELECT id FROM security_pages WHERE page_code=? AND status='ACTIVE'", code);
        if (page == null) throw new AppApiException(HttpStatus.NOT_FOUND, "Security page not found: " + code);
        long pageId = ((Number) page.get("id")).longValue();
        Map<String,Object> source = one("SELECT access_level FROM role_page_permissions WHERE role_id=? AND page_id=?", sourceRoleId, pageId);
        if (source == null) throw new AppApiException(HttpStatus.NOT_FOUND, "Source role has no saved configuration for this page");
        String level = String.valueOf(source.get("access_level"));
        db.update("""
            INSERT INTO role_page_permissions(role_id,page_id,access_level,created_by,updated_by)
            VALUES(?,?,?,?,?) ON CONFLICT(role_id,page_id) DO UPDATE
            SET access_level=EXCLUDED.access_level,updated_by=EXCLUDED.updated_by,updated_at=CURRENT_TIMESTAMP
            """, roleId, pageId, level, userId(), userId());
        audit(req, pageId, "COPY_FROM_ROLE", Map.of("roleId", roleId, "sourceRoleId", sourceRoleId, "pageCode", code, "accessLevel", level));
        return db.queryForMap("SELECT sp.page_code,sp.page_name,rpp.access_level FROM role_page_permissions rpp JOIN security_pages sp ON sp.id=rpp.page_id WHERE rpp.role_id=? AND rpp.page_id=?", roleId, pageId);
    }

    @GetMapping("/effective-access")
    public Map<String,Object> effectiveAccess(HttpServletRequest req) {
        if (req.getUserPrincipal() == null) throw new AppApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        UUID uid = context.userId(req);
        boolean superAdmin = context.isPlatformSuperAdmin(req);
        List<Map<String,Object>> rows = db.queryForList("""
            SELECT sp.page_code,COALESCE(ua.access_level,'NONE') access_level
            FROM security_pages sp
            LEFT JOIN (
              SELECT sp2.page_code,
                     CASE COALESCE(MAX(CASE rpp.access_level WHEN 'OPERATE' THEN 2 WHEN 'VIEW' THEN 1 ELSE 0 END),0)
                       WHEN 2 THEN 'OPERATE' WHEN 1 THEN 'VIEW' ELSE 'NONE' END access_level
              FROM role_page_permissions rpp
              JOIN security_pages sp2 ON sp2.id=rpp.page_id AND sp2.status='ACTIVE'
              JOIN user_roles ur ON ur.role_id=rpp.role_id AND ur.user_id=?
              JOIN roles r ON r.id=ur.role_id AND r.business_id=? AND r.active=TRUE
              JOIN app_users u ON u.id=ur.user_id AND u.business_id=r.business_id AND u.active=TRUE AND u.account_status='ACTIVE'
              GROUP BY sp2.page_code
            ) ua ON ua.page_code=sp.page_code
            WHERE sp.status='ACTIVE'
            ORDER BY sp.page_code
            """, uid, context.businessId(req));
        Map<String,Object> pages = new LinkedHashMap<>();
        for (Map<String,Object> row : rows) {
            String level = superAdmin ? "OPERATE" : String.valueOf(row.get("access_level"));
            pages.put(String.valueOf(row.get("page_code")), Map.of(
                "accessLevel", level, "view", !"NONE".equals(level), "operate", "OPERATE".equals(level)));
        }
        return Map.of("username", req.getUserPrincipal().getName(), "superAdmin", superAdmin, "pages", pages);
    }

    private void roleInBusiness(long roleId, long businessId) {
        Boolean ok = db.queryForObject("SELECT EXISTS(SELECT 1 FROM roles WHERE id=? AND business_id=? AND active=TRUE)", Boolean.class, roleId, businessId);
        if (!Boolean.TRUE.equals(ok)) throw new AppApiException(HttpStatus.NOT_FOUND, "Role not found");
    }
    private String normalizePage(String value) {
        if (value == null || !value.matches("[A-Za-z0-9_]{1,80}")) throw new AppApiException(HttpStatus.BAD_REQUEST, "Invalid page code");
        return value.toUpperCase(Locale.ROOT);
    }
    private Map<String,Object> one(String sql, Object... args) {
        try { return db.queryForMap(sql, args); } catch (org.springframework.dao.EmptyResultDataAccessException ex) { return null; }
    }
    private void audit(HttpServletRequest req, long pageId, String action, Map<String,Object> details) {
        long businessId = context.businessId(req);
        long branchId = context.activeBranchId(req);
        try {
            String json = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(details);
            db.update("INSERT INTO audit_events(business_id,branch_id,user_id,entity_type,entity_id,action,details) VALUES(?,?,?,'ROLE_PAGE_ACCESS',?,?,?::jsonb)",
                businessId, branchId, userId(), pageId, action, json);
        } catch (com.fasterxml.jackson.core.JsonProcessingException ex) {
            throw new AppApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to audit permission change");
        }
    }
}
