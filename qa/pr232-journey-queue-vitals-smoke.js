const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const core = read('backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java');
const finalBillMethod = core.slice(core.indexOf('@PostMapping("/bills/create")'), core.indexOf('private String normalizeBillItemCategory'));
const booking = read('backend/src/main/java/com/dlmclinicflow/core/BookingApiController.java');
const visitJs = read('frontend/VisitRecord/VisitRecord.js');
const visitApi = read('frontend/VisitRecord/VisitRecordApi.js');
const queueJs = read('frontend/Queue/Queue.js');
const vitalsCss = read('frontend/ClinicalCare/VitalsReading.css');
const index = read('frontend/index.html');
const checks = [
  ['Standalone POST /journeys is retained only as a rejecting endpoint', /@PostMapping\("\/journeys"\)[\s\S]{0,360}throw new ApiException\(HttpStatus\.CONFLICT,[\s\S]{0,150}Journey cannot be created directly/.test(core)],
  ['Only Booking creation and authorized no-Booking bill path insert Journeys', (core.match(/INSERT INTO journeys\s*\(/g) || []).length === 1 && (booking.match(/INSERT INTO journeys\s*\(/g) || []).length === 1],
  ['Walk-in Journey bill rejects caller-supplied Journey and Booking IDs', /if\(r\.journeyId\(\)!=null \|\| r\.bookingId\(\)!=null\)[\s\S]{0,180}Walk-in Journey Bill must create its own Journey/.test(core)],
  ['No-Booking Journey creation is inside the transactional final-bill workflow', finalBillMethod.includes('@Transactional') && finalBillMethod.indexOf('INSERT INTO journeys') < finalBillMethod.indexOf('INSERT INTO payments') && finalBillMethod.indexOf('INSERT INTO payments') < finalBillMethod.indexOf('INSERT INTO bills')],
  ['Walk-in Procedure Journey creates only a Procedure activity', /else if\("PROCEDURE"\.equals\(purpose\)\)\{activity\(journeyId,"PROCEDURE","IN_PERSON",null,true,1\);\}/.test(core)],
  ['Journey bill finalization is independent of Booking existence', /private void finalizeJourneyAfterBill[\s\S]{0,1500}if\(!"CONSULTATION"\.equals\(purpose\)&&!"PROCEDURE"\.equals\(purpose\)\)return/.test(core) && !/booking\.isEmpty\(\)\s*\|\|\s*"CANCELLED"/.test(core)],
  ['Vitals queue is created idempotently for Journey-type Consultation/Procedure bills', /bill_role='JOURNEY'[\s\S]{0,700}if\(!"CONSULTATION"\.equals\(purpose\)&&!"PROCEDURE"\.equals\(purpose\)\)return[\s\S]{0,1200}queue_type='VITALS'/.test(core)],
  ['Queue API resolves doctor from Booking or Journey Bill', /COALESCE\(bk\.doctor_id,bl\.doctor_id\) doctor_id/.test(core)],
  ['Journey details resolve the assigned doctor from the official bill when no Booking exists', /Map<String,Object> billedDoctor=one\([\s\S]{0,350}FROM bills b LEFT JOIN doctors d ON d.id=b.doctor_id[\s\S]{0,150}b\.bill_role='JOURNEY'/.test(core)],
  ['Clinical Care availability is checked before starting/mutating the queue record', /async routeDoctor[\s\S]{0,800}typeof window\.DLMClinicalCare\.render!=='function'[\s\S]{0,400}await DLMQueueApi\.startClinical/.test(read('frontend/Queue/Queue.js'))],
  ['Vitals completion routes strictly by persisted Journey Purpose', /private void routePostVitalsQueues[\s\S]{0,1800}String\.valueOf\(journeyRow\.get\("purpose"\)\)[\s\S]{0,450}"CONSULTATION"\.equals\(purpose\)[\s\S]{0,220}"PROCEDURE"\.equals\(purpose\)/.test(core)],
  ['No duplicate downstream queue entry is created on retries', /SELECT COUNT\(\*\) FROM queue_entries WHERE journey_id=\? AND activity_id=\? AND queue_type=\?/.test(core)],
  ['Supplementary bill generation does not re-run Journey queue finalization', /if\(\"JOURNEY\"\.equalsIgnoreCase\(billRole\)\)finalizeJourneyAfterBill/.test(core)],
  ['Visit Record has no standalone Create Journey button or creation method', !visitJs.includes('Create Journey') && !visitJs.includes('async create(){')],
  ['Visit Record client API has no Journey creation call', !visitApi.includes('createJourney') && !visitApi.includes("method:'POST'" )],
  ['Vitals inputs are fixed to 29px and textareas to 54px', /\.vread-field input,\.vread-field select\{[^}]*height:29px;min-height:29px;max-height:29px/.test(vitalsCss) && /\.vread-field textarea\{[^}]*height:54px;min-height:54px;max-height:54px/.test(vitalsCss)],
  ['Vitals grid uses content-sized rows and no stretched equal-height rows', /\.vread-grid\{[^}]*grid-template-rows:none;grid-auto-rows:max-content;align-content:start;[^}]*height:auto/.test(vitalsCss) && !vitalsCss.includes('grid-template-rows:repeat(4,minmax(0,1fr))')],
  ['Pinned Vitals action area and buttons preserve universal dimensions', /\.vread-page\{[^}]*grid-template-rows:6vh minmax\(0,1fr\) max\(4vh,34px\)/.test(vitalsCss) && /\.vread-actions\{[^}]*height:max\(4vh,34px\)/.test(vitalsCss) && /\.vread-actions button\{height:30px;min-height:30px;max-height:30px/.test(vitalsCss)],
  ['Changed frontend files have identical runtime copies', visitJs === read('backend/src/main/resources/static/VisitRecord/VisitRecord.js') && visitApi === read('backend/src/main/resources/static/VisitRecord/VisitRecordApi.js') && vitalsCss === read('backend/src/main/resources/static/ClinicalCare/VitalsReading.css') && queueJs === read('backend/src/main/resources/static/Queue/Queue.js')],
  ['Index source/runtime copies match and changed assets are cache-busted', index === read('backend/src/main/resources/static/index.html') && index.includes('VitalsReading.css?v=pr232-fixed-field-heights') && index.includes('VisitRecord/VisitRecord.js?v=pr232-no-direct-journey') && index.indexOf('/ClinicalCare/ClinicalCare.js?v=pr232-journey-queue') < index.indexOf('/Queue/Queue.js?v=pr232-journey-queue')]
];
let failed = 0;
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log(`\n${checks.length} PR-232 focused source checks passed.`);
