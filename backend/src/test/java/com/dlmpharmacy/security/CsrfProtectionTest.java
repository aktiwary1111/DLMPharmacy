package com.dlmpharmacy.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import java.io.IOException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

class CsrfProtectionTest {
    private CookieCsrfTokenRepository repository;
    private CsrfFilter filter;

    @BeforeEach
    void setUp() {
        repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookiePath("/");
        repository.setHeaderName("X-XSRF-TOKEN");
        filter = new CsrfFilter(repository);
        filter.setRequestHandler(new CsrfTokenRequestAttributeHandler());
    }

    @Test
    void rejectsUnsafeRequestWhenTokenIsMissing() throws ServletException, IOException {
        MockHttpServletRequest request = postRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(403, response.getStatus());
        assertNull(chain.getRequest());
    }

    @Test
    void rejectsUnsafeRequestWhenHeaderDoesNotMatchCookie() throws ServletException, IOException {
        MockHttpServletRequest request = postRequest();
        request.setCookies(new jakarta.servlet.http.Cookie("XSRF-TOKEN", "cookie-token"));
        request.addHeader("X-XSRF-TOKEN", "different-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertEquals(403, response.getStatus());
        assertNull(chain.getRequest());
    }

    @Test
    void allowsUnsafeRequestWhenCookieAndHeaderTokensMatch() throws ServletException, IOException {
        MockHttpServletRequest request = postRequest();
        CsrfToken token = repository.generateToken(request);
        request.setCookies(new jakarta.servlet.http.Cookie("XSRF-TOKEN", token.getToken()));
        request.addHeader("X-XSRF-TOKEN", token.getToken());
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filter.doFilter(request, response, chain);

        assertNotNull(chain.getRequest());
    }

    private MockHttpServletRequest postRequest() {
        return new MockHttpServletRequest("POST", "/api/v1/pharmacy/products");
    }
}
