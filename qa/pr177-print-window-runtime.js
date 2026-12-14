#!/usr/bin/env node
// Run the production Print A4 helper with a mocked browser window.
// Confirms the action opens the same billPdfFile() used by Download and PDF attachments.
const fs = require('fs');
const vm = require('vm');
const sourcePath = process.argv[2];
if (!sourcePath) throw new Error('Usage: node pr177-print-window-runtime.js <Billing.js>');
const source = fs.readFileSync(sourcePath, 'utf8');
const start = source.indexOf("  async function openBillPrintWindow(b,mode='a4',preopenedWindow=null){");
const end = source.indexOf('  async function billCanvasPages(b,configOverride){', start);
if (start < 0 || end < 0) throw new Error('Production print helper not found');
const helper = source.slice(start, end);
const calls = {opened:0, pdf:0, replacement:null, printed:false, revokedAfter:0, toast:[]};
const fakeWindow = {
  opener: {},
  document: {open(){}, write(){}, close(){}},
  location: {replace(url){calls.replacement=url;}},
  close(){calls.closed=true;}
};
const context = {
  window: {open(){calls.opened++; return fakeWindow;}},
  URL: {createObjectURL(file){calls.pdf++; if(file.name!=='BILL00000022.pdf') throw new Error('Unexpected file from print action'); return 'blob:canonical-bill-pdf';}, revokeObjectURL(){}},
  setTimeout(fn,ms){calls.revokedAfter=ms;},
  async billPdfFile(){return {name:'BILL00000022.pdf',type:'application/pdf'};},
  async assertValidBillPdf(file){return file;},
  toast(msg){calls.toast.push(String(msg));},
  console
};
vm.createContext(context);
vm.runInContext(`${helper}\nthis.__print = openBillPrintWindow;`, context);
(async()=>{
  await context.__print({bill_number:'BILL00000022'}, 'a4');
  if (calls.opened!==1 || calls.pdf!==1 || calls.replacement!=='blob:canonical-bill-pdf') throw new Error(`Print path did not open the canonical PDF: ${JSON.stringify(calls)}`);
  if (calls.printed) throw new Error('Print path still called a separate HTML window.print() path');
  if (calls.revokedAfter < 60*1000) throw new Error('Object URL lifetime too short for the PDF viewer');
  if (!calls.toast.some(s=>s.includes('Use the PDF viewer controls to Print or Save'))) throw new Error('Expected print/save guidance toast');
  console.log('PASS: Print A4 opens the canonical PDF blob and does not invoke independent HTML printing.');
})().catch(error=>{console.error('FAIL:',error.stack||error);process.exit(1);});
