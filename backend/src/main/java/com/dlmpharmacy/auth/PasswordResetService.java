package com.dlmpharmacy.auth;

import com.dlmpharmacy.core.BillEmailDeliveryService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

/** Single-use, short-lived password reset tokens delivered only to the account email. */
@Service
public class PasswordResetService {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(PasswordResetService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int TOKEN_BYTES = 32;
    private static final long TOKEN_TTL_MINUTES = 30;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final BillEmailDeliveryService mail;

    public PasswordResetService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, BillEmailDeliveryService mail) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.mail = mail;
    }

    @Transactional
    public void requestReset(String usernameOrEmail) {
        String identifier = usernameOrEmail == null ? "" : usernameOrEmail.trim();
        if (identifier.isBlank()) return;
        var accounts = jdbc.query("""
            SELECT id, email FROM app_users
            WHERE active=TRUE AND (LOWER(username)=LOWER(?) OR LOWER(COALESCE(email,''))=LOWER(?))
            ORDER BY id LIMIT 2
            """, (rs, row) -> Map.of("id", rs.getObject("id", UUID.class),
                    "email", rs.getString("email") == null ? "" : rs.getString("email")), identifier, identifier);
        if (accounts.size() != 1) { log.info("Password reset not sent: account lookup did not resolve to exactly one active account."); return; }
        UUID userId = (UUID) accounts.get(0).get("id");
        String email = String.valueOf(accounts.get(0).get("email"));
        if (email.isBlank()) { log.warn("Password reset not sent: active account has no registered email address."); return; }

        byte[] raw = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        String tokenHash = sha256(token);
        jdbc.update("UPDATE app_password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL", userId);
        jdbc.update("""
            INSERT INTO app_password_reset_tokens(user_id, token_hash, expires_at, created_at)
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
            """, userId, tokenHash, Timestamp.from(Instant.now().plusSeconds(TOKEN_TTL_MINUTES * 60)));
        // The token is sent only to the verified email already stored on the account.
        try {
            mail.send(email, "DLM Pharmacy password reset",
                    "A password reset was requested for your DLM Pharmacy account.\n\n"
                    + "Use this one-time token in the password reset form within 30 minutes:\n"
                    + token + "\n\nIf you did not request this, ignore this email. Do not share this token.",
                    null, null, null);
            log.info("Password reset email handed to SMTP successfully for an active account.");
        } catch (RuntimeException ex) {
            Throwable root = ex; while (root.getCause() != null && root.getCause() != root) root = root.getCause();
            String diagnostic = String.valueOf(root.getMessage()).replaceAll("(?i)[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}", "[EMAIL]").replaceAll("(?i)(password|token|secret)=?[^\\s,;]+", "$1=[REDACTED]");
            log.error("Password reset SMTP delivery failed. causeType={}, message={}", root.getClass().getSimpleName(), diagnostic);
            throw ex;
        }
    }

    public void sendDeliveryTest(UUID userId) {
        String email = jdbc.queryForObject("SELECT email FROM app_users WHERE id=? AND active=TRUE AND account_status='ACTIVE'", String.class, userId);
        if (email == null || email.isBlank()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Your account does not have a registered email address.");
        mail.send(email, "DLM Pharmacy email delivery test", "This is a test message from DLM Pharmacy. Gmail SMTP delivery was accepted by the configured mail server.", null, null, null);
        log.info("Authenticated account email delivery test handed to SMTP successfully.");
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank() || newPassword == null || newPassword.length() < 12 || newPassword.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid reset token or password. Use a password between 12 and 128 characters.");
        }
        String hash = sha256(rawToken.trim());
        var matches = jdbc.query("""
            SELECT id, user_id FROM app_password_reset_tokens
            WHERE token_hash=? AND used_at IS NULL AND expires_at>CURRENT_TIMESTAMP
            FOR UPDATE
            """, (rs, row) -> Map.of("id", rs.getLong("id"), "userId", rs.getObject("user_id", UUID.class)), hash);
        if (matches.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset token is invalid or expired.");
        long tokenId = (Long) matches.get(0).get("id");
        UUID userId = (UUID) matches.get(0).get("userId");
        jdbc.update("UPDATE app_users SET password_hash=?, password_change_required=FALSE, updated_at=CURRENT_TIMESTAMP WHERE id=?",
                passwordEncoder.encode(newPassword), userId);
        jdbc.update("UPDATE app_password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL", userId);
        jdbc.update("UPDATE app_password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE id=?", tokenId);
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }
}
