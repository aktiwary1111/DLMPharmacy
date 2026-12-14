from pathlib import Path
root=Path('/mnt/data/pr455_work/source')
# Employee form markup: dedicated two-row, three-column access layout; edit-only account metadata follows.
p=root/'frontend/Employees/Employees.js'
s=p.read_text()
old='''<div class="pharmacy-person-grid"><div class="patient-field"><label>Employee ID</label><input name="employeeIdDisplay" value="${esc(generatedId)}" readonly aria-readonly="true" class="employee-id-readonly"></div>${employeeRoleField()}${!editRow||!editRow.login_username?`<div class="patient-field"><label>Temporary Password <span class="patient-required">*</span></label><div class="employee-password-control"><input name="temporaryPassword" id="employeeTemporaryPassword" type="password" minlength="12" autocomplete="new-password" readonly required placeholder="Generated automatically"><button type="button" class="patient-secondary-action" id="generateEmployeePassword">Generate Password</button><button type="button" class="patient-secondary-action" id="toggleEmployeePassword">Show</button></div></div>`:`<div class="patient-field"><label>Temporary Password</label><p class="employee-password-managed-note">Password is stored securely. Use Reset Password from the employee list to generate a new temporary password.</p></div>`}${editRow?`<div class="patient-field"><label>Login Username</label><input value="${esc(editRow.login_username||editRow.employee_id||'—')}" readonly aria-readonly="true"></div><div class="patient-field"><label>Login Account Status</label><input value="${editRow.login_username?(editRow.account_active?'Active':'Inactive'):'Not created'}" readonly aria-readonly="true"></div><div class="patient-field"><label>Last Login</label><input value="${esc(editRow.last_login_at||'Never')}" readonly aria-readonly="true"></div>`:''}<div class="patient-field"><label>Authorized Branches <span class="patient-required">*</span></label><select name="branchIds" id="employeeBranchIds" multiple class="employee-branch-data" aria-hidden="true" tabindex="-1"></select><div class="employee-branch-picker" id="employeeBranchPicker"><button type="button" class="employee-branch-summary" id="employeeBranchSummary" aria-expanded="false">Select authorized branches</button><div class="employee-branch-options" id="employeeBranchOptions" hidden><input type="search" id="employeeBranchSearch" placeholder="Search branches"><div id="employeeBranchOptionList"></div></div></div></div><div class="patient-field"><label>Default Branch <span class="patient-required">*</span></label><select name="defaultBranchId" id="employeeDefaultBranch" required><option value="">Select default branch</option></select></div></div>'''
new='''<div class="employee-access-grid"><div class="patient-field"><label>Employee ID</label><input name="employeeIdDisplay" value="${esc(generatedId)}" readonly aria-readonly="true" class="employee-id-readonly"></div>${!editRow||!editRow.login_username?`<div class="patient-field"><label>Temporary Password <span class="patient-required">*</span></label><input name="temporaryPassword" id="employeeTemporaryPassword" type="password" minlength="12" autocomplete="new-password" readonly required placeholder="Generated automatically">`:`<div class="patient-field"><label>Temporary Password</label><p class="employee-password-managed-note">Password is stored securely. Use Reset Password from the employee list to generate a new temporary password.</p></div>`}<div class="patient-field employee-password-actions-field"><label>Password actions</label>${!editRow||!editRow.login_username?`<div class="employee-password-actions"><button type="button" class="patient-secondary-action" id="generateEmployeePassword">Generate Password</button><button type="button" class="patient-secondary-action" id="toggleEmployeePassword">Show</button></div>`:`<span class="employee-password-action-note">Manage from Employee List</span>`}</div><div class="employee-access-grid-row-two">${employeeRoleField()}<div class="patient-field"><label>Authorized Branches <span class="patient-required">*</span></label><select name="branchIds" id="employeeBranchIds" multiple class="employee-branch-data" aria-hidden="true" tabindex="-1"></select><div class="employee-branch-picker" id="employeeBranchPicker"><button type="button" class="employee-branch-summary" id="employeeBranchSummary" aria-expanded="false">Select authorized branches</button><div class="employee-branch-options" id="employeeBranchOptions" hidden><input type="search" id="employeeBranchSearch" placeholder="Search branches"><div id="employeeBranchOptionList"></div></div></div></div><div class="patient-field"><label>Default Branch <span class="patient-required">*</span></label><select name="defaultBranchId" id="employeeDefaultBranch" required><option value="">Select default branch</option></select></div></div>${editRow?`<div class="employee-access-grid-row-two employee-access-account-meta"><div class="patient-field"><label>Login Username</label><input value="${esc(editRow.login_username||editRow.employee_id||'—')}" readonly aria-readonly="true"></div><div class="patient-field"><label>Login Account Status</label><input value="${editRow.login_username?(editRow.account_active?'Active':'Inactive'):'Not created'}" readonly aria-readonly="true"></div><div class="patient-field"><label>Last Login</label><input value="${esc(editRow.last_login_at||'Never')}" readonly aria-readonly="true"></div></div>`:''}</div>'''
if old not in s: raise SystemExit('Employee markup target not found')
s=s.replace(old,new,1)
# Summary values expose complete selected values on hover and to assistive technology.
s=s.replace("roleSummary.title=names.join(', ');document.getElementById('employeeRoleCodes').value=roleValues().join(',');", "roleSummary.title=names.join(', ');roleSummary.setAttribute('aria-label',names.join(', ')||'Select employee roles');document.getElementById('employeeRoleCodes').value=roleValues().join(',');",1)
s=s.replace("branchSummary.title=names.join(', ');defaultBranch.innerHTML=", "branchSummary.title=names.join(', ');branchSummary.setAttribute('aria-label',names.join(', ')||'Select authorized branches');defaultBranch.innerHTML=",1)
# Employee CSS: replace old account control declarations in their original block with the approved layout and consistent field dimensions.
cssp=root/'frontend/Employees/Employees.css'
c=cssp.read_text()
old_css='''/* Employee account controls: accessible custom checkbox pickers and generated credentials. */
.employee-registration-page .employee-multi-picker,.employee-registration-page .employee-branch-picker{position:relative;min-width:0}
.employee-registration-page .employee-multi-summary,.employee-registration-page .employee-branch-summary{width:100%;min-height:38px;box-sizing:border-box;padding:8px 34px 8px 10px;border:1px solid #c8ddef;border-radius:8px;background:#fff;color:#24466f;text-align:left;font:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;position:relative}
.employee-registration-page .employee-multi-summary:after,.employee-registration-page .employee-branch-summary:after{content:'⌄';position:absolute;right:11px;top:50%;transform:translateY(-50%);color:#426584}
.employee-registration-page .employee-multi-options,.employee-registration-page .employee-branch-options{position:absolute;z-index:3000;top:calc(100% + 4px);left:0;right:0;max-height:230px;overflow:auto;padding:7px;border:1px solid #c8ddef;border-radius:9px;background:#fff;box-shadow:0 12px 28px rgba(22,55,90,.16)}
.employee-registration-page .employee-multi-options[hidden],.employee-registration-page .employee-branch-options[hidden]{display:none}
.employee-registration-page .employee-multi-options label,.employee-registration-page .employee-branch-option{display:flex;align-items:center;gap:9px;min-height:34px;padding:5px 7px;border-radius:6px;color:#24466f;font-size:12px;font-weight:600;cursor:pointer}
.employee-registration-page .employee-multi-options label:hover,.employee-registration-page .employee-branch-option:hover{background:#f0f7fc}
.employee-registration-page .employee-multi-options input,.employee-registration-page .employee-branch-option input{width:16px;height:16px;accent-color:#078b83;flex:0 0 16px}
.employee-registration-page #employeeBranchSearch{width:100%;height:34px;box-sizing:border-box;margin-bottom:6px;padding:0 9px;border:1px solid #c8ddef;border-radius:6px}
.employee-registration-page .employee-password-control{display:flex;gap:6px;align-items:center}
.employee-registration-page .employee-password-control input{flex:1;min-width:0;height:38px;box-sizing:border-box;border:1px solid #c8ddef;border-radius:8px;padding:0 10px}
.employee-registration-page .employee-password-control button{min-height:36px;padding:0 10px;border:1px solid #c8ddef;border-radius:7px;background:#f6fbff;color:#174574;font-size:11px;font-weight:800;white-space:nowrap;cursor:pointer}
.employee-registration-page .patient-field>small{display:block;margin-top:5px;color:#66809a;font-size:10px;line-height:1.35}
.employee-registration-page .employee-id-readonly{background:#eef5fb!important;color:#52729a!important;cursor:not-allowed}
@media(max-width:700px){.employee-registration-page .employee-password-control{flex-wrap:wrap}.employee-registration-page .employee-password-control input{flex-basis:100%}}
.employee-registration-page #employeeRoleSearch{width:100%;height:34px;box-sizing:border-box;margin:0 0 6px;padding:0 9px;border:1px solid #c8ddef;border-radius:6px}'''
new_css='''/* Employee account controls: independent three-column rows, standard multi-selects and generated credentials. */
.employee-registration-page .employee-access-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 14px;padding:10px 14px;align-items:end;box-sizing:border-box;min-width:0}
.employee-registration-page .employee-access-grid>.patient-field,.employee-registration-page .employee-access-grid-row-two>.patient-field{min-width:0;width:100%}
.employee-registration-page .employee-access-grid input:not([type=checkbox]),.employee-registration-page .employee-access-grid select,.employee-registration-page .employee-access-grid .employee-multi-summary,.employee-registration-page .employee-access-grid .employee-branch-summary{width:100%;height:38px;min-height:38px;max-height:38px;box-sizing:border-box}
.employee-registration-page .employee-access-grid-row-two{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 14px;align-items:end;min-width:0}
.employee-registration-page .employee-access-account-meta{padding-top:0}
.employee-registration-page .employee-access-grid .employee-multi-picker,.employee-registration-page .employee-access-grid .employee-branch-picker{position:relative;min-width:0;width:100%}
.employee-registration-page .employee-access-grid .employee-multi-summary,.employee-registration-page .employee-access-grid .employee-branch-summary{display:block;padding:0 30px 0 9px;border:1px solid #cfdbe7;border-radius:6px;background:#fff;color:#29445f;text-align:left;font:inherit;font-size:10px;line-height:36px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;position:relative}
.employee-registration-page .employee-access-grid .employee-multi-summary:after,.employee-registration-page .employee-access-grid .employee-branch-summary:after{content:'⌄';position:absolute;right:10px;top:50%;transform:translateY(-50%);color:#426584}
.employee-registration-page .employee-multi-options,.employee-registration-page .employee-branch-options{position:absolute;z-index:3000;top:calc(100% + 4px);left:0;right:0;max-height:230px;overflow:auto;padding:7px;border:1px solid #c8ddef;border-radius:8px;background:#fff;box-shadow:0 12px 28px rgba(22,55,90,.16)}
.employee-registration-page .employee-multi-options[hidden],.employee-registration-page .employee-branch-options[hidden]{display:none}
.employee-registration-page .employee-multi-options label,.employee-registration-page .employee-branch-option{display:flex;align-items:center;gap:9px;min-height:32px;padding:5px 7px;border-radius:6px;color:#29445f;font-size:10px;font-weight:600;cursor:pointer}
.employee-registration-page .employee-multi-options label:hover,.employee-registration-page .employee-branch-option:hover{background:#f0f7fc}
.employee-registration-page .employee-multi-options input,.employee-registration-page .employee-branch-option input{width:15px;height:15px;accent-color:#078b83;flex:0 0 15px}
.employee-registration-page #employeeBranchSearch,.employee-registration-page #employeeRoleSearch{width:100%;height:34px;box-sizing:border-box;margin:0 0 6px;padding:0 9px;border:1px solid #c8ddef;border-radius:6px}
.employee-registration-page .employee-password-actions{display:flex;align-items:center;gap:6px;min-width:0;height:38px}
.employee-registration-page .employee-password-actions button{height:38px;min-height:38px;padding:0 10px;border:1px solid #cfdbe7;border-radius:6px;background:#f6fbff;color:#174574;font-size:10px;font-weight:800;white-space:nowrap;cursor:pointer}
.employee-registration-page .employee-password-action-note,.employee-registration-page .employee-password-managed-note{display:flex;align-items:center;min-height:38px;margin:0;color:#66809a;font-size:10px;line-height:1.35}
.employee-registration-page .patient-field>small{display:block;margin-top:5px;color:#66809a;font-size:10px;line-height:1.35}
.employee-registration-page .employee-id-readonly{background:#eef5fb!important;color:#52729a!important;cursor:not-allowed}
@media(max-width:900px){.employee-registration-page .employee-access-grid,.employee-registration-page .employee-access-grid-row-two{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.employee-registration-page .employee-access-grid,.employee-registration-page .employee-access-grid-row-two{grid-template-columns:minmax(0,1fr)}.employee-registration-page .employee-access-grid-row-two{grid-column:1/-1}}'''
if old_css not in c: raise SystemExit('Employee CSS target block not found')
c=c.replace(old_css,new_css,1)
# Add Product: replace the mobile auto-height/visible-overflow/sticky action rule that lets the footer cover the buttons.
addp=root/'frontend/AddProduct.css'
a=addp.read_text()
old='''@media(max-width:900px){
 #app .ap-page{height:auto;min-height:100%;grid-template-rows:var(--dlm-page-header) minmax(0,1fr) var(--dlm-action);overflow:visible}
 #app .ap-scroll{height:auto;min-height:0;overflow:visible}
 #app .ap-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 #app .ap-actions{position:sticky;bottom:0}
}'''
new='''@media(max-width:900px){
 #app .ap-page{height:100%;min-height:0;grid-template-rows:var(--dlm-page-header) minmax(0,1fr) var(--dlm-action);overflow:hidden}
 #app .ap-scroll{height:auto;min-height:0;overflow:auto;overscroll-behavior:contain}
 #app .ap-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 #app .ap-actions{position:relative;bottom:auto;grid-row:3;flex:0 0 var(--dlm-action)}
}'''
if old not in a: raise SystemExit('AddProduct mobile rule not found')
a=a.replace(old,new,1)
# write frontend sources
p.write_text(s)
cssp.write_text(c)
addp.write_text(a)
# mirror exact bytes to backend copies
mirrors=[('frontend/Employees/Employees.js','backend/src/main/resources/static/Employees/Employees.js'),('frontend/Employees/Employees.css','backend/src/main/resources/static/Employees/Employees.css'),('frontend/AddProduct.css','backend/src/main/resources/static/AddProduct.css')]
for f,b in mirrors:
    (root/b).write_bytes((root/f).read_bytes())
print('PR455 source modifications written; exact backend mirrors updated.')
