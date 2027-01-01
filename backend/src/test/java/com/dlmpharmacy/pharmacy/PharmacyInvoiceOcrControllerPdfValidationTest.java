package com.dlmpharmacy.pharmacy;

import static org.junit.jupiter.api.Assertions.*;

import java.io.ByteArrayOutputStream;
import java.lang.reflect.Method;
import java.util.Locale;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.Test;

class PharmacyInvoiceOcrControllerPdfValidationTest {
    private boolean valid(byte[] bytes, String ext, String mime) throws Exception {
        PharmacyInvoiceOcrController controller = new PharmacyInvoiceOcrController(null, null);
        Method method = PharmacyInvoiceOcrController.class.getDeclaredMethod(
            "validInvoiceContent", byte[].class, String.class, String.class);
        method.setAccessible(true);
        return (boolean) method.invoke(controller, bytes, ext, mime);
    }

    private byte[] pdf(int pages) throws Exception {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            for (int i = 0; i < pages; i++) document.addPage(new PDPage());
            document.save(output);
            return output.toByteArray();
        }
    }

    @Test
    void acceptsStructurallyValidSinglePagePdf() throws Exception {
        assertTrue(valid(pdf(1), "pdf", "application/pdf"));
    }

    @Test
    void rejectsHeaderOnlyAndTruncatedPdf() throws Exception {
        assertFalse(valid("%PDF-1.7".getBytes(java.nio.charset.StandardCharsets.US_ASCII),
            "pdf", "application/pdf"));
        assertFalse(valid(new byte[] {0, 1, 2, 3, 4}, "pdf", "application/pdf"));
    }

    @Test
    void rejectsPdfWithMismatchedMimeType() throws Exception {
        assertFalse(valid(pdf(1), "pdf", "application/octet-stream"));
    }

    @Test
    void rejectsPdfWithNoPages() throws Exception {
        assertFalse(valid(pdf(0), "pdf", "application/pdf"));
    }

    @Test
    void rejectsPdfOverOneHundredPages() throws Exception {
        assertFalse(valid(pdf(101), "pdf", "application/pdf"));
    }

    @Test
    void acceptsPdfAtMaximumPageLimit() throws Exception {
        assertTrue(valid(pdf(100), "pdf", "application/pdf"));
    }
}
