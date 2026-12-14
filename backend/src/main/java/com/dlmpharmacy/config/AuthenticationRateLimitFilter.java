package com.dlmpharmacy.config;

import java.io.IOException;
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
 * Uses the socket peer address, never an untrusted X-Forwarded-For header.
 * Multi-instance deployments should additionally enforce shared edge/API-gateway limits.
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
                response.setStatus(429);
                response.setHeader("Retry-After", "900");
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setCharacterEncoding("UTF-8");
                response.getWriter().write("{\"message\":\"Authentication capacity is temporarily busy. Please retry later.\"}");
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
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(Math.max(1, (window.startedAt + WINDOW_MILLIS - now) / 1000)));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"message\":\"Too many attempts. Please wait before trying again.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    /**
     * Trust forwarded client identity only when the immediate socket peer is
     * explicitly allowlisted. Proxies must overwrite/append X-Forwarded-For.
     * Walking from right to left prevents a client-supplied leftmost spoof.
     */
    private String resolveClientAddress(HttpServletRequest request) {
        String peer = request.getRemoteAddr();
        if (peer == null || !trustedProxyAddresses.contains(peer)) return peer == null ? "unknown" : peer;
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded == null || forwarded.isBlank()) return peer;
        String[] hops = forwarded.split(",");
        String candidate = peer;
        for (int i = hops.length - 1; i >= 0; i--) {
            String hop = hops[i].trim();
            if (hop.isEmpty() || hop.length() > 64 || hop.chars().anyMatch(Character::isWhitespace)) return peer;
            candidate = hop;
            if (!trustedProxyAddresses.contains(hop)) return hop;
        }
        return candidate;
    }
    private record Window(long startedAt, AtomicInteger count) {}
}
