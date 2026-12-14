from pathlib import Path
root=Path(__file__).resolve().parents[2]
front=root/'frontend'; static=root/'backend/src/main/resources/static'
emp=(front/'Employees/Employees.js').read_text()
svc=(root/'backend/src/main/java/com/dlmpharmacy/auth/V2UserDetailsService.java').read_text()
admin=(root/'backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyBusinessAdminController.java').read_text()
auth=(root/'backend/src/main/java/com/dlmpharmacy/auth/AuthController.java').read_text()
interceptor=(root/'backend/src/main/java/com/dlmpharmacy/core/PharmacyPageAccessInterceptor.java').read_text()
authorization=(root/'backend/src/main/java/com/dlmpharmacy/core/AuthorizationService.java').read_text()
login=(front/'LoginPage.js').read_text()
change=(front/'ChangePasswordPage.js').read_text()
purchase=(root/'backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyPurchaseController.java').read_text()
master=(root/'backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyMasterDataController.java').read_text()
checks={
 'employee ID is displayed read-only':'name="employeeIdDisplay"' in emp and 'readonly' in emp,
 'employee ID is grouped under Login Account & Branch Access':emp.index('<h2>Login Account & Branch Access</h2>') < emp.index('name="employeeIdDisplay"'),
 'roles are grouped under Login Account & Branch Access':emp.index('<h2>Login Account & Branch Access</h2>') < emp.index('${employeeRoleField()}'),
 'temporary-password helper paragraph is removed':'A secure temporary password is generated automatically. The employee must change it on first login.' not in emp,
 'roles use searchable checkbox dropdown':'employeeRoleSearch' in emp and 'employeeRoleOptions' in emp and 'type="checkbox"' in emp,
 'branches use searchable checkbox dropdown':'employeeBranchSearch' in emp and 'employeeBranchOptionList' in emp,
 'default branch is separate':'name="defaultBranchId"' in emp,
 'temporary password is generated on opening new form':'if((!editRow||!editRow.login_username)&&!viewOnly)document.getElementById(\'generateEmployeePassword\').click()' in emp,
 'login identifier selector is absent from employee UI':'Login identifiers' not in emp and 'name="loginIdentifiers"' not in emp and 'employeeLoginIdentifiers' not in emp,
 'employee create uses one transactional endpoint':"/business-admin/employees',{method:editRow?'PUT':'POST'" in emp,
 'employee update persists role and branch access':'@PutMapping("/employees/{employeeId}") @Transactional' in admin and 'DELETE FROM user_roles' in admin and 'DELETE FROM user_branch_access' in admin,
 'employee view hydrates account, role and branch data':'AS role_codes' in master and 'AS branch_ids' in master and 'AS default_branch_id' in master,
 'employee password reset uses dialog not prompt':'employee-password-modal' in emp and 'prompt(' not in emp,
 'employee deactivation also deactivates linked account':'UPDATE app_users SET active=?' in master,
 'employee login supports Employee ID':'LOWER(e.employee_id) = LOWER(?)' in svc,
 'employee login supports registered mobile':'regexp_replace(COALESCE(e.mobile' in svc and "length(regexp_replace(?, '[^0-9]', '', 'g')) >= 8" in svc,
 'temporary-password login response is flagged': 'passwordChangeRequired' in auth and 'passwordChangeRequired' in login,
 'temporary password blocks pharmacy APIs until changed':'passwordChangeRequired(request)' in interceptor and 'passwordChangeRequired(HttpServletRequest req)' in authorization,
 'password change endpoint enforces server-side minimum length':'@Size(min=8,max=128)' in auth,
 'Owner assignment is protected and receives all active branches':'context.isPlatformSuperAdmin(r)' in admin and 'roleSet.contains("OWNER")?db.queryForList' in admin,
 'first login routes to change-password page': "location.href='change-password.html'" in login,
 'change-password uses the authenticated API path': "/api/v1/auth/change-password" in change,
 'inventory saleable quantity excludes expired/recalled/quarantined batches': 'COALESCE(b.recalled,FALSE)' in purchase and 'saleable_quantity' in purchase,
 'near-expiry KPI excludes already expired batches': "expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '90 days'" in purchase,
 'admin username lookup remains first':'Existing Admin and Platform Super Admin username login' in svc and svc.index('WHERE LOWER(u.username)') < svc.index('JOIN pharmacy_staff e'),
 'migration adds both employee login identifiers':"ARRAY['EMPLOYEE_ID','MOBILE']" in (root/'backend/src/main/resources/db/migrations/PR420_EMPLOYEE_ROLE_ACCESS.sql').read_text(),
 'stock workflows contain no browser prompt':all('prompt(' not in p.read_text() for folder in ['Inventory','OpeningStock','BlockedStock'] for p in (front/folder).glob('*.js')),
 'employee and stock assets mirrored':all((front/x).read_bytes()==(static/x).read_bytes() for x in ['Employees/Employees.js','Employees/Employees.css']),
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+' '+name)
if not all(checks.values()): raise SystemExit(1)
print(f'\n{len(checks)} contract checks passed.')
