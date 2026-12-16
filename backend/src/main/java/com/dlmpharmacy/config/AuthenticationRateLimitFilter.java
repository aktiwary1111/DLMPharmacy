package com.dlmpharmacy.config;

import java.io.IOException;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Per-instance emergency throttling for credential and password-reset endpoints.
 * Production must additionally enforce a shared rate limit at the common edge
 * gateway/WAF in front of every application replica.
 */
@Component
public final class AuthenticationRateLimitFilter extends OncePerRequestFilter {
    private static final long WINDOW_MILLIS = Duration.ofMinutes(15).toMillis();
    private static final int MAX_TRACKED_KEYS = 20_000;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final Set<String> trustedProxyAddresses;

    @Autowired
    public AuthenticationRateLimitFilter(@Value("${dlm.security.rate-limit.trusted-proxies:}") java.util.List<String> trustedProxies) {
        this.trustedProxyAddresses = trustedProxies == null ? Set.of() : trustedProxies.stream()
            .map(String::trim).filter(value -> !value.isEmpty()).collect(Collectors.toUnmodifiableSet());
    }

    public AuthenticationRateLimitFilter() { this(java.util.List.of()); }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(request.getMethod())) return true;
        String path = request.getServletPath();
        return !("/api/v1/auth/login".equals(path) || "/api/v1/auth/forgot-password".equals(path)
                || "/api/v1/auth/reset-password".equals(path));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getServletPath();
        int limit = "/api/v1/auth/login".equals(path) ? 10 : 5;
        String key = path + "|" + resolveClientAddress(request);
        long now = System.currentTimeMillis();
        if (!windows.containsKey(key) && windows.size() >= MAX_TRACKED_KEYS) {
            windows.entrySet().removeIf(entry -> now - entry.getValue().startedAt >= WINDOW_MILLIS);
            if (!windows.containsKey(key) && windows.size() >= MAX_TRACKED_KEYS) {
                reject(response, 900, "Authentication capacity is temporarily busy. Please retry later.");
                return;
            }
        }
        Window window = windows.compute(key, (ignored, current) ->
                current == null || now - current.startedAt >= WINDOW_MILLIS
                        ? new Window(now, new AtomicInteger(0)) : current);
        if (windows.size() > MAX_TRACKED_KEYS) {
            windows.entrySet().removeIf(entry -> now - entry.getValue().startedAt >= WINDOW_MILLIS);
        }
        if (window.count.incrementAndGet() > limit) {
            reject(response, (int) Math.max(1, (window.startedAt + WINDOW_MILLIS - now) / 1000),
                    "Too many attempts. Please wait before trying again.");
            return;
        }
        chain.doFilter(request, response);
    }

    private static void reject(HttpServletResponse response, int retryAfter, String message) throws IOException {
        response.setStatus(429);
        response.setHeader("Retry-After", String.valueOf(retryAfter));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
    }

    /**
     * Walk X-Forwarded-For from the socket peer toward the client. The first
     * untrusted hop is the client. This is safe only when every trusted edge
     * proxy appends the actual socket peer and does not pass a client-supplied
     * header unchanged. Invalid chains fall back to the socket peer.
     */
    private String resolveClientAddress(HttpServletRequest request) {
        String peer = request.getRemoteAddr();
        Object originalSocketPeer = request.getAttribute("org.apache.catalina.AccessLog.RemoteAddr");
        // Tomcat's RemoteIpValve sets this attribute to the real socket peer and
        // rewrites getRemoteAddr() only after validating the configured proxy chain.
        // Prefer its resolved client address; never re-parse a header already consumed
        // by the container's trusted-proxy implementation.
        if (originalSocketPeer instanceof String socketPeer && isIpLiteral(socketPeer)
                && isIpLiteral(peer) && !socketPeer.equals(peer)) {
            return peer;
        }
        if (peer == null || !isIpLiteral(peer) || !trustedProxyAddresses.contains(peer)) {
            return peer == null ? "unknown" : peer;
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded == null || forwarded.isBlank()) return peer;
        String[] hops = forwarded.split(",", -1);
        String candidate = peer;
        for (int i = hops.length - 1; i >= 0; i--) {
            String hop = hops[i].trim();
            if (!isIpLiteral(hop)) return peer;
            candidate = hop;
            if (!trustedProxyAddresses.contains(hop)) return hop;
        }
        return candidate;
    }

    private static boolean isIpLiteral(String value) {
        if (value == null || value.isEmpty() || value.length() > 64
                || value.chars().anyMatch(Character::isWhitespace)) return false;
        if (value.indexOf(':') < 0) {
            String[] octets = value.split("\\.", -1);
            if (octets.length != 4) return false;
            for (String octet : octets) {
                if (octet.isEmpty() || octet.length() > 3 || !octet.chars().allMatch(Character::isDigit)) return false;
                try {
                    if (Integer.parseInt(octet) > 255) return false;
                } catch (NumberFormatException ex) {
                    return false;
                }
            }
            return true;
        }
        if (!value.matches("[0-9A-Fa-f:.]+")) return false;
        try {
            return InetAddress.getByName(value).getAddress().length == 16;
        } catch (UnknownHostException ex) {
            return false;
        }
    }

    private record Window(long startedAt, AtomicInteger count) {}
}
