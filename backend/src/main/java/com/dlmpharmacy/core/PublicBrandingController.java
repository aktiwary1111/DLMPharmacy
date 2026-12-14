package com.dlmpharmacy.core;

import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PublicBrandingController {
    private final JdbcTemplate db;
    public PublicBrandingController(JdbcTemplate db) { this.db = db; }

    @GetMapping("/api/public/branding")
    public Map<String,Object> branding() {
        return Map.ofEntries(
            Map.entry("clinic_name", "DLM Pharmacy"),
            Map.entry("login_strapline", "DLM Pharmacy Management"),
            Map.entry("login_eyebrow", "WELCOME BACK"),
            Map.entry("login_subtitle", "Sign in to manage pharmacy operations, inventory, purchases, billing and reports."),
            Map.entry("login_hero_title", "Simplifying Pharmacy Operations"),
            Map.entry("login_hero_text", "Manage products, stock, suppliers and billing with secure, branch-aware workflows."),
            Map.entry("login_help_text", "Need Help?"),
            Map.entry("login_password_help", "If you cannot sign in, contact your business administrator for a secure password reset."),
            Map.entry("login_secure_line", "Secure | Reliable | Always On"),
            Map.entry("login_security_notice", "This system is for authorized pharmacy users only. All activity is logged for security."),
            Map.entry("login_footer_text", "All rights reserved."),
            Map.entry("login_show_password_label", "Show"),
            Map.entry("login_hide_password_label", "Hide"),
            Map.entry("login_username_label", "Username"),
            Map.entry("login_password_label", "Password"),
            Map.entry("login_remember_label", "Remember me"),
            Map.entry("login_forgot_label", "Forgot password?"),
            Map.entry("login_signin_label", "Sign in"),
            Map.entry("login_invalid_message", "Incorrect username or password. Please try again."),
            Map.entry("login_features", "Medicine Master|Maintain product records\nInventory|Track batches and stock\nPurchases|Manage suppliers and GRN\nBilling|Fast pharmacy POS\nAlerts|Stock and expiry control\nReports|Sales and stock insights"),
            Map.entry("login_values", "Accurate Stock|Batch-wise inventory\nReliable Billing|Clear tax invoices\nControlled Access|Secure pharmacy operations"),
            Map.entry("address", "Main Branch"),
            Map.entry("phone", ""),
            Map.entry("email", ""),
            Map.entry("timings", "")
        );
    }
}
