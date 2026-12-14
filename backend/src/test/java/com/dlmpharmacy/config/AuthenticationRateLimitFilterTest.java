package com.dlmpharmacy.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class AuthenticationRateLimitFilterTest {

    @Test
    void allowsTenLoginAttemptsAndRejectsTheEleventhFromSameAddress() throws Exception {
        AuthenticationRateLimitFilter filter = new AuthenticationRateLimitFilter();

        for (int attempt = 1; attempt <= 10; attempt++) {
            MockFilterChain chain = invoke(filter, "POST", "/api/v1/auth/login", "192.0.2.10").chain();
            assertNotNull(chain.getRequest(), "Attempt " + attempt + " should reach the application");
        }

        Invocation blocked = invoke(filter, "POST", "/api/v1/auth/login", "192.0.2.10");
        assertEquals(429, blocked.response().getStatus());
        int retryAfter = Integer.parseInt(blocked.response().getHeader("Retry-After"));
        org.junit.jupiter.api.Assertions.assertTrue(retryAfter >= 1 && retryAfter <= 900,
                "Retry-After should be a positive number of seconds no greater than the 15-minute window");
        assertNull(blocked.chain().getRequest(), "The eleventh attempt must not reach the application");
    }

    @Test
    void appliesSeparateLimitsToPasswordRecoveryEndpoints() throws Exception {
        AuthenticationRateLimitFilter filter = new AuthenticationRateLimitFilter();

        for (int attempt = 1; attempt <= 5; attempt++) {
            Invocation allowed = invoke(filter, "POST", "/api/v1/auth/forgot-password", "192.0.2.11");
            assertNotNull(allowed.chain().getRequest());
        }
        Invocation blockedForgot = invoke(filter, "POST", "/api/v1/auth/forgot-password", "192.0.2.11");
        assertEquals(429, blockedForgot.response().getStatus());

        for (int attempt = 1; attempt <= 5; attempt++) {
            Invocation allowed = invoke(filter, "POST", "/api/v1/auth/reset-password", "192.0.2.11");
            assertNotNull(allowed.chain().getRequest());
        }
        Invocation blockedReset = invoke(filter, "POST", "/api/v1/auth/reset-password", "192.0.2.11");
        assertEquals(429, blockedReset.response().getStatus());
    }

    @Test
    void tracksDifferentClientAddressesIndependently() throws Exception {
        AuthenticationRateLimitFilter filter = new AuthenticationRateLimitFilter();

        for (int attempt = 1; attempt <= 10; attempt++) {
            Invocation allowed = invoke(filter, "POST", "/api/v1/auth/login", "192.0.2.12");
            assertNotNull(allowed.chain().getRequest());
        }

        Invocation otherAddress = invoke(filter, "POST", "/api/v1/auth/login", "192.0.2.13");
        assertEquals(200, otherAddress.response().getStatus());
        assertNotNull(otherAddress.chain().getRequest());
    }

    @Test
    void doesNotRateLimitSafeMethodsOrUnrelatedEndpoints() throws Exception {
        AuthenticationRateLimitFilter filter = new AuthenticationRateLimitFilter();

        for (int attempt = 0; attempt < 12; attempt++) {
            Invocation safe = invoke(filter, "GET", "/api/v1/auth/login", "192.0.2.14");
            assertNotNull(safe.chain().getRequest());
            Invocation unrelated = invoke(filter, "POST", "/api/v1/auth/change-password", "192.0.2.14");
            assertNotNull(unrelated.chain().getRequest());
        }
    }


    @Test
    void separatesClientsBehindAnExplicitlyTrustedReverseProxy() throws Exception {
        AuthenticationRateLimitFilter filter = new AuthenticationRateLimitFilter(java.util.List.of("10.0.0.10"));
        for (int attempt = 0; attempt < 10; attempt++) {
            assertNotNull(invokeForwarded(filter, "10.0.0.10", "198.51.100.21").chain().getRequest());
            assertNotNull(invokeForwarded(filter, "10.0.0.10", "198.51.100.22").chain().getRequest());
        }
        assertEquals(429, invokeForwarded(filter, "10.0.0.10", "198.51.100.21").response().getStatus());
        assertEquals(200, invokeForwarded(filter, "10.0.0.10", "198.51.100.22").response().getStatus());
    }

    @Test
    void ignoresForwardedAddressSpoofingFromUntrustedPeers() throws Exception {
        AuthenticationRateLimitFilter filter = new AuthenticationRateLimitFilter(java.util.List.of("10.0.0.10"));
        for (int attempt = 0; attempt < 10; attempt++) {
            MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/auth/login");
            request.setServletPath("/api/v1/auth/login");
            request.setRemoteAddr("192.0.2.30");
            request.addHeader("X-Forwarded-For", "198.51.100." + (attempt + 1));
            MockHttpServletResponse response = new MockHttpServletResponse();
            filter.doFilter(request, response, new MockFilterChain());
            assertEquals(200, response.getStatus());
        }
        MockHttpServletRequest spoof = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        spoof.setServletPath("/api/v1/auth/login");
        spoof.setRemoteAddr("192.0.2.30");
        spoof.addHeader("X-Forwarded-For", "203.0.113.99");
        MockHttpServletResponse blocked = new MockHttpServletResponse();
        filter.doFilter(spoof, blocked, new MockFilterChain());
        assertEquals(429, blocked.getStatus(), "untrusted X-Forwarded-For must not bypass the per-client limit");
    }

    private static Invocation invokeForwarded(AuthenticationRateLimitFilter filter, String proxy, String client)
            throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/auth/login");
        request.setServletPath("/api/v1/auth/login");
        request.setRemoteAddr(proxy);
        request.addHeader("X-Forwarded-For", client);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();
        filter.doFilter(request, response, chain);
        return new Invocation(response, chain);
    }

    private static Invocation invoke(AuthenticationRateLimitFilter filter, String method, String path, String address)
            throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setServletPath(path);
        request.setRemoteAddr(address);
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();
        filter.doFilter(request, response, chain);
        return new Invocation(response, chain);
    }

    private record Invocation(MockHttpServletResponse response, MockFilterChain chain) {}
}
