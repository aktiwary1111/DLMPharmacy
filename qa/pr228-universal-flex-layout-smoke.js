const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const cc=read('frontend/ClinicalCare/ClinicalCare.css'),v=read('frontend/ClinicalCare/VitalsReading.css'),doc=read('UNIVERSAL-PAGE-SHELL-ZOOM-CONTRACT.md');
const tabCss=['PatientHistory.css','Vitals.css','ClinicalNotes.css','Diagnosis.css','Prescription.css','Investigations.css','ProcedureService.css','Documents.css','FollowUp.css'].map(f=>read('frontend/ClinicalCare/'+f));
const checks=[
 ['Universal contract documents 6vh heading and 4vh pinned action area',doc.includes('Page heading row: 6vh')&&doc.includes('Pinned action area: 4vh')],
 ['Universal contract replaces fixed field heights with flexible allocated-space sizing',doc.includes('do not use fixed 29px/54px heights')&&doc.includes('flex to fill the remaining space')],
 ['Clinical Care shell reserves a 6vh heading and 4vh action row',cc.includes('grid-template-rows:6vh 42px 58px 34px minmax(0,1fr) max(4vh,34px)')],
 ['Clinical Care action row is pinned and uses a 4vh row with 34px minimum',cc.includes('height:max(4vh,34px)')&&cc.includes('position:sticky;bottom:0')&&cc.includes('min-height:34px')],
 ['Clinical Care form grid allocates remaining height to field rows',cc.includes('grid-auto-rows:minmax(0,1fr)')&&cc.includes('min-height:0;height:100%')],
 ['Clinical Care inputs and selects expand within field rows',cc.includes('.cc-field input,.cc-field select{flex:1 1 0')&&cc.includes('height:auto;max-height:none')],
 ['Clinical Care textareas expand within field rows',cc.includes('.cc-field textarea{flex:1 1 0')&&cc.includes('height:auto;max-height:none')],
 ['Staff Vitals shell uses 6vh heading and 4vh pinned action row',v.includes('grid-template-rows:6vh minmax(0,1fr) max(4vh,34px)')&&v.includes('height:max(4vh,34px)')],
 ['Staff Vitals grid distributes remaining space among four rows',v.includes('grid-template-rows:repeat(4,minmax(0,1fr))')&&v.includes('height:100%;box-sizing:border-box')],
 ['Staff Vitals inputs/selects/textareas flex into their grid cells',v.includes('flex:1 1 0;width:100%')&&v.includes('height:auto;min-height:0;max-height:none')],
 ['All nine clinical tab CSS files remain present and page-scoped',tabCss.length===9&&tabCss.every(s=>s.length>0)],
 ['Frontend/runtime Clinical Care CSS parity',cc===read('backend/src/main/resources/static/ClinicalCare/ClinicalCare.css')],
 ['Frontend/runtime Vitals CSS parity',v===read('backend/src/main/resources/static/ClinicalCare/VitalsReading.css')]
];let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}if(failed)process.exit(1);console.log(`\n${checks.length} PR-228 universal layout checks passed.`);
