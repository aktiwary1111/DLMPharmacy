package com.dlmpharmacy.core;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Locale;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import jakarta.annotation.PostConstruct;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import jakarta.mail.internet.MimeMessage;
import com.dlmpharmacy.api.AppApiException;

/**
 * DLM Pharmacy reuses the hardened SMTP attachment delivery path.
 * SMTP secrets are supplied only through backend environment configuration.
 */
@Service
public class BillEmailDeliveryService {
    private static final Logger log = LoggerFactory.getLogger(BillEmailDeliveryService.class);
    private static final int MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024;

    @Value("${dlm.bill.email.smtp-host:smtp.gmail.com}")
    private String smtpHost;
    @Value("${dlm.bill.email.smtp-port:587}")
    private int smtpPort;
    @Value("${dlm.bill.email.sender:}")
    private String senderEmail;
    @Value("${dlm.bill.email.smtp-password:}") 
    private String smtpPassword;
    @Value("${dlm.bill.email.starttls:true}")
    private boolean smtpStartTls;
    @Value("${dlm.bill.email.ssl:false}")
    private boolean smtpSsl;
    @Value("${dlm.bill.email.allow-insecure-smtp:false}")
    private boolean allowInsecureSmtp;

    private final Environment environment;

    public BillEmailDeliveryService(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void validateProductionSmtpConfiguration() {
        if (!environment.acceptsProfiles(Profiles.of("prod"))) return;
        if (smtpHost == null || smtpHost.isBlank() || smtpPort < 1 || smtpPort > 65535
                || senderEmail == null || senderEmail.isBlank()
                || smtpPassword == null || smtpPassword.isBlank()) {
            throw new IllegalStateException("Production SMTP host, sender and password must be configured before startup.");
        }
        if (smtpSsl && smtpStartTls) {
            throw new IllegalStateException("Production SMTP cannot enable SSL and STARTTLS simultaneously.");
        }
        if (!smtpSsl && !smtpStartTls && !allowInsecureSmtp) {
            throw new IllegalStateException("Production SMTP must use STARTTLS or SSL. Plaintext is permitted only for isolated test mail servers.");
        }
    }

    public void send(String to, String subject, String text, String filename, String contentType, String base64Content) {
        String recipient = to == null ? "" : to.trim();
        if (recipient.isBlank()) throw new AppApiException(HttpStatus.BAD_REQUEST, "Recipient email is required");
        if (!recipient.matches("(?i)^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$")) {
            throw new AppApiException(HttpStatus.BAD_REQUEST, "Enter a valid email address");
        }

        // Never silently send a message without an attachment when the UI requested one.
        boolean hasFilename = filename != null && !filename.isBlank();
        boolean hasType = contentType != null && !contentType.isBlank();
        boolean hasContent = base64Content != null && !base64Content.isBlank();
        if ((hasFilename || hasType || hasContent) && !(hasFilename && hasType && hasContent)) {
            throw new AppApiException(HttpStatus.BAD_REQUEST,
                    "The email attachment is incomplete. Generate the bill file again and retry.");
        }

        byte[] attachment = null;
        String safeName = null;
        String normalizedType = null;
        if (hasFilename) {
            try {
                attachment = Base64.getDecoder().decode(base64Content);
            } catch (IllegalArgumentException ex) {
                throw new AppApiException(HttpStatus.BAD_REQUEST, "The email attachment is not valid Base64. Generate the bill file again.");
            }
            if (attachment.length == 0) throw new AppApiException(HttpStatus.BAD_REQUEST, "The email attachment is empty.");
            if (attachment.length > MAX_ATTACHMENT_BYTES) {
                throw new AppApiException(HttpStatus.BAD_REQUEST, "Email attachment is too large. Maximum supported size is 12 MB.");
            }
            normalizedType = contentType.trim().toLowerCase(Locale.ROOT).split(";", 2)[0];
            if ("application/pdf".equals(normalizedType)) {
                if (!startsWith(attachment, "%PDF-".getBytes(StandardCharsets.US_ASCII))
                        || !containsTail(attachment, "%%EOF".getBytes(StandardCharsets.US_ASCII), 2048)) {
                    throw new AppApiException(HttpStatus.BAD_REQUEST, "The bill PDF attachment is incomplete or invalid. Generate it again and retry.");
                }
            } else if ("image/jpeg".equals(normalizedType) || "image/jpg".equals(normalizedType)) {
                if (attachment.length < 4 || (attachment[0] & 0xff) != 0xff || (attachment[1] & 0xff) != 0xd8
                        || (attachment[attachment.length - 2] & 0xff) != 0xff || (attachment[attachment.length - 1] & 0xff) != 0xd9) {
                    throw new AppApiException(HttpStatus.BAD_REQUEST, "The bill image attachment is incomplete or invalid. Generate it again and retry.");
                }
                normalizedType = "image/jpeg";
            } else {
                throw new AppApiException(HttpStatus.BAD_REQUEST, "Unsupported email attachment type. Use PDF or JPEG.");
            }
            safeName = filename.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase(Locale.ROOT).endsWith(".pdf") && "application/pdf".equals(normalizedType)) safeName += ".pdf";
            if (!safeName.toLowerCase(Locale.ROOT).endsWith(".jpg") && !safeName.toLowerCase(Locale.ROOT).endsWith(".jpeg") && "image/jpeg".equals(normalizedType)) safeName += ".jpg";
        }

        if (smtpPassword == null || smtpPassword.isBlank()) {
            throw new AppApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email delivery is not configured. Set DLM_BILL_EMAIL_SMTP_PASSWORD in the backend environment and restart the application.");
        }
        if (senderEmail == null || senderEmail.isBlank()) {
            throw new AppApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email delivery is not configured. Set DLM_BILL_EMAIL_SENDER in the backend environment and restart the application.");
        }
        if (smtpHost == null || smtpHost.isBlank() || smtpPort < 1 || smtpPort > 65535) {
            throw new AppApiException(HttpStatus.SERVICE_UNAVAILABLE, "Email delivery is not configured with a valid SMTP host and port.");
        }
        if (smtpSsl && smtpStartTls) {
            throw new AppApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email delivery configuration is invalid: choose SSL or STARTTLS, not both.");
        }

        try {
            JavaMailSenderImpl sender = new JavaMailSenderImpl();
            sender.setHost(smtpHost.trim());
            sender.setPort(smtpPort);
            sender.setUsername(senderEmail.trim());
            sender.setPassword(smtpPassword);
            Properties props = sender.getJavaMailProperties();
            props.put("mail.transport.protocol", "smtp");
            props.put("mail.smtp.auth", "true");
            props.put("mail.smtp.starttls.enable", String.valueOf(smtpStartTls));
            props.put("mail.smtp.starttls.required", String.valueOf(smtpStartTls));
            props.put("mail.smtp.ssl.enable", String.valueOf(smtpSsl));
            props.put("mail.smtp.connectiontimeout", "10000");
            props.put("mail.smtp.timeout", "15000");
            props.put("mail.smtp.writetimeout", "15000");

            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, attachment != null, StandardCharsets.UTF_8.name());
            helper.setFrom(senderEmail.trim());
            helper.setTo(recipient);
            helper.setSubject(subject == null || subject.isBlank() ? "DLM Pharmacy Invoice" : subject.trim());
            helper.setText(text == null ? "" : text, false);
            if (attachment != null) {
                final byte[] payload = attachment;
                helper.addAttachment(safeName, new ByteArrayResource(payload), normalizedType);
            }
            sender.send(message);
        } catch (AppApiException e) {
            throw e;
        } catch (MailAuthenticationException e) {
            log.warn("Bill email SMTP authentication failed for configured sender {}", senderEmail);
            throw new AppApiException(HttpStatus.BAD_GATEWAY,
                    "Email authentication failed. Verify DLM_BILL_EMAIL_SENDER and use the SMTP provider's app password, then restart the backend.");
        } catch (MailException e) {
            log.error("Bill email SMTP delivery failed via host {}:{} ({})", smtpHost, smtpPort, e.getClass().getSimpleName());
            throw new AppApiException(HttpStatus.BAD_GATEWAY,
                    "Email delivery failed. Check SMTP host, port, sender credentials, and network access in the backend logs.");
        } catch (Exception e) {
            log.error("Unexpected bill email delivery failure ({})", e.getClass().getSimpleName());
            throw new AppApiException(HttpStatus.BAD_GATEWAY, "Email delivery failed. Check the backend logs for the SMTP error.");
        }
    }

    private static boolean startsWith(byte[] value, byte[] prefix) {
        if (value.length < prefix.length) return false;
        for (int i = 0; i < prefix.length; i++) if (value[i] != prefix[i]) return false;
        return true;
    }

    private static boolean containsTail(byte[] value, byte[] marker, int maxTailBytes) {
        int start = Math.max(0, value.length - maxTailBytes);
        outer: for (int i = start; i <= value.length - marker.length; i++) {
            for (int j = 0; j < marker.length; j++) if (value[i + j] != marker[j]) continue outer;
            return true;
        }
        return false;
    }
}
