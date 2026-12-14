from pathlib import Path
import json
root=Path(__file__).resolve().parents[2]
emp_js=root/'frontend/Employees/Employees.js'
emp_css=root/'frontend/Employees/Employees.css'
prod_css=root/'frontend/AddProduct.css'
be=root/'backend/src/main/resources/static'
js=emp_js.read_text(); ec=emp_css.read_text(); pc=prod_css.read_text()
results=json.loads((Path(__file__).parent/'PR455-browser-results.json').read_text())
checks={
 'employee_markup_has_three_first_row_fields': 'class=\"employee-access-grid\"' in js and 'employee-password-actions-field' in js and 'employee-password-actions' in js,
 'employee_second_row_has_roles_branches_default': 'employee-access-grid-row-two' in js and 'employeeRoleField()' in js and 'employeeBranchSummary' in js and 'employeeDefaultBranch' in js,
 'employee_id_remains_read_only': 'employeeIdDisplay' in js and 'readonly aria-readonly="true" class="employee-id-readonly"' in js,
 'temporary_password_is_generated_automatically': 'Generated automatically' in js and "document.getElementById('generateEmployeePassword').click()" in js,
 'password_actions_are_separate_field': 'employee-password-actions-field' in js and 'id="generateEmployeePassword"' in js and 'id="toggleEmployeePassword"' in js,
 'roles_summary_comma_and_tooltip': "names.join(', ')" in js and "roleSummary.title=names.join(', ')" in js and "roleSummary.setAttribute('aria-label'" in js,
 'branches_summary_comma_and_tooltip': "branchSummary.title=names.join(', ')" in js and "branchSummary.setAttribute('aria-label'" in js,
 'employee_layout_uses_equal_three_column_grid': 'grid-template-columns:repeat(3,minmax(0,1fr))' in ec,
 'employee_multiselect_uses_standard_28px_control': 'employee-multi-summary,.employee-registration-page .employee-access-grid .employee-branch-summary{width:100%;height:28px;min-height:28px;max-height:28px' in ec,
 'employee_multiselect_uses_ellipsis': 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' in ec,
 'employee_dropdowns_remain_searchable': 'employeeRoleSearch' in js and 'employeeBranchSearch' in js,
 'employee_role_branch_default_remain_page_owned': 'window.DLMEmployees=' in js and 'import(' not in js,
 'add_product_action_offset_removed': 'bottom:-12px' not in pc and '#app .ap-actions{position:relative;bottom:auto' in pc,
 'add_product_page_keeps_fixed_grid_shell': 'grid-template-rows:var(--dlm-page-header) minmax(0,1fr) var(--dlm-action)' in pc and 'height:100%;min-height:0' in pc,
 'add_product_form_scrolls_independently': '#app .ap-scroll{height:auto;min-height:0;overflow:auto;overscroll-behavior:contain}' in pc,
 'add_product_actions_stay_in_action_row_mobile': '#app .ap-actions{position:relative;bottom:auto;grid-row:3;flex:0 0 var(--dlm-action)}' in pc,
 'employee_frontend_backend_js_css_identical': emp_js.read_bytes()==(be/'Employees/Employees.js').read_bytes() and emp_css.read_bytes()==(be/'Employees/Employees.css').read_bytes(),
 'add_product_css_mirror_identical': prod_css.read_bytes()==(be/'AddProduct.css').read_bytes(),
 'browser_employee_viewports_pass': all(x['pass'] for x in results if x['page']=='employee') and len([x for x in results if x['page']=='employee'])==5,
 'browser_add_product_viewports_pass': all(x['pass'] for x in results if x['page']=='addProduct') and len([x for x in results if x['page']=='addProduct'])==6,
 'employee_edit_mode_browser_pass': any(x.get('page')=='employeeEdit' and x.get('pass') and not x.get('runtimeErrors') for x in results),
 'browser_runtime_errors_zero': all(not x['runtimeErrors'] for x in results),
}
for k,v in checks.items(): print(('PASS' if v else 'FAIL'),k)
assert all(checks.values()), 'One or more PR455 static/browser checks failed'
print(f'{sum(checks.values())}/{len(checks)} checks passed')
