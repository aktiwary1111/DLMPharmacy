package com.dlmpharmacy.core;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Pharmacy runtime endpoint for selecting an authorized operating branch.
 * Business operations remain in their Pharmacy-owned controllers.
 */
@RestController
@RequestMapping("/api/v1/context")
public class OperationContextController {
    private final OperationContextService operationContext;

    public OperationContextController(OperationContextService operationContext) {
        this.operationContext = operationContext;
    }

    @GetMapping("/branches")
    public List<Map<String, Object>> authorizedBranches(HttpServletRequest request) {
        return operationContext.authorizedBranches(request);
    }

    @GetMapping("/snapshot")
    public Map<String, Object> snapshot(HttpServletRequest request) {
        return operationContext.snapshot(request);
    }
}
