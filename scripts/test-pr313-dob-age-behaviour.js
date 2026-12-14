const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'../frontend/Employees/Employees.js'),'utf8');
const start=src.indexOf('function bindPersonAge(form){');
const end=src.indexOf('\nfunction fillPharmacyForm',start);
if(start<0||end<0)throw new Error('Employee DOB/Age binding not found');
const context={};vm.createContext(context);vm.runInContext(src.slice(start,end)+';this.bindPersonAge=bindPersonAge;',context);
function element(value=''){return {value,required:false,disabled:false,readOnly:false,placeholder:'',min:'',max:'',step:'',dataset:{},validityMessage:'',listeners:{},setCustomValidity(v){this.validityMessage=v},addEventListener(n,fn){this.listeners[n]=fn},fire(n){this.listeners[n]?.()}};}
const dob=element(),age=element();const form={elements:{dateOfBirth:dob,age},dataset:{}};context.bindPersonAge(form);
assert.equal(dob.required,false,'DOB is optional');assert.equal(age.required,true,'Age is required');
age.value='34';age.fire('input');assert.equal(dob.readOnly,true,'Manual age locks DOB');assert.equal(dob.value,'','Manual age keeps DOB null');assert.equal(age.readOnly,false,'Manual age remains editable');
age.value='';age.fire('input');assert.equal(dob.readOnly,false,'Clearing age unlocks DOB');
dob.value='2000-01-01';dob.fire('input');assert.equal(age.readOnly,true,'DOB calculates and locks Age');assert.notEqual(age.value,'','Calculated age is populated');
dob.value='';dob.fire('input');assert.equal(age.readOnly,false,'Clearing DOB unlocks Age');assert.equal(age.value,'','Clearing DOB clears calculated Age');
console.log('PR314 Employee/Doctor DOB-Age interaction checks passed (9 assertions).');
