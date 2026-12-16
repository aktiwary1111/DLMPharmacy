package com.dlmpharmacy.config;

import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import org.springframework.security.web.util.matcher.AnyRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.boot.web.servlet.FilterRegistrationBean;

@Configuration
public class SecurityConfig {
    /*
     * Spring Framework 6 uses PathPattern parsing for String request matchers.
     * Recursive extension patterns are not valid in that parser. Use
     * AntPathRequestMatcher explicitly for nested static resources; this keeps
     * frontend assets public without weakening authenticated API endpoints.
     */
    private static List<RequestMatcher> publicStaticResourceMatchers() {
        List<RequestMatcher> matchers = new ArrayList<>();
        String[] extensions = {
            "js", "css", "png", "jpg", "jpeg", "gif", "svg", "ico",
            "woff", "woff2", "ttf", "map"
        };
        for (String extension : extensions) {
            matchers.add(new AntPathRequestMatcher("/*." + extension));
            matchers.add(new AntPathRequestMatcher("/**/*." + extension));
        }
        return matchers;
    }

    private static List<RequestMatcher> publicShellMatchers() {
        List<RequestMatcher> matchers = new ArrayList<>();
        for (String path : List.of(
            "/", "/index.html", "/login", "/login.html", "/setup.html",
            "/change-password.html", "/reset-password.html", "/forgot-password.html"
        )) {
            matchers.add(new AntPathRequestMatcher(path));
        }
        matchers.addAll(publicStaticResourceMatchers());
        return matchers;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    DaoAuthenticationProvider authenticationProvider(UserDetailsService userDetailsService,
                                                     PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookiePath("/");
        repository.setHeaderName("X-XSRF-TOKEN");
        return repository;
    }

    // These OncePerRequestFilters belong only inside Spring Security's chain.
    // Servlet auto-registration would execute them before SecurityContext loading
    // and mark them already-filtered, silently skipping the security-chain pass.
    @Bean
    FilterRegistrationBean<AuthenticationRateLimitFilter> authenticationRateLimitServletRegistration(
            AuthenticationRateLimitFilter filter) {
        FilterRegistrationBean<AuthenticationRateLimitFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    FilterRegistrationBean<PasswordVersionSessionFilter> passwordVersionSessionServletRegistration(
            PasswordVersionSessionFilter filter) {
        FilterRegistrationBean<PasswordVersionSessionFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http,
                                             SecurityContextRepository securityContextRepository,
                                             CsrfTokenRepository csrfTokenRepository,
                                             AuthenticationRateLimitFilter authenticationRateLimitFilter,
                                             PasswordVersionSessionFilter passwordVersionSessionFilter) throws Exception {
        http.addFilterBefore(authenticationRateLimitFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(passwordVersionSessionFilter, SecurityContextHolderFilter.class)
            .csrf(csrf -> csrf
                .csrfTokenRepository(csrfTokenRepository)
                .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
            .cors(cors -> {})
            .headers(headers -> headers
                // TLS may terminate at Cloudflare or another trusted edge before the
                // request reaches Tomcat over HTTP. Spring's HSTS writer suppresses
                // the header when the origin request is not marked secure. Emit the
                // policy unconditionally; browsers accept HSTS only from HTTPS
                // responses, so plain-HTTP responses cannot establish the policy.
                .addHeaderWriter(new StaticHeadersWriter(
                    "Strict-Transport-Security", "max-age=31536000; includeSubDomains")))
            .securityContext(context -> context.securityContextRepository(securityContextRepository))
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                .sessionFixation(fixation -> fixation.migrateSession()))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/health", "/actuator/health", "/api/v1/auth/**",
                    "/api/v1/setup/status", "/api/v1/setup/first-admin", "/api/public/branding").permitAll()
                // Public pages/assets stay inside Spring Security's filter chain so
                // HSTS and the other security headers are applied before login too.
                .requestMatchers(publicShellMatchers().toArray(RequestMatcher[]::new)).permitAll()
                .anyRequest().authenticated());
        return http.build();
    }

    /**
     * Origins are profile-configurable. Production supplies an explicit allowlist;
     * local file/localhost origins are only the development default.
     */
    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${dlm.security.cors.allowed-origins:http://localhost:*,http://127.0.0.1:*,file://*,null}")
            List<String> allowedOriginPatterns) {
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOriginPatterns(allowedOriginPatterns);
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        c.setAllowedHeaders(List.of("*"));
        c.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource s = new UrlBasedCorsConfigurationSource();
        s.registerCorsConfiguration("/**", c);
        return s;
    }
}
