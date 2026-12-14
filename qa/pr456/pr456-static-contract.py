from pathlib import Path
root=Path(__file__).resolve().parents[2]
fj=root/'frontend/Employees/Employees.js'
bj=root/'backend/src/main/resources/static/Employees/Employees.js'
fc=root/'frontend/Employees/Employees.css'
bc=root/'backend/src/main/resources/static/Employees/Employees.css'
js=fj.read_text(); css=fc.read_text()
checks={
 'frontend_backend_employee_js_identical': fj.read_bytes()==bj.read_bytes(),
 'frontend_backend_employee_css_identical': fc.read_bytes()==bc.read_bytes(),
 'role_options_have_dedicated_class': 'class="employee-role-option"' in js,
 'role_and_branch_rows_use_same_checkbox_alignment': '.employee-multi-options .employee-role-option>input[type=checkbox]' in css and '.employee-branch-options .employee-branch-option>input[type=checkbox]' in css,
 'checkbox_dimensions_are_fixed_15px': 'width:15px!important;min-width:15px!important;max-width:15px!important;height:15px!important;min-height:15px!important;max-height:15px!important' in css,
 'option_rows_are_fixed_32px': 'height:32px;min-height:32px;max-height:32px' in css,
 'options_align_checkbox_before_text': 'justify-content:flex-start' in css and 'flex-direction:row' in css,
 'selected_roles_keep_complete_hover_title': 'roleSummary.title=names.join(\', \')' in js,
 'selected_branches_keep_complete_hover_title': 'branchSummary.title=names.join(\', \')' in js,
 'summary_text_uses_ellipsis': 'text-overflow:ellipsis' in css and 'white-space:nowrap' in css,
 'search_controls_retained': 'employeeRoleSearch' in js and 'employeeBranchSearch' in js,
 'role_checkbox_change_handler_retained': 'roleChecks.forEach(x=>x.addEventListener(\'change\',updateRoles))' in js,
}
for k,v in checks.items(): print(('PASS' if v else 'FAIL'),k)
assert all(checks.values())
print(f'{sum(checks.values())}/{len(checks)} checks passed')
