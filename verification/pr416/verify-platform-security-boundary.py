from pathlib import Path

root = Path(__file__).resolve().parents[2]
ctx = (root/'backend/src/main/java/com/dlmpharmacy/core/OperationContextService.java').read_text()
sec = (root/'backend/src/main/java/com/dlmpharmacy/core/SecurityAccessController.java').read_text()
authz = (root/'backend/src/main/java/com/dlmpharmacy/core/AuthorizationService.java').read_text()
schema = (root/'backend/src/main/resources/db/schema.sql').read_text()
setup = (root/'backend/src/main/java/com/dlmpharmacy/setup/FirstRunSetupController.java').read_text()
filter_source = (root/'backend/src/main/java/com/dlmpharmacy/core/BranchDatabaseContextFilter.java').read_text()
checks = {
    'business root replaces hospital root in schema': 'CREATE TABLE IF NOT EXISTS businesses' in schema and 'hospital_id' not in schema and 'hospitals' not in schema,
    'users and branches reference business_id': 'business_id BIGINT NOT NULL REFERENCES businesses(id)' in schema,
    'active branch access is checked against business ownership': 'b.business_id=?' in ctx and 'uba.can_view=TRUE' in ctx,
    'branch writes require the selected active branch': 'Write operations must use the Active Branch' in ctx,
    'platform authority reads active allow-list': 'platform_super_admins WHERE user_id=? AND active=TRUE' in ctx,
    'global security administration uses platform guard': 'context.requirePlatformSuperAdmin(req);' in sec,
    'role permission administration is business-scoped behind platform guard': 'roleInBusiness(roleId, context.businessId(req))' in sec and 'WHERE business_id=? AND active=TRUE' in sec,
    'authorization joins user and role through business_id': ('r.business_id=u.business_id' in authz or 'u.business_id=r.business_id' in authz),
    'first-run setup creates business and main branch': 'INSERT INTO businesses' in setup and 'INSERT INTO branches(business_id' in setup,
    'request binds active branch into PostgreSQL transaction': "set_config('dlm.active_branch_id'" in filter_source,
    'branch context validates active membership and operation grant': 'user_branch_access' in filter_source and 'can_view' in filter_source and 'can_operate' in filter_source,
    'operational APIs reject missing Active Branch': 'Active Branch is required before using Pharmacy operations' in filter_source,
    'branch-owned tables use forced command-specific RLS': 'FORCE ROW LEVEL SECURITY' in schema and 'pr416_branch_select' in schema and 'pr416_branch_insert' in schema and 'pr416_branch_update' in schema and 'pr416_branch_delete' in schema,
    'branch-owned writes require can_operate': 'dlm.active_branch_can_operate' in schema and 'WITH CHECK' in schema,
    'branch-owned inserts fail closed without active branch': 'SET NOT NULL' in schema and "current_setting(''dlm.active_branch_id'', TRUE)" in schema,
    'active source contains no hospital_id identifiers': all('hospital_id' not in p.read_text(errors='ignore') and 'hospitalId' not in p.read_text(errors='ignore') for base in [root/'backend/src/main/java/com/dlmpharmacy', root/'backend/src/main/resources/db'] for p in base.rglob('*') if p.is_file() and p.suffix in {'.java','.sql'}),
}
for name, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ' - ' + name)
print(f'{sum(checks.values())}/{len(checks)} passed')
raise SystemExit(0 if all(checks.values()) else 1)
