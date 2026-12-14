const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const cc=read('frontend/ClinicalCare/ClinicalCare.css'),v=read('frontend/ClinicalCare/VitalsReading.css'),runtimeCc=read('backend/src/main/resources/static/ClinicalCare/ClinicalCare.css'),runtimeV=read('backend/src/main/resources/static/ClinicalCare/VitalsReading.css'),java=read('backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java');
const checks=[
 ['Clinical Care Vitals workspace uses a vertical full-width grid with zero gap',/\.cc-workspace-vitals>\.vread-content\{display:grid;grid-template-rows:minmax\(0,1fr\);gap:0;grid-column:1\/-1;flex:none;/.test(cc)],
 ['Vitals page does not switch to a horizontal flex row at short viewport heights',!v.includes('(max-height:599px)')&&v.includes('@media(max-width:820px){.vread-page')],
 ['Patient context is a compact bordered box',/\.vread-patient\{[^}]*border:1px solid #d7e5f3;[^}]*background:#fff;/.test(v)],
 ['Completion toggle is placed inline beside examination notes',v.includes('vread-inline-completion')&&v.includes('vread-notes-completion')&&!v.includes('Required before completion')],
 ['Core API contains no Appointment table or endpoint references',!(/FROM appointments|JOIN appointments|CREATE.*appointments|@GetMapping\("\/appointments|@PostMapping\("\/appointments|appointment_id/.test(java))],
 ['Frontend/runtime Clinical Care CSS parity',cc===runtimeCc],
 ['Frontend/runtime Vitals CSS parity',v===runtimeV],
 ['Bill queries use Journey and Booking only',!java.includes('COALESCE(b.doctor_id,a.doctor_id,bk.doctor_id)')&&java.includes('COALESCE(b.doctor_id,bk.doctor_id)')]
];
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}if(failed)process.exit(1);console.log(`\n${checks.length} PR-230 Vitals/Appointment-retirement regression checks passed.`);
