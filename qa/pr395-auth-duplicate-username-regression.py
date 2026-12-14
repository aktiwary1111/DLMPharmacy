from pathlib import Path
root = Path(__file__).resolve().parents[1]
java = root / 'backend/src/main/java'
checks = {
    'AuthController.java': 3,
    'SchedulingOwnerApiController.java': 1,
    'SecurityAccessController.java': 1,
    'DoctorAdminController.java': 1,
    'StaffResourceAdminController.java': 1,
    'NotificationApiController.java': 1,
    'InvestigationApiController.java': 1,
    'CoreApiController.java': 1,
    'BookingApiController.java': 2,
}
for name, expected in checks.items():
    matches = list(java.rglob(name))
    assert len(matches) == 1, (name, len(matches))
    source = matches[0].read_text()
    count = source.count('SELECT id FROM app_users WHERE LOWER(username)=LOWER(?)')
    assert count == expected, (name, count, expected)
    assert source.count('ORDER BY created_at, id LIMIT 1') >= expected, (name, 'missing deterministic LIMIT')
service = (java / 'com/dlmclinicflow/auth/V2UserDetailsService.java').read_text()
assert 'ORDER BY MIN(u.created_at), u.id' in service and 'LIMIT 1' in service
operation = (java / 'com/dlmclinicflow/core/OperationContextService.java').read_text()
assert 'AND active=TRUE ORDER BY created_at, id LIMIT 1' in operation
print('PASS: duplicate-username lookups are deterministic across authentication and user-context paths')
