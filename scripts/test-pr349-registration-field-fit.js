'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
for(const rel of ['frontend/Customers/Customers.css','frontend/Doctors/Doctors.css']){
 const css=fs.readFileSync(path.join(root,rel),'utf8');
 assert.match(css,/grid-template-rows:minmax\(0,1\.[0-9]+fr\)/,`${rel}: registration sections must fill available workspace`);
 assert.match(css,/--dlm-control-height:clamp\(34px,5\.6vh,50px\)/,`${rel}: registration controls must scale with viewport height`);
 assert.doesNotMatch(css,/PR341|PR343|PR344|CORRECTIVE|OVERRIDE/i,`${rel}: stale appended corrective block marker found`);
 const backend=path.join(root,'backend/src/main/resources/static',rel.replace('frontend/',''));
 assert.equal(fs.readFileSync(path.join(root,rel)).compare(fs.readFileSync(backend)),0,`${rel}: frontend/backend CSS mismatch`);
}
const index=fs.readFileSync(path.join(root,'frontend/index.html'),'utf8');
assert(index.includes('PR349-FIELD-FIT'),'Customer/Doctor stylesheet cache token not updated');
const pharmacy=fs.readFileSync(path.join(root,'backend/src/main/resources/static/Pharmacy.css'),'utf8');
assert(!pharmacy.includes('.pharmacy-customer-page .patient-registration-main'),'Legacy Pharmacy-wide Customer flex-grow rule remains');
console.log('PR349 field-fit, anchored action row, and CSS ownership checks passed.');
