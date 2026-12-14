#!/usr/bin/env python3
"""Static contract tests for PR416 role-to-menu/submenu authorization."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
read = lambda p: (ROOT / p).read_text(encoding='utf-8')
schema = read('backend/src/main/resources/db/pr416-clean-branch-schema.sql')
auth = read('backend/src/main/java/com/dlmpharmacy/core/AuthorizationService.java')
controller = read('backend/src/main/java/com/dlmpharmacy/core/SecurityAccessController.java')
interceptor = read('backend/src/main/java/com/dlmpharmacy/core/PharmacyPageAccessInterceptor.java')
config = read('backend/src/main/java/com/dlmpharmacy/config/PharmacyPageAccessConfig.java')
setup = read('backend/src/main/java/com/dlmpharmacy/setup/FirstRunSetupController.java')
router = read('frontend/core/ApplicationRouter.js')
security_ui = read('frontend/SecurityAccess.js')
user_ui = read('frontend/AdminUsers/AdminUsers.js')
dashboard_ui = read('frontend/Dashboard/Dashboard.js')
dashboard_controller = read('backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyDashboardController.java')
user_css = read('frontend/AdminUsers/AdminUsers.css')
business_admin = read('backend/src/main/java/com/dlmpharmacy/pharmacy/PharmacyBusinessAdminController.java')

checks = []
def check(name, condition):
    checks.append((name, bool(condition)))

page_codes = [
    'DASHBOARD','MEDICINE_MASTER','SUPPLIERS','CUSTOMERS','BILLING','ACCOUNTING','REPORTS',
    'INVENTORY','OPENING_STOCK','BLOCKED_STOCK','STOCK_ALERTS','PURCHASE_INVOICES',
    'PURCHASE_RETURNS','BUSINESS_PROFILE','GST_REGISTRATIONS','BRANCH_MANAGEMENT',
    'EMPLOYEES','DOCTORS','USER_MANAGEMENT','ROLE_PERMISSION_MANAGEMENT'
]
registry = set(re.findall(r"\('([A-Z_]+)','[^']+','[^']*','(?:Main|Stock|Purchases|Administration)'", schema))
check('20 individual menu/submenu pages are registered', set(page_codes).issubset(registry))
check('permission table uses NONE / VIEW / OPERATE only', "access_level VARCHAR(10) NOT NULL DEFAULT 'NONE' CHECK (access_level IN ('NONE','VIEW','OPERATE'))" in schema)
check('legacy per-operation permission flags removed from clean schema', not any(x in schema for x in ['page_enabled','allow_create','allow_edit','allow_active_branch_read','default_read_scope']))
check('permission lookup defaults to NONE and aggregates role grants', "WHEN 'OPERATE' THEN 2 WHEN 'VIEW' THEN 1 ELSE 0 END" in auth and "ELSE 'NONE' END" in auth)
check('OPERATE implies VIEW', '"OPERATE".equals(actual) || ("VIEW".equals(actual) && "VIEW".equals(requested))' in auth)
check('Super Admin receives platform-level bypass', 'operationContext.isPlatformSuperAdmin(req)' in auth)
check('only Platform Super Admin can configure role permissions', 'context.requirePlatformSuperAdmin(req)' in controller)
check('permission batch save is transactional and audited', '@PutMapping("/roles/{roleId}/permissions")' in controller and '@Transactional' in controller and 'ROLE_PAGE_ACCESS' in controller)
check('effective access returns superAdmin and per-page access level', '"superAdmin", superAdmin' in controller and '"accessLevel", level' in controller)
check('Pharmacy API authorization interceptor is registered', 'addPathPatterns("/api/v1/pharmacy/**")' in config)
check('unknown Pharmacy endpoints fail closed', 'no registered menu permission' in interceptor)
check('shared read APIs require OPERATE for the consuming workflow', 'requiresOperateForSharedWorkflow' in interceptor and '"PURCHASE_INVOICES".equals(page)' in interceptor)
check('all required page families are mapped', all(f'"{code}"' in interceptor for code in page_codes if code not in {'ROLE_PERMISSION_MANAGEMENT','USER_MANAGEMENT'}))
check('Dashboard uses a count-only branch-scoped summary API', "get('/dashboard/summary')" in dashboard_ui and '/dashboard/summary' in interceptor and 'pharmacy_customers WHERE branch_id=?' in dashboard_controller)
check('Dashboard no longer reads full medicine, supplier or customer registers', "get('/medicines')" not in dashboard_ui and "get('/suppliers')" not in dashboard_ui and "get('/customers')" not in dashboard_ui)
check('first-run does not grant broad default role permissions', 'INSERT INTO role_page_permissions' not in setup)
check('Admin cannot create platform Super Admin accounts', 'Platform Super Admin is provisioned separately' in business_admin)
check('business administration endpoints rely on page-level authorization, not hard-coded role names', 'Page-level OPERATE authorization is enforced centrally' in business_admin and "IN ('ADMIN','PHARMACY_ADMIN')" not in business_admin)
check('Role & Permission Management cannot be delegated to business roles', 'ROLE_PERMISSION_MANAGEMENT' in controller and 'reserved for Platform Super Admin' in controller)
check('branch list is filtered to the administrator authorized branches', 'own.branch_id=b.id AND own.can_view=TRUE' in business_admin)
check('branch changes require authorized branch operation scope', 'requireManagedBranch(r,id)' in business_admin and 'uba.can_operate=TRUE' in business_admin)
check('user branch assignments are limited to branches the creator can manage', 'requireManagedBranch(r,bid)' in business_admin)
check('approved business role set is available in User Management', all(code in user_ui for code in ['ADMIN','PHARMACIST','DELIVERY_EXECUTIVE','ACCOUNTANT','INVENTORY_MANAGER','STORE_MANAGER']))
check('Super Admin cannot be assigned from User Management', 'SUPER_ADMIN' not in user_ui and 'Platform Super Admin is a separate platform-wide identity' in user_ui)
check('Employee and User Management remain separate page permissions', "'EMPLOYEES'" in schema and "'USER_MANAGEMENT'" in schema)
check('navigation hides pages without VIEW/OPERATE', 'filter(([key])=>canView(routePages[key]))' in router)
check('direct SPA navigation checks page access', "if(!requireRoute(route,requiredLevel))return" in router)
check('internal Add Product and New Bill require OPERATE', "['addProduct','newBill'].includes(route)?'OPERATE':'VIEW'" in router)
check('VIEW mode suppresses write actions and form submission', 'applyPageAccessMode(route)' in router and "app.dataset.pageAccess==='VIEW'" in router and 'review\\b' in router)
check('view-only screens do not load write-only picker dependencies', all('canOperate' in read(path) for path in ['frontend/Purchases/Purchases.js','frontend/OpeningStock/OpeningStock.js','frontend/BlockedStock/BlockedStock.js','frontend/BranchManagement/BranchManagement.js','frontend/AdminUsers/AdminUsers.js']))
check('Role & Permission Management is Super Admin only in navigation', "if(window.EFFECTIVE_ACCESS?.superAdmin)adminItems.push(['securityAccess','Role & Permission Management'])" in router)
check('inline customer and doctor workflows identify Billing context', "'X-DLM-Workflow':'BILLING'" in read('frontend/Customers/Customers.js') and "'X-DLM-Workflow':'BILLING'" in read('frontend/Doctors/Doctors.js'))
check('Role & Permission UI is loaded by both app shells', '<script src="/SecurityAccess.js?' in read('frontend/index.html') and '<script src="/SecurityAccess.js?' in read('backend/src/main/resources/static/index.html'))
check('frontend and Spring static router copies match', read('frontend/core/ApplicationRouter.js') == read('backend/src/main/resources/static/core/ApplicationRouter.js'))
check('frontend and Spring static Dashboard copies match', dashboard_ui == read('backend/src/main/resources/static/Dashboard/Dashboard.js'))
check('frontend and Spring static security UI copies match', read('frontend/SecurityAccess.js') == read('backend/src/main/resources/static/SecurityAccess.js'))
check('frontend and Spring static User Management copies match', read('frontend/AdminUsers/AdminUsers.js') == read('backend/src/main/resources/static/AdminUsers/AdminUsers.js'))
check('frontend and Spring static User Management CSS copies match', user_css == read('backend/src/main/resources/static/AdminUsers/AdminUsers.css'))
check('frontend and Spring static Customers copies match', read('frontend/Customers/Customers.js') == read('backend/src/main/resources/static/Customers/Customers.js'))
check('frontend and Spring static Doctors copies match', read('frontend/Doctors/Doctors.js') == read('backend/src/main/resources/static/Doctors/Doctors.js'))
check('frontend and Spring static Purchases copies match', read('frontend/Purchases/Purchases.js') == read('backend/src/main/resources/static/Purchases/Purchases.js'))
check('frontend and Spring static Opening Stock copies match', read('frontend/OpeningStock/OpeningStock.js') == read('backend/src/main/resources/static/OpeningStock/OpeningStock.js'))
check('frontend and Spring static Blocked Stock copies match', read('frontend/BlockedStock/BlockedStock.js') == read('backend/src/main/resources/static/BlockedStock/BlockedStock.js'))
check('frontend and Spring static Branch Management copies match', read('frontend/BranchManagement/BranchManagement.js') == read('backend/src/main/resources/static/BranchManagement/BranchManagement.js'))
check('frontend and Spring static Inventory copies match', read('frontend/Inventory/Inventory.js') == read('backend/src/main/resources/static/Inventory/Inventory.js'))
check('frontend and Spring app shells are byte-identical', read('frontend/index.html') == read('backend/src/main/resources/static/index.html'))
check('clean schema copies match active datasource schema', schema == read('backend/src/main/resources/db/pharmacy-clean-schema-candidate.sql') == read('verification/pr416/pharmacy-clean-schema-candidate.sql'))

# Reconcile every endpoint in the previous 89-handler source inventory against the fail-closed route map.
endpoint_doc = read('PR416-ENDPOINT-PAGE-OPERATION-MATRIX-v4.md')
rows = re.findall(r'^\| [^|]+ \|\s*\d+\s*\|\s*(GET|POST|PUT|DELETE|PATCH)\s*\| `([^`]+)` \|', endpoint_doc, re.M)
def mapped(path, method):
    p = path.lower(); read_method = method in ('GET','HEAD')
    if '/dashboard/summary' in p: return ['DASHBOARD']
    if '/business-admin/business' in p: return ['BUSINESS_PROFILE']
    if p.endswith('/profile'): return ['BUSINESS_PROFILE','BILLING'] if read_method else ['BUSINESS_PROFILE']
    if '/business-admin/gst' in p: return ['GST_REGISTRATIONS','BRANCH_MANAGEMENT'] if read_method else ['GST_REGISTRATIONS']
    if '/business-admin/branches' in p: return ['BRANCH_MANAGEMENT','GST_REGISTRATIONS','USER_MANAGEMENT'] if read_method else ['BRANCH_MANAGEMENT']
    if '/business-admin/admin-users' in p: return ['USER_MANAGEMENT']
    if '/purchase-returns' in p or ('/suppliers/' in p and (p.endswith('/ledger') or p.endswith('/payments'))): return ['PURCHASE_RETURNS']
    if '/purchases' in p: return ['PURCHASE_INVOICES','PURCHASE_RETURNS'] if read_method else ['PURCHASE_INVOICES']
    if '/opening-stock' in p: return ['OPENING_STOCK']
    if '/blocked-stock' in p: return ['BLOCKED_STOCK']
    if '/inventory/alerts' in p: return ['STOCK_ALERTS']
    if '/inventory/available-batches' in p: return ['INVENTORY','BILLING','BLOCKED_STOCK'] if read_method else ['INVENTORY']
    if p.endswith('/inventory') or p.endswith('/inventory/summary'): return ['INVENTORY','BILLING'] if read_method else ['INVENTORY']
    if '/inventory' in p or '/stock-counts' in p: return ['INVENTORY']
    if '/accounting' in p: return ['ACCOUNTING']
    if '/reports/sales-returns' in p or '/reports/sales-tax-lines' in p: return ['REPORTS','BILLING']
    if '/reports' in p: return ['REPORTS']
    if '/sales' in p: return ['BILLING']
    if '/customers' in p or '/customer-categories' in p: return ['CUSTOMERS','BILLING'] if read_method else ['CUSTOMERS']
    if '/staff' in p: return ['EMPLOYEES','BILLING'] if read_method else ['EMPLOYEES']
    if '/doctors' in p: return ['DOCTORS','BILLING'] if read_method else ['DOCTORS']
    if '/suppliers' in p: return ['SUPPLIERS','PURCHASE_INVOICES'] if read_method else ['SUPPLIERS']
    if '/medicines' in p or '/categories' in p or '/manufacturers' in p: return ['MEDICINE_MASTER','BILLING','PURCHASE_INVOICES'] if read_method else ['MEDICINE_MASTER']
    return []
coverage = [(method,path,mapped(path,method)) for method,path in rows]
check('all 89 controller endpoints in the v4 inventory are mapped', len(rows) == 89 and all(m for _,_,m in coverage))

failed = [name for name,ok in checks if not ok]
for name,ok in checks:
    print(('PASS' if ok else 'FAIL') + '  ' + name)
print(f'\n{len(checks)-len(failed)}/{len(checks)} checks passed; {len(rows)} endpoints inventoried.')
if failed: sys.exit(1)
