const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const queue = read('frontend/Queue/Queue.js');
const api = read('frontend/Queue/QueueApi.js');
const page = read('frontend/ClinicalCare/VitalsReading.js');
const tab = read('frontend/ClinicalCare/Vitals.js');
const backend = read('backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java');
const schema = read('backend/src/main/resources/db/schema.sql');
const checks = [
  ['Vitals Start routes to dedicated page', /if\(row\.queue_type==='VITALS'\)[\s\S]*?DLMVitalsReading\?\.open\(id,false\)/.test(queue)],
  ['Vitals Open routes to dedicated page', /openRow\(id\)[\s\S]*?row\.queue_type==='VITALS'[\s\S]*?DLMVitalsReading\?\.open\(id,String\(row\.status\)==='COMPLETED'\)/.test(queue)],
  ['Queue API includes save and completion wrappers', /saveVitals\(id,payload\)/.test(api) && /completeVitals\(id\)/.test(api)],
  ['Dedicated page has persisted save endpoint', /\/api\/v1\/queue\/\$\{encodeURIComponent\(id\)\}\/vitals/.test(page)],
  ['Dedicated page has persisted completion endpoint', /vitals\/complete/.test(page)],
  ['Completion toggle is interactive', /onchange="DLMVitalsReading\.toggleComplete/.test(page)],
  ['Clinical Care Vitals tab reuses read-only renderer', /renderWorkspace\([\s\S]*?readOnly:true/.test(tab)],
  ['Backend read/save/complete endpoints exist', /@GetMapping\("\/queue\/\{id\}\/vitals"\)/.test(backend) && /@PutMapping\("\/queue\/\{id\}\/vitals"\)/.test(backend) && /@PostMapping\("\/queue\/\{id\}\/vitals\/complete"\)/.test(backend)],
  ['Backend guards generic Vitals completion bypass', /Use the Vitals completion action after saving required readings/.test(backend)],
  ['Vitals readings table is defined', /CREATE TABLE IF NOT EXISTS vital_readings/.test(schema)],
  ['Frontend/runtime Queue source parity', read('frontend/Queue/Queue.js') === read('backend/src/main/resources/static/Queue/Queue.js')],
  ['Frontend/runtime Vitals renderer parity', read('frontend/ClinicalCare/VitalsReading.js') === read('backend/src/main/resources/static/ClinicalCare/VitalsReading.js')],
  ['Frontend/runtime Vitals tab parity', read('frontend/ClinicalCare/Vitals.js') === read('backend/src/main/resources/static/ClinicalCare/Vitals.js')],
  ['Frontend/runtime Queue API parity', read('frontend/Queue/QueueApi.js') === read('backend/src/main/resources/static/Queue/QueueApi.js')],
  ['Frontend/runtime Vitals CSS parity', read('frontend/ClinicalCare/VitalsReading.css') === read('backend/src/main/resources/static/ClinicalCare/VitalsReading.css')],
  ['Frontend/runtime index parity', read('frontend/index.html') === read('backend/src/main/resources/static/index.html')]
];
let failed = 0;
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++; }
if (failed) process.exit(1);
