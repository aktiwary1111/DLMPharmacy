const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=read('backend/src/main/java/com/dlmclinicflow/core/CoreApiController.java');
const schema=read('backend/src/main/resources/db/schema.sql');
const migration=read('backend/src/main/resources/db/migrations/V230__retire_appointments.sql');
const preflight=read('backend/src/main/resources/db/migrations/PR230_APPOINTMENT_DEPENDENCY_PREFLIGHT.sql');
const queue=read('frontend/Queue/Queue.js'),cc=read('frontend/ClinicalCare/ClinicalCare.js'),vitals=read('frontend/ClinicalCare/VitalsReading.js'),index=read('frontend/index.html'),nav=read('frontend/Navigation.js'),so=read('frontend/SchedulingOwners.js');
const checks=[
 ['Core API no longer queries Appointment table or exposes Appointment endpoints',!(/FROM appointments|JOIN appointments|@GetMapping\("\/appointments|@PostMapping\("\/appointments|appointment_id/.test(core))],
 ['Fresh schema does not create Appointment table or Appointment FK column',!(/CREATE TABLE IF NOT EXISTS appointments|appointment_id BIGINT REFERENCES appointments/.test(schema))],
 ['Migration archives rows before dropping table without CASCADE',migration.indexOf('SELECT a.id, to_jsonb(a)')<migration.indexOf('DROP TABLE IF EXISTS appointments;')&&migration.includes('to_jsonb(a)')&&!/DROP TABLE IF EXISTS appointments\s+CASCADE/i.test(migration)],
 ['Preflight script reports database foreign keys and active row count',preflight.includes('pg_constraint')&&preflight.includes('active_appointment_rows')],
 ['Queue opens Clinical Care directly by Journey ID and does not call Appointment API',queue.includes('const journeyId=row.journey_id')&&queue.includes('window.DLMClinicalCare.render({journeyId:String(journeyId),data:journeyData,initialTab:tab})')&&!queue.includes('/api/v1/appointments')],
 ['Clinical Care shell uses Journey ID, not Appointment ID',cc.includes('journeyId: null')&&cc.includes('render({journeyId,data,initialTab}')&&!cc.includes('appointmentId')],
 ['Vitals read-only tab uses Journey Vitals endpoint only',vitals.includes('/api/v1/vitals/journey/')&&!vitals.includes('/api/v1/vitals/appointment/')],
 ['Appointment page assets are no longer registered',!index.includes('/Appointment/Appointment')&&!nav.includes('appointments:window.DLMAppointment')],
 ['Scheduling Owner UI no longer exposes Appointment capability',!so.includes('soAppointment')&&!so.includes('appointment_enabled')],
 ['Vitals page keeps vertical grid at short heights',!read('frontend/ClinicalCare/VitalsReading.css').includes('(max-height:599px)')],
];
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}if(failed)process.exit(1);console.log(`\n${checks.length} PR-230 checks passed.`);
