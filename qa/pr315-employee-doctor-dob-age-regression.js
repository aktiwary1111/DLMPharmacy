'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const employeeSource = fs.readFileSync(path.join(__dirname, '../frontend/Employees/Employees.js'), 'utf8');
const doctorSource = fs.readFileSync(path.join(__dirname, '../frontend/Doctors/Doctors.js'), 'utf8');
const source = employeeSource + '\n' + doctorSource;
const match = employeeSource.match(/function bindPersonAge\(form\)\{[\s\S]*?\n\}/);
if (!match) throw new Error('Employee module bindPersonAge function not found');
if (!doctorSource.match(/function bindPersonAge\(form\)\{[\s\S]*?\n\}/)) throw new Error('Doctor module bindPersonAge function not found');
const fnSource = match[0];
class Field {
  constructor(value='') { this.value=value; this.readOnly=false; this.required=false; this.min=''; this.max=''; this.step=''; this.placeholder=''; this.handlers={}; this.validity=''; }
  addEventListener(type, fn) { (this.handlers[type] ||= []).push(fn); }
  fire(type='input') { for (const fn of this.handlers[type] || []) fn(); }
  setCustomValidity(message) { this.validity=message; }
}
function formWith(dob='', age='') {
  const form={elements:{dateOfBirth:new Field(dob),age:new Field(age)},dataset:{}};
  vm.runInNewContext(fnSource + '\nthis.bindPersonAge=bindPersonAge;', {Date, Number, String, Math});
  // Evaluate in a fresh context so the function is bound to this test's field objects.
  const context={Date, Number, String, Math, form};
  vm.runInNewContext(fnSource + '\nthis.run=(f)=>bindPersonAge(f);', context);
  context.run(form);
  return form;
}
function assert(condition, message) { if(!condition) throw new Error(message); }
const today=new Date();
const y=today.getFullYear()-30, m=String(today.getMonth()+1).padStart(2,'0'), d=String(Math.min(today.getDate(),28)).padStart(2,'0');
const dobValue=`${y}-${m}-${d}`;
// DOB-first: auto-calculate and lock Age; clearing DOB clears/unlocks Age.
let f=formWith();
f.elements.dateOfBirth.value=dobValue; f.elements.dateOfBirth.fire();
assert(f.elements.age.value==='30','DOB-first age should be calculated');
assert(f.elements.age.readOnly && !f.elements.age.required,'DOB-first Age should be read-only and derived');
f.elements.dateOfBirth.value=''; f.elements.dateOfBirth.fire();
assert(f.elements.age.value==='' && !f.elements.age.readOnly && f.elements.age.required,'Clearing DOB must clear and unlock Age');
// Age-first: clear any DOB, lock DOB, and retain manual Age; clearing Age unlocks DOB.
f=formWith();
f.elements.age.value='42'; f.elements.age.fire();
assert(f.elements.dateOfBirth.value==='' && f.elements.dateOfBirth.readOnly,'Age-first must keep DOB null and read-only');
assert(f.elements.age.value==='42' && !f.elements.age.readOnly && f.elements.age.required,'Manual Age must remain editable and mandatory');
f.elements.age.value=''; f.elements.age.fire();
assert(!f.elements.dateOfBirth.readOnly && f.elements.age.required,'Clearing Age must unlock DOB');
// Edit restoration: existing DOB derives age; no DOB + stored age restores Age-first state.
f=formWith(dobValue,'1');
assert(f.elements.age.value==='30' && f.elements.age.readOnly,'Edit with DOB must recalculate and lock Age');
f=formWith('','37');
assert(f.elements.dateOfBirth.readOnly && f.elements.age.value==='37','Edit without DOB must restore manual-age state');
// View handlers disable every field after binding in both forms.
assert(employeeSource.includes("if(viewOnly){f.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);return;}") && doctorSource.includes("if(viewOnly){f.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);return;}"),'Employee/Doctor View mode must disable form controls');
// Both forms must explicitly submit NULL DOB for manual-age mode.
assert(employeeSource.includes("f.dataset.ageEntryMode==='AGE'?null:") && doctorSource.includes("f.dataset.ageEntryMode==='AGE'?null:"),'Both Employee and Doctor must submit null DOB for manual Age');
assert(employeeSource.includes('bindPersonAge(f)') && doctorSource.includes('bindPersonAge(f)'),'Employee and Doctor must each own and use their DOB/Age state machine');
const backend = fs.readFileSync(require('path').join(__dirname, '../backend/src/main/java/com/dlmclinicflow/pharmacy/PharmacyMasterDataController.java'), 'utf8');
assert((backend.match(/optionalPersonDob\(r\); Integer (?:employee|doctor)Age=resolvePersonAge\(r,(?:employee|doctor)Dob\)/g)||[]).length===3,'Employee create/update and Doctor create must resolve DOB/Age server-side');
assert(backend.includes('resolvePersonAge(r,optionalPersonDob(r))'),'Doctor update must resolve DOB/Age server-side');
assert(backend.includes('return Period.between(dob,LocalDate.now()).getYears();'),'Server must calculate Age from DOB');
assert(backend.includes('return dob;') && backend.includes('if(raw==null||raw.isBlank()) return null;'),'Server must persist null DOB when DOB is not supplied');
console.log('PR315 Employee/Doctor DOB-Age regression: 15 assertions passed');
