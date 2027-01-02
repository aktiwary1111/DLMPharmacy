package com.dlmpharmacy.pharmacy;

import static org.junit.jupiter.api.Assertions.*;

import java.io.ByteArrayOutputStream;
import java.lang.reflect.Method;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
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

    private byte[] image(String format) throws Exception {
        BufferedImage image = new BufferedImage(32, 24, BufferedImage.TYPE_INT_RGB);
        image.setRGB(4, 4, 0x336699);
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            assertTrue(ImageIO.write(image, format, output));
            return output.toByteArray();
        }
    }

    @Test
    void acceptsValidPngAndJpegInvoiceImages() throws Exception {
        assertTrue(valid(image("png"), "png", "image/png"));
        assertTrue(valid(image("jpg"), "jpg", "image/jpeg"));
        assertTrue(valid(image("jpg"), "jpeg", "image/jpeg"));
    }

    @Test
    void rejectsImageExtensionAndMimeMismatches() throws Exception {
        byte[] png = image("png");
        byte[] jpeg = image("jpg");
        assertFalse(valid(png, "jpg", "image/jpeg"));
        assertFalse(valid(jpeg, "png", "image/png"));
        assertFalse(valid(png, "png", "application/octet-stream"));
        assertFalse(valid(jpeg, "jpg", "image/png"));
    }

    @Test
    void rejectsImageSignatureWithUndecodablePayload() throws Exception {
        assertFalse(valid(new byte[] {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1}, "png", "image/png"));
        assertFalse(valid(new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff, 0, 1}, "jpg", "image/jpeg"));
        assertFalse(valid(new byte[] {1, 2, 3, 4, 5, 6}, "jpeg", "image/jpeg"));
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
