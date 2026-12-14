const fs = require('fs');
const path = require('path');
const vm = require('vm');
const base = path.resolve(__dirname, '..', 'frontend', 'ClinicalCare');
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const window = { DLMClinicalCareTabs: {}, DLMClinicalCareUI: { esc, clean: value => String(value || '—').replaceAll('_',' '), visit: value => value == null ? '—' : `V-${String(value).padStart(6,'0')}` } };
const contextData = { patient_id:'patient-1', patient_first:'Asha', patient_last:'Test', mrn:'MRN-1', mobile:'9876543210', gender:'Female', blood_group:'O+', allergies:'Penicillin', visit_number:123, service_date:'2026-10-12', doctor_first:'Priya', doctor_last:'Doctor', journey_purpose:'CONSULTATION', clinical_care_id:'clinical-1' };
const data = { context:contextData, vitals:{temperature_c:37,pulse_bpm:80,systolic_bp:120,diastolic_bp:80,weight_kg:60,height_cm:160,spo2_percent:99,respiratory_rate:16}, consultation:{chief_complaint:'Headache',diagnosis:'Tension headache',clinical_notes:'Sample note',advice:'Hydration'}, medicines:[], investigations:[], procedures:[], alliedServices:[], documents:[], history:[] };
async function api(url) {
  if (url.endsWith('/overview')) return { patient:contextData, counts:{visits:1} };
  if (url.includes('/tab?') || url.includes('/api/v172/prescriptions?')) return { items:[] };
  return {};
}
const document = { getElementById:() => null };
const sandbox = { window, api, document, console, toast:() => {}, patient360:() => {}, journeyDetails:() => {}, v065OpenClinical:() => {}, v090PrescriptionPage:() => {}, v090OpenProcedure:() => {}, v090OpenAllied:() => {}, v090UploadGeneric:() => {}, v090CompleteJourney:() => {}, cleanErr:error => String(error) };
for (const file of fs.readdirSync(base).filter(name => name.endsWith('.js') && name !== 'ClinicalCare.js')) {
  vm.runInNewContext(fs.readFileSync(path.join(base,file),'utf8'), sandbox, { filename:file });
}
(async () => {
  const expected = ['PatientHistory','Vitals','ClinicalNotes','Diagnosis','Prescription','Investigations','ProcedureService','Documents','FollowUp'];
  for (const name of expected) {
    const module = window.DLMClinicalCareTabs[name];
    if (!module || typeof module.render !== 'function') throw new Error(`Missing renderer: ${name}`);
    const html = await module.render({ journeyId:123, context:contextData, data, esc, clean:window.DLMClinicalCareUI.clean, visit:window.DLMClinicalCareUI.visit });
    if (typeof html !== 'string' || html.length < 100) throw new Error(`Renderer returned no useful workspace: ${name}`);
    console.log(`PASS ${name}: ${html.length} HTML characters`);
  }
})().catch(error => { console.error(error); process.exit(1); });
