from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
PROD = ROOT / "backend/src/main/resources/application-prod.yml"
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
RESET_JS = ROOT / "frontend/ResetPasswordPage.js"
LOGIN_JS = ROOT / "frontend/LoginPage.js"

prod = PROD.read_text(encoding="utf-8")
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
reset_js = RESET_JS.read_text(encoding="utf-8")
login_js = LOGIN_JS.read_text(encoding="utf-8")

checks = [
    ("production DB URL is mandatory", re.search(r"url:\s*\$\{DB_URL\}\s*$", prod, re.M) is not None),
    ("production DB username is mandatory", re.search(r"username:\s*\$\{DB_USERNAME\}\s*$", prod, re.M) is not None),
    ("production DB password is mandatory", re.search(r"password:\s*\$\{DB_PASSWORD\}\s*$", prod, re.M) is not None),
    ("production Hibernate schema mode is validate", "ddl-auto: validate" in prod),
    ("production SQL initialization is disabled", re.search(r"sql:\s*\n\s+init:\s*\n\s+mode:\s*never", prod) is not None),
    ("production first-run setup is disabled", re.search(r"first-run-setup:\s*\n\s+enabled:\s*false", prod) is not None),
    ("production session cookie is Secure and HttpOnly", "secure: true" in prod and "http-only: true" in prod),
    ("production session cookie SameSite is Strict", "same-site: strict" in prod),
    ("production CORS allowlist is mandatory", re.search(r"allowed-origins:\s*\$\{DLM_CORS_ALLOWED_ORIGINS\}", prod) is not None),
    ("CORS allowlist is injected into security configuration", "c.setAllowedOriginPatterns(allowedOriginPatterns);" in security),
    ("authentication rate limiter is registered", "addFilterBefore(authenticationRateLimitFilter" in security),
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
    ("forgot password UI calls recovery API", "forgot-password" in login_js and "reset-password.html" in login_js),
]
for name, passed in checks:
    print(f"{'PASS' if passed else 'FAIL'} | {name}")
print(f"RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(ok for _, ok in checks) else 1)
