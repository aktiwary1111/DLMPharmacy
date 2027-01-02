package com.dlmpharmacy.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import com.dlmpharmacy.core.OperationContextService;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final OperationContextService operationContext;
    private final PasswordResetService passwordResetService;
    private final CsrfTokenRepository csrfTokenRepository;
    public AuthController(AuthenticationManager authenticationManager, SecurityContextRepository securityContextRepository,
                          JdbcTemplate jdbcTemplate, PasswordEncoder passwordEncoder, OperationContextService operationContext,
                          PasswordResetService passwordResetService, CsrfTokenRepository csrfTokenRepository) {
        this.authenticationManager = authenticationManager; this.securityContextRepository = securityContextRepository;
        this.jdbcTemplate = jdbcTemplate; this.passwordEncoder = passwordEncoder; this.operationContext = operationContext; this.passwordResetService = passwordResetService; this.csrfTokenRepository = csrfTokenRepository;
    }

    @GetMapping("/csrf")
    public ResponseEntity<?> csrf(CsrfToken csrfToken, HttpServletRequest request) {
        // Establish a real anonymous session before login so the browser can
        // verify that the session identifier is rotated at authentication.
        request.getSession(true);
        return ResponseEntity.ok(Map.of("headerName", csrfToken.getHeaderName(), "token", csrfToken.getToken()));
    }

    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        return authenticate(request, httpRequest, httpResponse);
    }

    /** Safe non-JavaScript fallback: accept credentials in a POST body, never a query string. */
    @PostMapping(value = "/login", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<?> loginForm(@RequestParam String username, @RequestParam String password,
                                       HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String identifierType = httpRequest.getParameter("loginIdentifierType");
        return authenticate(new LoginRequest(username, password, identifierType), httpRequest, httpResponse);
    }

    private ResponseEntity<?> authenticate(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        String identifierType = request.loginIdentifierType() == null || request.loginIdentifierType().isBlank()
            ? "EMPLOYEE_ID" : request.loginIdentifierType().trim().toUpperCase(java.util.Locale.ROOT);
        if (!List.of("EMPLOYEE_ID", "MOBILE").contains(identifierType)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Select Employee ID or Mobile Number."));
        }
        if (!employeeIdentifierSelectionAllowed(request.username(), identifierType)) {
            return ResponseEntity.status(401).body(Map.of("message", "Incorrect username or password. Please try again."));
        }
        final Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.username(), request.password()));
        } catch (org.springframework.security.core.AuthenticationException ex) {
            return ResponseEntity.status(401).body(Map.of("message", "Incorrect username or password. Please try again."));
        }
        // Rotate any pre-authentication session identifier before persisting the
        // authenticated SecurityContext. changeSessionId preserves legitimate
        // anonymous-session attributes while preventing session fixation.
        httpRequest.getSession(true);
        httpRequest.changeSessionId();

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        // Authentication is a trust-boundary transition. Discard the anonymous
        // CSRF token; the browser obtains a fresh token for the authenticated session.
        csrfTokenRepository.saveToken(null, httpRequest, httpResponse);
        UUID userId = authenticatedUserId(authentication);
        jdbcTemplate.update("UPDATE app_users SET last_login_at=CURRENT_TIMESTAMP WHERE id=?", userId);
        List<String> roles = authentication.getAuthorities().stream().map(GrantedAuthority::getAuthority).sorted().toList();
        List<Map<String, Object>> branches = operationContext.authorizedBranches(httpRequest);
        Boolean reportingOnly = jdbcTemplate.queryForObject("SELECT reporting_only FROM app_users WHERE id=?", Boolean.class, userId);
        Boolean passwordChangeRequired = jdbcTemplate.queryForObject("SELECT password_change_required FROM app_users WHERE id=?", Boolean.class, userId);
        boolean superAdmin = roles.stream().anyMatch(x -> x.equalsIgnoreCase("ROLE_SUPER_ADMIN") || x.equalsIgnoreCase("SUPER_ADMIN"));
        if (branches.isEmpty() && !(Boolean.TRUE.equals(reportingOnly) && superAdmin)) {
            SecurityContextHolder.clearContext();
            HttpSession session = httpRequest.getSession(false);
            if (session != null) session.invalidate();
            return ResponseEntity.status(403).body(Map.of("message", "No authorised operating branch is assigned. A reporting-only Super Admin account is required for branchless access."));
        }
        Map<String, Object> defaultBranch = branches.isEmpty() ? null : branches.stream().filter(b -> Boolean.TRUE.equals(b.get("is_default"))).findFirst().orElse(branches.get(0));
        if (branches.size() == 1) operationContext.setActiveBranch(httpRequest, ((Number) defaultBranch.get("id")).longValue());
        Map<String,Object> loginResponse = new java.util.LinkedHashMap<>();
        loginResponse.put("authenticated", true);
        loginResponse.put("user", Map.of("id", userId, "username", authentication.getName(), "roles", roles));
        loginResponse.put("businessId", operationContext.businessId(httpRequest));
        loginResponse.put("activeBranchSelectionRequired", branches.size() > 1);
        loginResponse.put("reportingOnly", Boolean.TRUE.equals(reportingOnly));
        loginResponse.put("passwordChangeRequired", Boolean.TRUE.equals(passwordChangeRequired));
        loginResponse.put("activeBranch", branches.size() == 1 ? defaultBranch : null);
        loginResponse.put("defaultBranch", defaultBranch);
        loginResponse.put("branches", branches);
        return ResponseEntity.ok(loginResponse);
    }

    @PostMapping("/active-branch")
    public ResponseEntity<?> selectActiveBranch(@RequestBody ActiveBranchRequest request, HttpServletRequest httpRequest) {
        if (httpRequest.getUserPrincipal() == null) return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        if (request == null || request.branchId() == null || request.branchId() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Active Branch is required"));
        }
        operationContext.setActiveBranch(httpRequest, request.branchId());
        return ResponseEntity.ok(Map.of("activeBranch", operationContext.snapshot(httpRequest).get("activeBranch"),
            "activeBranchId", request.branchId(), "context", operationContext.snapshot(httpRequest)));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        SecurityContextHolder.clearContext();
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        csrfTokenRepository.saveToken(null, request, response);
        return ResponseEntity.ok(Map.of("loggedOut", true));
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(HttpServletRequest request) {
        if (request.getUserPrincipal() == null) return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        request.getSession(true).setMaxInactiveInterval(30 * 60);
        return ResponseEntity.ok(Map.of("refreshed", true, "expiresInSeconds", 1800));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication, HttpServletRequest request) {
        if (authentication == null || !authentication.isAuthenticated()) return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        UUID userId = authenticatedUserId(authentication);
        List<String> roles = authentication.getAuthorities().stream().map(GrantedAuthority::getAuthority).sorted().toList();
        HttpSession session = request.getSession(false);
        Object active = session == null ? null : session.getAttribute(OperationContextService.ACTIVE_BRANCH_SESSION_KEY);
        Map<String,Object> result = new java.util.LinkedHashMap<>();
        Map<String,Object> account = jdbcTemplate.queryForMap(
            "SELECT email, phone, active, account_status FROM app_users WHERE id=?", userId);
        List<Map<String,Object>> branches = operationContext.authorizedBranches(request);
        Map<String,Object> defaultBranch = branches.stream()
            .filter(branch -> Boolean.TRUE.equals(branch.get("is_default"))).findFirst().orElse(null);
        Map<String,Object> activeBranch = null;
        if (active instanceof Number branchId) {
            activeBranch = branches.stream()
                .filter(branch -> ((Number) branch.get("id")).longValue() == branchId.longValue())
                .findFirst().orElse(null);
        }
        boolean platformSuperAdmin = operationContext.isPlatformSuperAdmin(request);
        result.put("id", userId); result.put("username", authentication.getName()); result.put("roles", roles);
        result.put("email", account.get("email")); result.put("mobile", account.get("phone"));
        result.put("active", account.get("active")); result.put("accountStatus", account.get("account_status"));
        result.put("roleLabel", platformSuperAdmin ? "Platform Super Admin" : roles);
        result.put("businessId", operationContext.businessId(request)); result.put("activeBranchId", active);
        result.put("activeBranch", activeBranch); result.put("defaultBranch", defaultBranch);
        result.put("authorizedBranches", branches);
        result.put("reportingOnly", Boolean.TRUE.equals(jdbcTemplate.queryForObject("SELECT reporting_only FROM app_users WHERE id=?", Boolean.class, userId)));
        return ResponseEntity.ok(result);
    }

    @GetMapping("/session")
    public ResponseEntity<?> session(Authentication authentication) {
        boolean authenticated = authentication != null && authentication.isAuthenticated();
        if (!authenticated) return ResponseEntity.ok(Map.of("authenticated", false));
        return ResponseEntity.ok(Map.of("authenticated", true, "username", authentication.getName()));
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                             Authentication authentication,
                                             HttpServletRequest httpRequest,
                                             HttpServletResponse httpResponse) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        UUID userId = authenticatedUserId(authentication);
        String currentHash = jdbcTemplate.queryForObject("SELECT password_hash FROM app_users WHERE id=?", String.class, userId);
        if (!passwordEncoder.matches(request.currentPassword(), currentHash))
            return ResponseEntity.badRequest().body(Map.of("message", "Current password is incorrect"));

        String updatedHash = passwordEncoder.encode(request.newPassword());
        jdbcTemplate.update("UPDATE app_users SET password_hash=?, password_change_required=FALSE, updated_at=CURRENT_TIMESTAMP WHERE id=?",
                updatedHash, userId);

        // Preserve only the session that performed the password change by
        // refreshing its immutable principal with the new password version.
        // Every other session retains the old hash and is revoked by
        // PasswordVersionSessionFilter on its next request, across all replicas.
        if (!(authentication.getPrincipal() instanceof AuthenticatedPharmacyUser user))
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException(
                    "Authenticated identity is unavailable");
        AuthenticatedPharmacyUser updatedUser = new AuthenticatedPharmacyUser(
                user.id(), user.username(), updatedHash, user.active(), user.accountStatus(), user.authorities());
        Authentication updatedAuthentication = UsernamePasswordAuthenticationToken.authenticated(
                updatedUser, null, updatedUser.getAuthorities());
        SecurityContext updatedContext = SecurityContextHolder.createEmptyContext();
        updatedContext.setAuthentication(updatedAuthentication);
        SecurityContextHolder.setContext(updatedContext);
        securityContextRepository.saveContext(updatedContext, httpRequest, httpResponse);
        return ResponseEntity.ok(Map.of("changed", true));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        try {
            passwordResetService.requestReset(request.usernameOrEmail());
        } catch (Exception ex) {
            // Keep account existence and mail delivery status private to avoid enumeration.
            org.slf4j.LoggerFactory.getLogger(AuthController.class)
                .warn("Password reset request could not be delivered; check configured SMTP and backend logs.");
        }
        return ResponseEntity.ok(Map.of("accepted", true, "message", "If the account exists and has a registered email, reset instructions will be delivered."));
    }

    /** Sends a diagnostic message only to the authenticated user's own registered email. */
    @PostMapping("/email-delivery-test")
    public ResponseEntity<?> testEmailDelivery(HttpServletRequest request) {
        passwordResetService.sendDeliveryTest(operationContext.userId(request));
        return ResponseEntity.ok(Map.of("sent", true, "message", "The test email was accepted by the configured SMTP server. Check your registered inbox and spam folder."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.ok(Map.of("changed", true, "message", "Password reset successfully. Sign in with your new password."));
    }


    /**
     * Enforces the identifier type selected on the login page for employee accounts.
     * Established non-employee and Platform Super Admin usernames remain unchanged.
     */
    private boolean employeeIdentifierSelectionAllowed(String identifier, String identifierType) {
        return LoginLookupScope.read(jdbcTemplate, () -> identifierSelectionAllowed(identifier, identifierType));
    }

    private boolean identifierSelectionAllowed(String identifier, String identifierType) {
        if (identifier == null || identifier.isBlank()) return false;
        String value = identifier.trim();
        Boolean establishedUsername = jdbcTemplate.queryForObject("""
            SELECT EXISTS (
                SELECT 1 FROM app_users u
                WHERE LOWER(u.username)=LOWER(?)
                  AND (NOT EXISTS (SELECT 1 FROM pharmacy_staff e WHERE e.login_user_id=u.id)
                       OR EXISTS (SELECT 1 FROM platform_super_admins p WHERE p.user_id=u.id AND p.active=TRUE))
            )
            """, Boolean.class, value);
        if (Boolean.TRUE.equals(establishedUsername)) return true;

        try {
            Boolean employeeAlias = jdbcTemplate.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM app_users u JOIN pharmacy_staff e ON e.login_user_id=u.id
                    WHERE LOWER(e.employee_id)=LOWER(?)
                       OR (regexp_replace(COALESCE(e.mobile,''),'[^0-9]','','g')=regexp_replace(?,'[^0-9]','','g')
                           AND length(regexp_replace(?,'[^0-9]','','g'))>=8)
                )
                """, Boolean.class, value, value, value);
            if (!Boolean.TRUE.equals(employeeAlias)) return true;

            return Boolean.TRUE.equals(jdbcTemplate.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM app_users u JOIN pharmacy_staff e ON e.login_user_id=u.id
                    WHERE ((?='EMPLOYEE_ID' AND LOWER(e.employee_id)=LOWER(?))
                        OR (?='MOBILE' AND regexp_replace(COALESCE(e.mobile,''),'[^0-9]','','g')=regexp_replace(?,'[^0-9]','','g')
                            AND length(regexp_replace(?,'[^0-9]','','g'))>=8))
                      AND u.login_identifiers @> ARRAY[?]::TEXT[]
                )
                """, Boolean.class, identifierType, value, identifierType, value, value, identifierType));
        } catch (org.springframework.dao.DataAccessException ex) {
            // Let V2UserDetailsService return its existing migration-specific message
            // if the additive login_identifiers migration has not been applied yet.
            String message = ex.getMessage();
            if (message != null && message.toLowerCase(java.util.Locale.ROOT).contains("login_identifiers")) return true;
            throw ex;
        }
    }

    private UUID authenticatedUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthenticatedPharmacyUser user))
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Authenticated identity is unavailable");
        return user.id();
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password, String loginIdentifierType) {
        public LoginRequest(String username, String password) { this(username, password, "EMPLOYEE_ID"); }
    }
    public record ActiveBranchRequest(Long branchId) {}
    public record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank @Size(min=8,max=128) String newPassword) {}
    public record ForgotPasswordRequest(@NotBlank String usernameOrEmail) {}
    public record ResetPasswordRequest(@NotBlank String token, @NotBlank @Size(min=12,max=128) String newPassword) {}
}
