const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'frontend/index.html'), 'utf8');
const feature = fs.readFileSync(path.join(root, 'frontend/ApplicationFeatureModules.js'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'frontend/ClinicalCare/ClinicalCare.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'frontend/ClinicalCare/ClinicalCare.css'), 'utf8');
const expected = ['ClinicalCare','PatientHistory','Vitals','ClinicalNotes','Diagnosis','Prescription','Investigations','ProcedureService','Documents','FollowUp'];
const errors = [];
for (const name of expected) {
  if (!fs.existsSync(path.join(root, `frontend/ClinicalCare/${name}.js`))) errors.push(`Missing JS module: ${name}`);
  if (!fs.existsSync(path.join(root, `frontend/ClinicalCare/${name}.css`))) errors.push(`Missing CSS module: ${name}`);
  if (!index.includes(`/ClinicalCare/${name}.js`)) errors.push(`JS not registered in index: ${name}`);
  if (!index.includes(`/ClinicalCare/${name}.css`)) errors.push(`CSS not registered in index: ${name}`);
}
if (!/\['history','▣','Patient History'/.test(shell)) errors.push('Patient History is not the first tab.');
if (!/background:#fff!important/.test(css)) errors.push('Clinical Care page background is not explicitly white.');
if (!/window\.DLMClinicalCare\.render/.test(feature)) errors.push('Clinical Care route is not delegated to the dedicated shell.');
if (/v090-care-grid|v090VitalsCard|v090ConsultCard|v090InvestCard/.test(feature)) errors.push('Obsolete all-cards Clinical Care renderer remains.');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`PASS PR-224 structure: ${expected.length} dedicated JS/CSS pairs, History first, white page, old dashboard renderer removed.`);
