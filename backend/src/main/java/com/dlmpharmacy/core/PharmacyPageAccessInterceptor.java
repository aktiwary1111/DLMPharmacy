package com.dlmpharmacy.core;

import com.dlmpharmacy.api.AppApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Fail-closed mapping from Pharmacy APIs to the menu/submenu permissions that own or consume them. */
@Component
public class PharmacyPageAccessInterceptor implements HandlerInterceptor {
    private final AuthorizationService authorization;
    public PharmacyPageAccessInterceptor(AuthorizationService authorization) { this.authorization = authorization; }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String path = request.getRequestURI();
        if (!path.startsWith("/api/v1/pharmacy/")) return true;
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) return true;
        if (authorization.passwordChangeRequired(request)) throw new AppApiException(HttpStatus.FORBIDDEN,
            "A temporary password is active. Change your password before using Pharmacy features.");
        String method = request.getMethod().toUpperCase(Locale.ROOT);
        String level = ("GET".equals(method) || "HEAD".equals(method)) ? "VIEW" : "OPERATE";
        List<String> owners = pagesFor(path, method, request.getHeader("X-DLM-Workflow"));
        if (owners.isEmpty()) throw new AppApiException(HttpStatus.FORBIDDEN,
            "This Pharmacy API endpoint has no registered menu permission. Access is denied until it is mapped.");
        boolean allowed = owners.stream().anyMatch(page -> authorization.hasPageLevel(request, page,
            requiresOperateForSharedWorkflow(path, method, page) ? "OPERATE" : level));
        if (!allowed) throw new AppApiException(HttpStatus.FORBIDDEN,
            "You do not have " + level + " access to the page that owns this Pharmacy operation.");
        return true;
    }

    private boolean requiresOperateForSharedWorkflow(String path, String method, String page) {
        if (!("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method))) return false;
        String p = path.toLowerCase(Locale.ROOT);
        if ("BILLING".equals(page) && (p.endsWith("/profile") || p.contains("/medicines") || p.contains("/customers")
            || p.contains("/doctors") || p.contains("/staff") || p.contains("/inventory") || p.contains("/suppliers") || p.contains("/customer-categories"))) return true;
        if ("PURCHASE_INVOICES".equals(page) && (p.contains("/medicines") || p.contains("/suppliers"))) return true;
        if ("OPENING_STOCK".equals(page) && p.contains("/medicines")) return true;
        if ("BLOCKED_STOCK".equals(page) && p.contains("/inventory/available-batches")) return true;
        if ("PURCHASE_RETURNS".equals(page) && p.contains("/purchases")) return true;
        if ("USER_MANAGEMENT".equals(page) && p.contains("/business-admin/branches")) return true;
        if ("GST_REGISTRATIONS".equals(page) && p.contains("/business-admin/branches")) return true;
        return "BRANCH_MANAGEMENT".equals(page) && p.contains("/business-admin/gst");
    }

    static List<String> pagesFor(String path, String method, String workflow) {
        String p = path.toLowerCase(Locale.ROOT);
        boolean read = "GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method);
        if (p.contains("/dashboard/summary")) return List.of("DASHBOARD");
        if (p.contains("/business-admin/loyalty-settings")) return List.of("BUSINESS_PROFILE");
        if (p.contains("/business-admin/business")) return List.of("BUSINESS_PROFILE");
        if (p.endsWith("/profile")) return read ? List.of("BUSINESS_PROFILE", "BILLING") : List.of("BUSINESS_PROFILE");
        if (p.contains("/business-admin/gst")) return read
            ? List.of("GST_REGISTRATIONS", "BRANCH_MANAGEMENT") : List.of("GST_REGISTRATIONS");
        if (p.contains("/business-admin/branches")) return read
            ? List.of("BRANCH_MANAGEMENT", "GST_REGISTRATIONS", "USER_MANAGEMENT") : List.of("BRANCH_MANAGEMENT");
        if (p.contains("/business-admin/employees")) return List.of("EMPLOYEES");
        if (p.contains("/business-admin/admin-users")) return List.of("USER_MANAGEMENT");
        if (p.contains("/procurement")) return List.of("PURCHASE_INVOICES");
        if (p.contains("/suppliers/") && p.endsWith("/payments")) return List.of("PURCHASE_INVOICES");
        if (p.contains("/purchase-returns") || (p.contains("/suppliers/") && p.endsWith("/ledger"))) return List.of("PURCHASE_RETURNS");
        if (p.contains("/purchases")) return read ? List.of("PURCHASE_INVOICES", "PURCHASE_RETURNS") : List.of("PURCHASE_INVOICES");
        if (p.contains("/opening-stock")) return List.of("OPENING_STOCK");
        if (p.contains("/blocked-stock")) return List.of("BLOCKED_STOCK");
        if (p.contains("/medicine-bulk") || p.contains("/medicine-catalogue")) return List.of("MEDICINE_MASTER");
        if (p.contains("/inventory/alerts")) return List.of("STOCK_ALERTS");
        if (p.contains("/inventory/available-batches")) return read
            ? List.of("INVENTORY", "BILLING", "BLOCKED_STOCK") : List.of("INVENTORY");
        if (p.endsWith("/inventory") || p.endsWith("/inventory/summary")) return read
            ? List.of("INVENTORY", "BILLING") : List.of("INVENTORY");
        if (p.contains("/inventory") || p.contains("/stock-counts")) return List.of("INVENTORY");
        if (p.contains("/accounting")) return List.of("ACCOUNTING");
        if (p.contains("/reports/sales-returns") || p.contains("/reports/sales-tax-lines")) return List.of("REPORTS", "BILLING");
        if (p.contains("/reports")) return List.of("REPORTS");
        if (p.contains("/sales")) return List.of("BILLING");
        if (p.contains("/customers") || p.contains("/customer-categories")) {
            if (read) return List.of("CUSTOMERS", "BILLING");
            return "BILLING".equalsIgnoreCase(workflow) ? List.of("BILLING") : List.of("CUSTOMERS");
        }
        if (p.contains("/staff")) return read ? List.of("EMPLOYEES", "BILLING") : List.of("EMPLOYEES");
        if (p.contains("/doctors")) {
            if (read) return List.of("DOCTORS", "BILLING");
            return "BILLING".equalsIgnoreCase(workflow) ? List.of("BILLING") : List.of("DOCTORS");
        }
        if (p.contains("/suppliers")) return read ? List.of("SUPPLIERS", "PURCHASE_INVOICES") : List.of("SUPPLIERS");
        if (p.contains("/medicines") || p.contains("/categories") || p.contains("/manufacturers")) return read
            ? List.of("MEDICINE_MASTER", "INVENTORY", "BILLING", "PURCHASE_INVOICES", "OPENING_STOCK") : List.of("MEDICINE_MASTER");
        return List.of();
    }
}
