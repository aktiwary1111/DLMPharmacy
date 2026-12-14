from pathlib import Path

root = Path(__file__).resolve().parents[1]
service = (root / 'backend/src/main/java/com/dlmpharmacy/auth/V2UserDetailsService.java').read_text()
first_lookup = service.split('jdbcTemplate.query("""', 1)[1].split('\"\"\", this::mapUser, identifier);', 1)[0]
checks = {
    'Admin/Super Admin username lookup is separate from employee identifier column': "WHERE LOWER(u.username) = LOWER(?)" in service and "login_identifiers" not in first_lookup,
    'Platform Super Admin remains eligible even if linked to a staff row': 'OR EXISTS (SELECT 1 FROM platform_super_admins p WHERE p.user_id = u.id AND p.active = TRUE)' in service,
    'Employee ID alias requires explicit selection': "'EMPLOYEE_ID' = ANY(u.login_identifiers)" in service,
    'Mobile alias requires explicit selection': "'MOBILE' = ANY(u.login_identifiers)" in service,
    'Mobile comparison normalizes formatting': "regexp_replace(COALESCE(e.mobile, ''), '[^0-9]', '', 'g')" in service,
    'Ambiguous aliases are rejected': 'users.size() > 1' in service,
    'Existing password encoder/provider remains unchanged': (root / 'backend/src/main/java/com/dlmpharmacy/config/SecurityConfig.java').read_text().count('new BCryptPasswordEncoder()') == 1,
}
for label, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ' | ' + label)
if not all(checks.values()):
    raise SystemExit(1)
