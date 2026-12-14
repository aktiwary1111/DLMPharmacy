'use strict';
const assert = require('node:assert/strict');
function calculateAgeFromDob(dob){
  const match=String(dob||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!match)return null;
  const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
  const parsed=new Date(Date.UTC(year,month-1,day));
  if(parsed.getUTCFullYear()!==year||parsed.getUTCMonth()!==month-1||parsed.getUTCDate()!==day)return null;
  const now=new Date();
  let age=now.getFullYear()-year;
  if(now.getMonth()+1<month||(now.getMonth()+1===month&&now.getDate()<day))age--;
  return age>=0?age:null;
}
assert.equal(calculateAgeFromDob('2001-10-10'), 25);
assert.equal(calculateAgeFromDob('2000-02-29') !== null, true);
assert.equal(calculateAgeFromDob('2001-13-10'), null);
assert.equal(calculateAgeFromDob('2001-02-30'), null);
assert.equal(calculateAgeFromDob(''), null);
console.log('Customer DOB/Age tests passed (5 assertions).');
