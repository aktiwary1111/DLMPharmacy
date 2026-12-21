from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
PROD = ROOT / "backend/src/main/resources/application-prod.yml"
LOCAL_APP = ROOT / "backend/src/main/resources/application.yml"
SECURITY = ROOT / "backend/src/main/java/com/dlmpharmacy/config/SecurityConfig.java"
RATE_LIMIT = ROOT / "backend/src/main/java/com/dlmpharmacy/config/AuthenticationRateLimitFilter.java"
AUTH = ROOT / "backend/src/main/java/com/dlmpharmacy/auth/AuthController.java"
RESET_SERVICE = ROOT / "backend/src/main/java/com/dlmpharmacy/auth/PasswordResetService.java"
SCHEMA = ROOT / "backend/src/main/resources/db/schema.sql"
CSRF_JS = ROOT / "frontend/core/CsrfFetch.js"
CSRF_STATIC = ROOT / "backend/src/main/resources/static/core/CsrfFetch.js"
APP_HTML = ROOT / "frontend/index.html"
LOGIN_HTML = ROOT / "frontend/login.html"
RESET_HTML = ROOT / "frontend/reset-password.html"
RESET_HTML_STATIC = ROOT / "backend/src/main/resources/static/reset-password.html"
RESET_JS = ROOT / "frontend/ResetPasswordPage.js"
LOGIN_JS = ROOT / "frontend/LoginPage.js"
EDGE_NGINX = ROOT / "deployment/nginx/dlm-pharmacy-edge.conf"
EDGE_DOC = ROOT / "deployment/nginx/README.md"
E2E = ROOT / "verification/pr460/e2e-security.mjs"
PROXY_TESTS = ROOT / "backend/src/test/java/com/dlmpharmacy/config/AuthenticationRateLimitFilterTest.java"
SESSION_FILTER = ROOT / "backend/src/main/java/com/dlmpharmacy/config/PasswordVersionSessionFilter.java"
POM = ROOT / "backend/pom.xml"
SESSION_MIGRATION = ROOT / "backend/src/main/resources/db/migration/V462_1__create_spring_session_store.sql"
SESSION_COOKIE = ROOT / "backend/src/main/java/com/dlmpharmacy/config/ProductionSessionCookieConfig.java"
PR_WORKFLOW = ROOT / ".github/workflows/pr460-integration-verification.yml"
PRINCIPAL = ROOT / "backend/src/main/java/com/dlmpharmacy/auth/AuthenticatedPharmacyUser.java"
EMAIL_SERVICE = ROOT / "backend/src/main/java/com/dlmpharmacy/core/BillEmailDeliveryService.java"

prod = PROD.read_text(encoding="utf-8")
local_app = LOCAL_APP.read_text(encoding="utf-8")
security = SECURITY.read_text(encoding="utf-8")
rate_limit = RATE_LIMIT.read_text(encoding="utf-8")
auth = AUTH.read_text(encoding="utf-8")
reset_service = RESET_SERVICE.read_text(encoding="utf-8")
schema = SCHEMA.read_text(encoding="utf-8")
csrf_js = CSRF_JS.read_text(encoding="utf-8")
csrf_static = CSRF_STATIC.read_text(encoding="utf-8")
app_html = APP_HTML.read_text(encoding="utf-8")
login_html = LOGIN_HTML.read_text(encoding="utf-8")
reset_html = RESET_HTML.read_text(encoding="utf-8")
reset_html_static = RESET_HTML_STATIC.read_text(encoding="utf-8")
reset_js = RESET_JS.read_text(encoding="utf-8")
login_js = LOGIN_JS.read_text(encoding="utf-8")
edge_nginx = EDGE_NGINX.read_text(encoding="utf-8")
edge_doc = EDGE_DOC.read_text(encoding="utf-8")
e2e = E2E.read_text(encoding="utf-8")
proxy_tests = PROXY_TESTS.read_text(encoding="utf-8")
session_filter = SESSION_FILTER.read_text(encoding="utf-8")
pom = POM.read_text(encoding="utf-8")
session_migration = SESSION_MIGRATION.read_text(encoding="utf-8")
session_cookie = SESSION_COOKIE.read_text(encoding="utf-8")
pr_workflow = PR_WORKFLOW.read_text(encoding="utf-8")
principal = PRINCIPAL.read_text(encoding="utf-8")
email_service = EMAIL_SERVICE.read_text(encoding="utf-8")

