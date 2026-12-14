const fs=require('fs');const path=require('path');const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=read('frontend/ClinicalCare/VitalsReading.js');
const css=read('frontend/ClinicalCare/VitalsReading.css');
const java=read('backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java');
const checks=[
 ['Vitals has one parent shell with heading, content and pinned action row',js.includes('<div class="page vread-page">${renderWorkspace')&&js.includes('<div class="vread-content ${standalone?')&&css.includes('grid-template-rows:6vh minmax(0,1fr) max(4vh,34px)')],
 ['Action bar is pinned in a 4vh row with a 34px minimum and 30px buttons',css.includes('.vread-actions{')&&css.includes('height:max(4vh,34px)')&&css.includes('min-height:34px')&&css.includes('position:sticky;bottom:0')&&css.includes('height:30px;min-height:30px')],
 ['Vitals title description removed',!js.includes('Record and review current vital signs for this visit.')],
 ['Measurement panel description removed',!js.includes('Record only values measured or reviewed during this encounter.')],
 ['Required readings legend removed',!js.includes('Required readings are marked *')],
 ['Pain Score is fully removed and notes are optional with 5000-character limit',!js.includes('Pain Score')&&!js.includes('vrPain')&&!js.includes('painScore')&&js.includes('maxlength="5000"')&&!js.includes('Examination Notes *</span>')],
 ['Approved client ranges are reflected in UI validation',js.includes('min="1" max="350"')&&js.includes('min="1" max="300"')&&js.includes('min="70" max="120"')&&js.includes('min="0" max="100" step="1"')&&js.includes('min="1" max="2000"')],
 ['General Appearance defaults to Others and has no required marker',js.includes("v.general_appearance||'Others'")&&js.includes("['Others','Alert and oriented'")&&!js.includes('General Appearance *</span>')],
 ['Client validation preserves input on invalid ranges',js.includes('function validationError')&&js.includes('Your entries have been preserved.')&&js.includes('el.focus()')],
 ['Save errors do not reopen/reload the page',/async save\(id\)[\s\S]*?catch\(e\)\{showFormError/.test(js)&&!/async save\(id\)[\s\S]*?catch\(e\)\{[^}]*await this\.open/.test(js)],
 ['Completion errors do not reopen/reload the page',/async complete\(id\)[\s\S]*?catch\(e\)\{[\s\S]*?showFormError/.test(js)&&!/async complete\(id\)[\s\S]*?catch\(e\)\{[^}]*await this\.open/.test(js)],
 ['Backend completion requires only systolic, diastolic, temperature and weight',java.includes('List.of("systolic_bp","diastolic_bp","temperature_c","weight_kg")')],
 ['Backend still validates optional values when provided',java.includes('range(r.pulseBpm(),1,250,"Pulse")')&&java.includes('range(r.respiratoryRate(),1,80,"Respiratory rate")')&&java.includes('range(r.spo2Percent(),0,100,"SpO2")')&&java.includes('range(r.heightCm(),20,250,"Height")')&&java.includes('range(r.bloodGlucoseMgDl(),1,2000,"Blood glucose")')],
 ['Frontend/runtime Vitals JS parity',read('frontend/ClinicalCare/VitalsReading.js')===read('backend/src/main/resources/static/ClinicalCare/VitalsReading.js')],
 ['Frontend/runtime Vitals CSS parity',read('frontend/ClinicalCare/VitalsReading.css')===read('backend/src/main/resources/static/ClinicalCare/VitalsReading.css')],
 ['Frontend/runtime index parity',read('frontend/index.html')===read('backend/src/main/resources/static/index.html')]
];let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}if(failed)process.exit(1);console.log(`\n${checks.length} checks passed.`);
