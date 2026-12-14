package com.dlmpharmacy.core;

import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.options.WaitUntilState;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Playwright;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Renders the approved bill HTML through Chromium's native print engine.
 * The PDF contains selectable text and vector rules instead of a JPEG page image.
 */
@RestController
@RequestMapping("/api/v1/bill-pdf")
public class BillPdfRenderController {
    private static final int MAX_HTML_BYTES = 1_500_000;
    private static final Pattern ACTIVE_CONTENT = Pattern.compile("(?is)<\\s*(script|iframe|object|embed|link)\\b");
    private static final Pattern EXTERNAL_RESOURCE = Pattern.compile("(?is)(?:src|href)\\s*=\\s*(['\\\"]?)\\s*(?:https?:|file:|//)");
    private static final Pattern EXTERNAL_CSS_URL = Pattern.compile("(?is)url\\s*\\(\\s*(['\\\"]?)\\s*(?:https?:|file:|//)");
    private static final Pattern CSS_IMPORT = Pattern.compile("(?is)@import\\b");

    @PostMapping(value = "/render", consumes = MediaType.TEXT_HTML_VALUE, produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> render(@RequestBody String html) {
        if (html == null || html.getBytes(StandardCharsets.UTF_8).length > MAX_HTML_BYTES) {
            return error(HttpStatus.PAYLOAD_TOO_LARGE, "The bill HTML is empty or exceeds the 1.5 MB PDF-rendering limit.");
        }
        String normalized = html.toLowerCase(Locale.ROOT);
        if (!(normalized.contains(".dlm-pharmacy-invoice") && normalized.contains("tax invoice") || normalized.contains(".dlm-service-bill") && normalized.contains("service bill"))) {
            return error(HttpStatus.BAD_REQUEST, "Only approved DLM Pharmacy invoice or legacy Service Bill HTML can be rendered as a PDF.");
        }
        if (ACTIVE_CONTENT.matcher(html).find() || EXTERNAL_RESOURCE.matcher(html).find()
                || EXTERNAL_CSS_URL.matcher(html).find() || CSS_IMPORT.matcher(html).find()) {
            return error(HttpStatus.BAD_REQUEST, "The PDF renderer accepts only self-contained bill HTML without scripts or external resources.");
        }

        Path executable = findChromium();
        if (executable == null) {
            return error(HttpStatus.SERVICE_UNAVAILABLE,
                "Native vector PDF rendering requires Chrome/Chromium on the application host. Install Chrome or set DLM_CHROME_PATH to its executable.");
        }
        try (Playwright playwright = Playwright.create()) {
            Browser browser = playwright.chromium().launch(new BrowserType.LaunchOptions()
                .setExecutablePath(executable)
                .setHeadless(true)
                .setTimeout(45_000)
                .setArgs(List.of("--disable-gpu", "--disable-dev-shm-usage", "--no-sandbox")));
            try (BrowserContext context = browser.newContext()) {
                Page page = context.newPage();
                page.setDefaultTimeout(45_000);
                page.setContent(html, new Page.SetContentOptions().setWaitUntil(WaitUntilState.LOAD).setTimeout(45_000));
                page.evaluate("() => document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true");
                page.emulateMedia(new Page.EmulateMediaOptions().setMedia(com.microsoft.playwright.options.Media.PRINT));
                byte[] pdf = page.pdf(new Page.PdfOptions()
                    .setFormat("A4")
                    .setLandscape(true)
                    .setPrintBackground(true)
                    .setPreferCSSPageSize(true)
                    .setDisplayHeaderFooter(false));
                if (pdf == null || pdf.length < 1000
                        || !new String(pdf, 0, Math.min(pdf.length, 8), StandardCharsets.US_ASCII).startsWith("%PDF-")) {
                    return error(HttpStatus.INTERNAL_SERVER_ERROR, "Chromium returned an invalid or incomplete PDF document.");
                }
                return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .cacheControl(CacheControl.noStore())
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=pharmacy-invoice.pdf")
                    .body(pdf);
            } finally {
                browser.close();
            }
        } catch (Exception ex) {
            String message = ex.getMessage();
            String safe = message == null || message.isBlank() ? ex.getClass().getSimpleName() : message.replaceAll("[\\r\\n]+", " ");
            return error(HttpStatus.INTERNAL_SERVER_ERROR, "Native PDF rendering failed: " + safe.substring(0, Math.min(350, safe.length())));
        }
    }

    private static Path findChromium() {
        String configured = System.getenv("DLM_CHROME_PATH");
        if (configured != null && !configured.isBlank()) {
            Path candidate = Path.of(configured.trim());
            if (Files.isRegularFile(candidate)) return candidate;
        }
        List<Path> candidates = new ArrayList<>();
        addPath(candidates, "/usr/bin/chromium");
        addPath(candidates, "/usr/bin/chromium-browser");
        addPath(candidates, "/usr/bin/google-chrome");
        addPath(candidates, "/opt/google/chrome/chrome");
        addWindowsPath(candidates, System.getenv("PROGRAMFILES"), "Google", "Chrome", "Application", "chrome.exe");
        addWindowsPath(candidates, System.getenv("PROGRAMFILES(X86)"), "Google", "Chrome", "Application", "chrome.exe");
        addWindowsPath(candidates, System.getenv("LOCALAPPDATA"), "Google", "Chrome", "Application", "chrome.exe");
        addWindowsPath(candidates, System.getenv("PROGRAMFILES"), "Microsoft", "Edge", "Application", "msedge.exe");
        addWindowsPath(candidates, System.getenv("PROGRAMFILES(X86)"), "Microsoft", "Edge", "Application", "msedge.exe");
        for (Path candidate : candidates) if (Files.isRegularFile(candidate)) return candidate;
        return null;
    }

    private static void addPath(List<Path> candidates, String value) { candidates.add(Path.of(value)); }

    private static void addWindowsPath(List<Path> candidates, String base, String... parts) {
        if (base == null || base.isBlank()) return;
        Path path = Path.of(base);
        for (String part : parts) path = path.resolve(part);
        candidates.add(path);
    }

    private static ResponseEntity<byte[]> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).contentType(MediaType.TEXT_PLAIN).cacheControl(CacheControl.noStore())
            .body(message.getBytes(StandardCharsets.UTF_8));
    }
}
