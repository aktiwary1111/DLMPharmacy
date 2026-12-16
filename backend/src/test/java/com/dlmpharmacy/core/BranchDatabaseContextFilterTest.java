package com.dlmpharmacy.core;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class BranchDatabaseContextFilterTest {
    @Test
    void businessWideAdministrationEndpointsRemainBranchless() {
        assertTrue(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/business"));
        assertTrue(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/branches"));
        assertTrue(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/branches/12"));
        assertTrue(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/gst/registrations"));
        assertTrue(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/admin-users"));
    }

    @Test
    void employeeEndpointsMustRunWithActiveBranchRlsContext() {
        assertFalse(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/employees"));
        assertFalse(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/employees/42"));
        assertFalse(BranchDatabaseContextFilter.isBranchlessEndpoint(
            "/api/v1/pharmacy/business-admin/employees/42/password-reset"));
    }
}
