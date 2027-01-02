package com.dlmpharmacy.setup;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** One-time bootstrap for a brand-new Pharmacy database. */
@RestController
@ConditionalOnProperty(prefix = "dlm.pharmacy.first-run-setup", name = "enabled", havingValue = "true")
@RequestMapping("/api/v1/setup")
public class FirstRunSetupController {
    private final JdbcTemplate db;
    private final PasswordEncoder passwordEncoder;

    public FirstRunSetupController(JdbcTemplate db, PasswordEncoder passwordEncoder) {
        this.db = db;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        String state = db.queryForObject(
            "SELECT setup_status FROM platform_setup_state WHERE singleton_id=1", String.class);
        return Map.of("configured", "CONFIGURED".equals(state), "setupStatus", state);
    }

    @PostMapping("/first-admin")
    @Transactional
    public Map<String, Object> configure(@Valid @RequestBody FirstAdminRequest request) {
        // Serializes competing first-run requests. The losing request observes CONFIGURED.
        String state = db.queryForObject(
            "SELECT setup_status FROM platform_setup_state WHERE singleton_id=1 FOR UPDATE", String.class);
        if (!"NOT_CONFIGURED".equals(state)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Initial setup has already been completed.");
        }
        Integer existingAdmins = db.queryForObject(
            "SELECT COUNT(*) FROM platform_super_admins WHERE active=TRUE", Integer.class);
        if (existingAdmins != null && existingAdmins > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A platform administrator already exists.");
        }

        String businessName = request.businessName().trim();
        String businessPhone = request.businessPhone().trim();
        String businessEmail = request.businessEmail().trim().toLowerCase(Locale.ROOT);
        String branchName = request.branchName().trim();
        String branchPhone = request.branchPhone().trim();
        String branchEmail = request.branchEmail().trim().toLowerCase(Locale.ROOT);
        String username = request.username().trim();
        String email = request.adminEmail().trim().toLowerCase(Locale.ROOT);
        String firstName = request.firstName().trim();
        String lastName = request.lastName() == null ? "" : request.lastName().trim();

        if (!username.matches("[A-Za-z0-9._-]{3,120}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Username must be 3–120 characters and use only letters, numbers, dot, underscore or hyphen.");
        }
        if (request.password().length() < 12
            || !request.password().matches(".*[a-z].*")
            || !request.password().matches(".*[A-Z].*")
            || !request.password().matches(".*[0-9].*")
            || !request.password().matches(".*[^A-Za-z0-9].*")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Password must be at least 12 characters and include upper-case, lower-case, number and symbol characters.");
        }
        if (db.queryForObject("SELECT EXISTS(SELECT 1 FROM app_users WHERE LOWER(username)=LOWER(?))", Boolean.class, username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The requested username is already in use.");
        }

        Long businessId = db.queryForObject(
            "INSERT INTO businesses(name,legal_name,phone,email) VALUES(?,?,?,?) RETURNING id",
            Long.class, businessName, businessName, businessPhone, businessEmail);
        Long branchId = db.queryForObject(
            "INSERT INTO branches(business_id,code,name,phone,email,branch_type) VALUES(?,'MAIN',?,?,?,?) RETURNING id",
            Long.class, businessId, branchName, branchPhone, branchEmail, "RETAIL");
        // The setup request has no authenticated Active Branch yet; bind the new MAIN branch
        // explicitly for the setup transaction so the audit row satisfies forced branch RLS.
        db.queryForObject("SELECT set_config('dlm.active_business_id', ?, TRUE)", String.class, Long.toString(businessId));
        db.queryForObject("SELECT set_config('dlm.active_branch_id', ?, TRUE)", String.class, Long.toString(branchId));
        db.queryForObject("SELECT set_config('dlm.active_branch_can_view', 'true', TRUE)", String.class);
        db.queryForObject("SELECT set_config('dlm.active_branch_can_operate', 'true', TRUE)", String.class);
        // Seed the agreed initial Pharmacy role catalogue for this new business.
        db.update("INSERT INTO roles(business_id,code,name,description,system_role,active) VALUES(?,'ADMIN','Admin','Business administration within assigned branch scope',TRUE,TRUE) ON CONFLICT(business_id,code) DO NOTHING", businessId);
        db.update("INSERT INTO roles(business_id,code,name,description,system_role,active) VALUES(?,'PHARMACIST','Pharmacist','Pharmacy dispensing and stock operations',FALSE,TRUE) ON CONFLICT(business_id,code) DO NOTHING", businessId);
        db.update("INSERT INTO roles(business_id,code,name,description,system_role,active) VALUES(?,'DELIVERY_EXECUTIVE','Delivery Executive','Assigned delivery operations',FALSE,TRUE) ON CONFLICT(business_id,code) DO NOTHING", businessId);
        db.update("INSERT INTO roles(business_id,code,name,description,system_role,active) VALUES(?,'ACCOUNTANT','Accountant','Pharmacy accounting and financial operations',FALSE,TRUE) ON CONFLICT(business_id,code) DO NOTHING", businessId);
        db.update("INSERT INTO roles(business_id,code,name,description,system_role,active) VALUES(?,'INVENTORY_MANAGER','Inventory Manager','Inventory and stock control',FALSE,TRUE) ON CONFLICT(business_id,code) DO NOTHING", businessId);
        db.update("INSERT INTO roles(business_id,code,name,description,system_role,active) VALUES(?,'STORE_MANAGER','Store Manager','Store and branch operations',FALSE,TRUE) ON CONFLICT(business_id,code) DO NOTHING", businessId);
        // The first account is a Business Admin for its initial business.
        // Platform-wide authority is represented only by platform_super_admins.
        Long roleId = db.queryForObject(
            "SELECT id FROM roles WHERE business_id=? AND code='ADMIN' AND active=TRUE",
            Long.class, businessId);
        UUID userId = db.queryForObject(
            "INSERT INTO app_users(business_id,username,email,password_hash,first_name,last_name,phone,active,account_status,password_change_required) VALUES(?,?,?,?,?,?,?,TRUE,'ACTIVE',FALSE) RETURNING id",
            UUID.class, businessId, username, email, passwordEncoder.encode(request.password()), firstName,
            lastName.isBlank() ? null : lastName, request.adminPhone() == null ? null : request.adminPhone().trim());
        db.update("INSERT INTO user_roles(user_id,role_id) VALUES(?,?)", userId, roleId);
        db.update("INSERT INTO user_branch_access(user_id,branch_id,is_default,can_operate,can_view) VALUES(?,?,TRUE,TRUE,TRUE)", userId, branchId);
        db.update("INSERT INTO platform_super_admins(user_id,active) VALUES(?,TRUE)", userId);
        db.update("INSERT INTO audit_events(business_id,branch_id,user_id,entity_type,entity_id,action,details) VALUES(?,?,?,'PLATFORM_SETUP',?,'FIRST_SUPER_ADMIN_CREATED',jsonb_build_object('businessName',?,'branchCode','MAIN'))",
            businessId, branchId, userId, businessId, businessName);
        db.update("UPDATE platform_setup_state SET setup_status='CONFIGURED',configured_at=CURRENT_TIMESTAMP,configured_by=? WHERE singleton_id=1 AND setup_status='NOT_CONFIGURED'", userId);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("configured", true);
        result.put("businessId", businessId);
        result.put("branchId", branchId);
        result.put("superAdminUserId", userId);
        result.put("message", "Initial setup completed. Sign in using the Platform Super Admin account you created.");
        return result;
    }

    public record FirstAdminRequest(
        @NotBlank @Size(max = 200) String businessName,
        @NotBlank @Size(max = 30) String businessPhone,
        @NotBlank @Email @Size(max = 200) String businessEmail,
        @NotBlank @Size(max = 200) String branchName,
        @NotBlank @Size(max = 30) String branchPhone,
        @NotBlank @Email @Size(max = 200) String branchEmail,
        @NotBlank @Size(max = 120) String username,
        @NotBlank @Email @Size(max = 200) String adminEmail,
        @NotBlank @Size(max = 100) String firstName,
        @Size(max = 100) String lastName,
        @Size(max = 30) String adminPhone,
        @NotBlank @Size(max = 128) String password
    ) {}
}
