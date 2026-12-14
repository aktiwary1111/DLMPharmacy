const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const vjs=read('frontend/ClinicalCare/VitalsReading.js'),vcss=read('frontend/ClinicalCare/VitalsReading.css'),cccss=read('frontend/ClinicalCare/ClinicalCare.css'),qjs=read('frontend/Queue/Queue.js'),index=read('frontend/index.html');
const rvjs=read('backend/src/main/resources/static/ClinicalCare/VitalsReading.js'),rvcss=read('backend/src/main/resources/static/ClinicalCare/VitalsReading.css'),rcccss=read('backend/src/main/resources/static/ClinicalCare/ClinicalCare.css'),rqjs=read('backend/src/main/resources/static/Queue/Queue.js'),rindex=read('backend/src/main/resources/static/index.html');
const checks=[
 ['Patient / Journey context remains a bordered compact box',/\.vread-patient\{[^}]*border:1px solid #d7e5f3;[^}]*background:#fff;/.test(vcss)],
 ['Allergies remain the final item in the patient / Journey row',vjs.indexOf('class="vread-allergy"')>vjs.indexOf('class="vread-meta"><small>Visit Status')],
 ['Heading and patient box have no intervening layout gap',/\.vread-content\{[^}]*grid-template-rows:auto minmax\(0,1fr\);gap:0;/.test(vcss)],
 ['Patient box and Vitals box touch with zero parent gap',/\.cc-workspace-vitals>\.vread-content\{[^}]*gap:0;/.test(cccss)&&/\.vread-content\{[^}]*gap:0;/.test(vcss)],
 ['Vitals Measurements heading is left-aligned and has no heart icon',vjs.includes('<header class="vread-panel-head"><h2>Vitals &amp; Measurements</h2></header>')&&!vjs.includes('class="vread-section-icon"')],
 ['Vitals page heading has no heart icon',vjs.includes('<header class="vread-title"><div class="vread-title-copy">')&&!vjs.includes('class="vread-title-icon"')],
 ['Examination Notes and completion toggle share final row',vjs.includes('vread-notes-completion')&&vjs.includes('vread-inline-completion')],
 ['Notes / completion row allocates wider notes area',/\.vread-notes-completion\{[^}]*grid-template-columns:1\.5fr 1fr;/.test(vcss)],
 ['Separate Required before completion block removed',!vjs.includes('Required before completion')],
 ['Duplicate inline error banner removed; universal toast is sole display',/function showFormError\(message\)\{toast\(message,true\);\}/.test(vjs)&&!vjs.includes('className=\'vread-error\'')],
 ['Action bar preserves 4vh / 34px minimum and 30px buttons',/\.vread-actions\{[^}]*box-sizing:border-box;[^}]*height:max\(4vh,34px\)/.test(vcss)&&/\.vread-actions button\{height:30px;min-height:30px;max-height:30px/.test(vcss)],
 ['Queue opens real DLMClinicalCare renderer with Journey data',qjs.includes('window.DLMClinicalCare.render({journeyId:String(journeyId),data:journeyData,initialTab:tab})')],
 ['Queue no longer calls undefined clinicalCarePage entry point',!qjs.includes('window.clinicalCarePage(')],
 ['Vitals JS source/runtime parity',vjs===rvjs],
 ['Vitals CSS source/runtime parity',vcss===rvcss],
 ['Clinical Care CSS source/runtime parity',cccss===rcccss],
 ['Queue JS source/runtime parity',qjs===rqjs],
 ['Frontend/runtime index parity and PR-232 cache busting',index===rindex&&index.includes('v=pr231-zero-gap-layout')&&index.includes('v=pr232-journey-queue')]
];let failed=0;for(const [label,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${label}`);if(!ok)failed++;}if(failed)process.exit(1);console.log(`\n${checks.length} PR-231 focused regression checks passed.`);
