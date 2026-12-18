package com.dlmpharmacy.core;

import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;

class PharmacyPageAccessInterceptorTest {
    @Test
    void medicineBulkTemplateIsOwnedByMedicineMasterAndReadOnlyDownloadRequiresView() {
        assertEquals(java.util.List.of("MEDICINE_MASTER"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/medicine-bulk/template", "GET", null));
        assertEquals(java.util.List.of("MEDICINE_MASTER"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/medicine-bulk/preview", "POST", null));
        assertEquals(java.util.List.of("MEDICINE_MASTER"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/medicine-bulk/import", "POST", null));
    }

    @Test
    void batchQualityStatusIsOwnedByInventoryAndLegacyComplianceRouteRemainsUnmapped() {
        assertEquals(java.util.List.of("INVENTORY"),
            PharmacyPageAccessInterceptor.pagesFor(
                "/api/v1/pharmacy/inventory/batches/42/quality-status", "PUT", null));
        assertEquals(java.util.List.of(),
            PharmacyPageAccessInterceptor.pagesFor(
                "/api/v1/pharmacy/batches/42/compliance", "PUT", null));
    }

    @Test
    void employeeAdministrationEndpointsAreOwnedByEmployeesPage() {
        assertEquals(java.util.List.of("EMPLOYEES"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/business-admin/employees", "POST", null));
        assertEquals(java.util.List.of("EMPLOYEES"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/business-admin/employees/42", "GET", null));
        assertEquals(java.util.List.of("EMPLOYEES"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/business-admin/employees/42", "PUT", null));
        assertEquals(java.util.List.of("EMPLOYEES"),
            PharmacyPageAccessInterceptor.pagesFor("/api/v1/pharmacy/business-admin/employees/42/password-reset", "PUT", null));
    }
}