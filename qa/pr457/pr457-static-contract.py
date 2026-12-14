from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
front = ROOT / 'frontend'
static = ROOT / 'backend/src/main/resources/static'
auth = (ROOT / 'backend/src/main/java/com/dlmpharmacy/auth/AuthController.java').read_text()
login_js = (front / 'LoginPage.js').read_text()
login_html = (front / 'login.html').read_text()
checks = {
    'approved login entry point is the centered-card layout': 'class="login-scene"' in login_html and 'class="login-card"' in login_html,
    'identifier selector exposes Employee ID and Mobile Number': 'value="EMPLOYEE_ID"' in login_html and 'value="MOBILE"' in login_html,
    'identifier selection updates label and placeholder': 'identifierType.addEventListener(\'change\', syncIdentifier)' in login_js and 'Enter Mobile Number' in login_js,
    'selected identifier type is submitted to authentication API': 'loginIdentifierType: identifierType.value' in login_js,
    'backend validates selected identifier type': 'employeeIdentifierSelectionAllowed(request.username(), identifierType)' in auth,
    'backend checks saved login_identifiers permission': 'u.login_identifiers @> ARRAY[?]::TEXT[]' in auth,
    'Admin and Platform Super Admin username path remains first': 'establishedUsername' in auth and 'if (Boolean.TRUE.equals(establishedUsername)) return true;' in auth,
    'password visibility and branch/password redirects retained': 'togglePassword.addEventListener' in login_js and 'active-branch.html' in login_js and 'change-password.html' in login_js,
    'frontend and Spring static login assets are byte-identical': all((front / n).read_bytes() == (static / n).read_bytes() for n in ['login.html','LoginPage.js','LoginPage.css','login-pharmacy-bg.png','dlm-leaf-logo.png']),
    'no shared application stylesheet is imported by login page': 'ApplicationCore.css' not in login_html and 'Pharmacy.css' not in login_html,
}
for label, passed in checks.items():
    print(('PASS' if passed else 'FAIL') + ' | ' + label)
print(f'RESULT {sum(checks.values())}/{len(checks)}')
if not all(checks.values()):
    raise SystemExit(1)
