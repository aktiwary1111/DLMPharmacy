package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.OperationContextService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Minimal dashboard aggregates; does not expose customer, supplier or medicine detail rows. */
@RestController
@RequestMapping("/api/v1/pharmacy/dashboard")
public class PharmacyDashboardController {
    private final JdbcTemplate db;
    private final OperationContextService context;

    public PharmacyDashboardController(JdbcTemplate db, OperationContextService context) {
        this.db = db;
        this.context = context;
    }

    @GetMapping("/summary")
    public Map<String,Object> summary(HttpServletRequest request) {
        long branchId = context.activeBranchId(request);
        Long medicines = db.queryForObject("SELECT COUNT(*) FROM pharmacy_medicines WHERE active=TRUE", Long.class);
        Long suppliers = db.queryForObject("SELECT COUNT(*) FROM pharmacy_suppliers WHERE branch_id=? AND active=TRUE", Long.class, branchId);
        Long customers = db.queryForObject("SELECT COUNT(*) FROM pharmacy_customers WHERE branch_id=? AND active=TRUE", Long.class, branchId);
        return Map.of("medicineCount", medicines == null ? 0L : medicines,
            "supplierCount", suppliers == null ? 0L : suppliers,
            "customerCount", customers == null ? 0L : customers,
            "branchId", branchId);
    }
}