checks = [
    ("default DB URL is mandatory and has no historical fallback", re.search(r"url:\s*\$\{DB_URL\}\s*$", local_app, re.M) is not None and re.search(r"url:\s*\$\{DB_URL:[^}]+\}", local_app) is None),
    ("default DB username is mandatory and has no historical fallback", re.search(r"username:\s*\$\{DB_USERNAME\}\s*$", local_app, re.M) is not None and re.search(r"username:\s*\$\{DB_USERNAME:[^}]+\}", local_app) is None),
    ("default Flyway is disabled unless explicitly enabled", "flyway:" in local_app and "enabled: ${SPRING_FLYWAY_ENABLED:false}" in local_app),
    ("production DB URL is mandatory", re.search(r"url:\s*\$\{DB_URL\}\s*$", prod, re.M) is not None),
    ("production DB username is mandatory", re.search(r"username:\s*\$\{DB_USERNAME\}\s*$", prod, re.M) is not None),
    ("production DB password is mandatory", re.search(r"password:\s*\$\{DB_PASSWORD\}\s*$", prod, re.M) is not None),
    ("production Hibernate schema mode is validate", "ddl-auto: validate" in prod),
    ("production SQL initialization is disabled", re.search(r"sql:\s*\n\s+init:\s*\n\s+mode:\s*never", prod) is not None),
    ("production Flyway safely baselines pre-existing Pharmacy schema at version 1", "baseline-on-migrate: true" in prod and "baseline-version: 1" in prod),
    ("local/default Flyway safely baselines pre-existing Pharmacy schema at version 1", "baseline-on-migrate: true" in local_app and "baseline-version: 1" in local_app),
    ("production first-run setup is disabled", re.search(r"first-run-setup:\s*\n\s+enabled:\s*false", prod) is not None),
    ("production session cookie is Secure and HttpOnly", "secure: true" in prod and "http-only: true" in prod),
    ("production session cookie SameSite is Strict", "same-site: strict" in prod),
    ("application emits HSTS behind TLS-terminating proxies", "StaticHeadersWriter" in security and '"Strict-Transport-Security", "max-age=31536000; includeSubDomains"' in security),
    ("production CORS allowlist is mandatory", re.search(r"allowed-origins:\s*\$\{DLM_CORS_ALLOWED_ORIGINS\}", prod) is not None),
    ("local CORS allowlist is explicitly configurable without widening defaults", "DLM_SECURITY_CORS_ALLOWED_ORIGINS:http://localhost:*" in local_app and "DLM_SECURITY_CORS_ALLOWED_ORIGINS" in local_app),
    ("deployment documents exact production/local CORS origins and ephemeral Quick Tunnel hostnames", "DLM_CORS_ALLOWED_ORIGINS" in edge_doc and "DLM_SECURITY_CORS_ALLOWED_ORIGINS" in edge_doc and "Quick Tunnel hostnames are temporary" in edge_doc and "Never use `*` for credentialed CORS" in edge_doc),
    ("production forwarded-header strategy uses native Tomcat validation", "forward-headers-strategy: native" in prod and "remoteip:" in prod),
    ("production trusted proxy regex is mandatory", re.search(r"internal-proxies:\s*\$\{DLM_TRUSTED_PROXY_PATTERN\}", prod) is not None),
    ("production application rate limiter requires explicit trusted proxy addresses", re.search(r"trusted-proxies:\s*\$\{DLM_TRUSTED_PROXY_ADDRESSES\}", prod) is not None),
    ("rate limiter prefers Tomcat's container-validated client address", "org.apache.catalina.AccessLog.RemoteAddr" in rate_limit and "return peer;" in rate_limit),
    ("proxy-chain tests cover multi-hop and malformed forwarded headers", "resolvesClientBehindMultipleTrustedProxyHops" in proxy_tests and "malformedForwardedChainsFallBack" in proxy_tests),
    ("session filter revokes changed-password sessions", "user.password().equals(currentHashes.get(0))" in session_filter and "session.invalidate()" in session_filter),
    ("password change refreshes only the current session principal", "updatedHash" in auth and "securityContextRepository.saveContext(updatedContext, httpRequest, httpResponse)" in auth),
    ("browser E2E tests verify password-change session revocation", "password change must revoke a second independently authenticated session" in e2e),
    ("production uses shared JDBC-backed HTTP sessions", "spring-session-jdbc" in pom and "store-type: jdbc" in prod and "initialize-schema: never" in prod),
    ("shared session schema is additive and idempotent", "CREATE TABLE IF NOT EXISTS spring_session (" in session_migration and "CREATE TABLE IF NOT EXISTS spring_session_attributes" in session_migration),
    ("fresh schema includes shared session tables", "CREATE TABLE IF NOT EXISTS spring_session (" in schema and "CREATE TABLE IF NOT EXISTS spring_session_attributes" in schema),
    ("CI applies the additive shared-session migration before app startup", "PR462_SHARED_SESSION_STORE.sql" in pr_workflow),
    ("CI verifies public TLS 1.2/1.3 and HSTS through an ephemeral SSH HTTPS tunnel", "localhost.run" in pr_workflow and "-R 80:127.0.0.1:8085 nokey@localhost.run" in pr_workflow and "--tls-max 1.2" in pr_workflow and "--tls-max 1.3" in pr_workflow and "strict-transport-security:" in pr_workflow.lower()),
    ("real deployment HTTPS check is manual-input-only and does not reuse stale repository variables", "inputs.staging_url" in pr_workflow and "vars.DLM_STAGING_HTTPS_URL" not in pr_workflow),
    ("production JSESSIONID cookie name is explicit", "name: JSESSIONID" in prod),
    ("authenticated principal is serializable for JDBC session storage", "implements UserDetails, java.io.Serializable" in principal),
    ("production session cookie preserves secure JSESSIONID contract", 'setCookieName("JSESSIONID")' in session_cookie and 'setUseSecureCookie(secureCookie)' in session_cookie and 'secureCookie' in session_cookie and 'secure: true' in prod and 'setSameSite("Strict")' in session_cookie),
    ("production SMTP host, sender and password are explicit deployment requirements", "smtp-host: ${DLM_BILL_EMAIL_SMTP_HOST}" in prod and "sender: ${DLM_BILL_EMAIL_SENDER}" in prod and "smtp-password: ${DLM_BILL_EMAIL_SMTP_PASSWORD}" in prod),
    ("production YAML has a single DLM root mapping", prod.count("\ndlm:\n") == 1),
    ("production SMTP defaults to STARTTLS and keeps SSL mode explicit", "starttls: ${DLM_BILL_EMAIL_SMTP_STARTTLS:true}" in prod and "ssl: ${DLM_BILL_EMAIL_SMTP_SSL:false}" in prod),
    ("production SMTP forbids plaintext transport unless an explicit isolated-test override is set", "allow-insecure-smtp: ${DLM_BILL_EMAIL_ALLOW_INSECURE_SMTP:false}" in prod and "validateProductionSmtpConfiguration" in email_service and "!smtpSsl && !smtpStartTls && !allowInsecureSmtp" in email_service),
    ("CI starts a second application replica and routes same-origin test traffic to it", "-Dserver.port=8082" in pr_workflow and "proxy_pass http://127.0.0.1:8082;" in pr_workflow),
    ("browser E2E verifies reset and password-change revocation on the second replica", "secondarySessionStatus(secondPage)" in e2e and "secondarySessionStatus(changePage)" in e2e),
    ("shared edge gateway defines common auth rate-limit zones", "limit_req_zone $binary_remote_addr zone=dlm_auth_login" in edge_nginx and "limit_req zone=dlm_auth_login" in edge_nginx),
    ("edge proxy overwrites client-supplied forwarded address", "proxy_set_header X-Forwarded-For $remote_addr;" in edge_doc),
    ("multi-node edge requires a shared provider WAF/API gateway", "multiple active nodes" in edge_doc and "shared WAF/API-gateway" in edge_doc),
    ("CORS allowlist is injected into security configuration", "c.setAllowedOriginPatterns(allowedOriginPatterns);" in security),
    ("authentication rate limiter is registered", "addFilterBefore(authenticationRateLimitFilter" in security),
    ("security filters are not double-registered before SecurityContext loading", security.count("registration.setEnabled(false);") == 2 and "FilterRegistrationBean<PasswordVersionSessionFilter>" in security),
    ("login endpoint has a bounded attempt limit", "? 10 : 5" in rate_limit),
    ("password recovery endpoints are throttled", '"/api/v1/auth/forgot-password"' in rate_limit and '"/api/v1/auth/reset-password"' in rate_limit),
    ("rate limiter returns HTTP 429 with Retry-After", "response.setStatus(429)" in rate_limit and '"Retry-After"' in rate_limit),
    ("CSRF protection enabled with cookie token repository", "CookieCsrfTokenRepository.withHttpOnlyFalse()" in security and "csrf.disable()" not in security),
    ("CSRF helper adds token to unsafe HTTP methods", "X-XSRF-TOKEN" in csrf_js and "DELETE" in csrf_js),
    ("CSRF helper restricts token forwarding to same-origin URLs", "isSameOrigin(input)" in csrf_js and "window.location.origin" in csrf_js),
    ("frontend and backend CSRF helpers are byte-identical", csrf_js == csrf_static),
    ("login rotates the session identifier before saving authentication", "httpRequest.changeSessionId();" in auth and auth.index("httpRequest.changeSessionId();") < auth.index("securityContextRepository.saveContext(context, httpRequest, httpResponse);")),
    ("login clears the anonymous CSRF token after authentication", "csrfTokenRepository.saveToken(null, httpRequest, httpResponse);" in auth),
    ("logout invalidates session and clears CSRF cookie", "session.invalidate();" in auth and "csrfTokenRepository.saveToken(null, request, response);" in auth),
    ("CSRF repository is shared by security filter and auth lifecycle", "CsrfTokenRepository csrfTokenRepository()" in security and "csrfTokenRepository(csrfTokenRepository)" in security),
    ("main application loads CSRF helper before other scripts", app_html.index("CsrfFetch.js") < app_html.index("PharmacyCore.js")),
    ("login page loads CSRF helper before login script", login_html.index("CsrfFetch.js") < login_html.index("LoginPage.js")),
    ("forgot and reset API endpoints are implemented", "forgot-password" in auth and "reset-password" in auth and "return ResponseEntity.status(501)" not in auth),
    ("reset tokens are random, hashed, expiring and single-use", "SecureRandom" in reset_service and "sha256(token)" in reset_service and "TOKEN_TTL_MINUTES = 30" in reset_service and "used_at IS NULL" in reset_service),
    ("fresh local schema contains password reset table", "CREATE TABLE IF NOT EXISTS app_password_reset_tokens" in schema),
    ("reset page submits new password and confirmation", "newPassword" in reset_js and "confirmPassword" in reset_js and "reset-password" in reset_js),
    ("reset page loads CSRF helper", "CsrfFetch.js" in reset_html),
    ("reset page loads an existing stylesheet", 'href="/ApplicationCore.css"' in reset_html),
    ("reset page has a closed HTML title element", re.search(r"<title>[^<]*</title>", reset_html, re.IGNORECASE) is not None),
    ("frontend and backend reset page copies are identical", reset_html == reset_html_static),
    ("login forgot-password link opens dedicated recovery page", "forgot-password.html" in login_html and "window.location.href = '/forgot-password.html'" in login_js),
    ("dedicated recovery page submits to existing recovery API", "forgot-password" in (ROOT / "frontend/ForgotPasswordPage.js").read_text(encoding="utf-8") and "usernameOrEmail" in (ROOT / "frontend/ForgotPasswordPage.js").read_text(encoding="utf-8")),
    ("frontend and backend recovery pages are byte-identical", (ROOT / "frontend/forgot-password.html").read_bytes() == (ROOT / "backend/src/main/resources/static/forgot-password.html").read_bytes()),
    ("frontend and backend recovery scripts are byte-identical", (ROOT / "frontend/ForgotPasswordPage.js").read_bytes() == (ROOT / "backend/src/main/resources/static/ForgotPasswordPage.js").read_bytes()),
    ("frontend and backend recovery styles are byte-identical", (ROOT / "frontend/ForgotPasswordPage.css").read_bytes() == (ROOT / "backend/src/main/resources/static/ForgotPasswordPage.css").read_bytes()),
]
for name, passed in checks:
    print(f"{'PASS' if passed else 'FAIL'} | {name}")
print(f"RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(ok for _, ok in checks) else 1)
