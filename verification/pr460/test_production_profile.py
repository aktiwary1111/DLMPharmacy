from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
PROD = ROOT / "backend/src/main/resources/application-prod.yml"
SECURITY = ROOT / "backend/src/main/java/com/dlmpharmacy/config/SecurityConfig.java"
RATE_LIMIT = ROOT / "backend/src/main/java/com/dlmpharmacy/config/AuthenticationRateLimitFilter.java"

prod = PROD.read_text(encoding="utf-8")
security = SECURITY.read_text(encoding="utf-8")
rate_limit = RATE_LIMIT.read_text(encoding="utf-8")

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
]
for name, passed in checks:
    print(f"{'PASS' if passed else 'FAIL'} | {name}")
print(f"RESULT: {sum(ok for _, ok in checks)}/{len(checks)} checks passed")
raise SystemExit(0 if all(ok for _, ok in checks) else 1)
