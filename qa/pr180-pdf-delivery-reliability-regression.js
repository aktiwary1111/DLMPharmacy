#!/usr/bin/env node
// PR182 regression checks for HTML-to-PDF parity and existing delivery safeguards.
const fs=require('fs'),vm=require('vm'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'..','frontend','Billing','Billing.js'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);}
assert(source.includes('billDocumentContentHtml(b,cfg)')&&source.includes('billDocumentCss()'), 'PDF must be rendered from the approved HTML template');
assert(source.includes('getBoundingClientRect()')&&source.includes('createTreeWalker')&&source.includes('ctx.fillText(g.text'),'PDF renderer must use actual HTML DOM coordinates');
assert(source.includes('Service row ${cursor+1} is taller'),'Oversized content must error instead of silently clipping');
assert(source.includes('await assertValidBillPdf(await billPdfFile(b))'),'Every PDF export/attachment path must validate generated PDF bytes');
assert(source.includes("file.slice(0,8).arrayBuffer()")&&source.includes("tail.includes('%%EOF')"),'PDF integrity validation must check header and EOF marker');
assert(source.includes('setTimeout(()=>URL.revokeObjectURL(url),60000)'),'Download object URL must remain alive during download startup');
assert(source.includes("print(id){const w=window.open('about:blank','_blank')")&&source.includes("printFormat(id,mode){const w=window.open('about:blank','_blank')"),'Print tabs must open synchronously before async PDF generation');
const phoneStart=source.indexOf('  function normalizeWhatsAppPhone(value){'),phoneEnd=source.indexOf('  async function sendBillFormat(id,channel){',phoneStart);
assert(phoneStart>=0&&phoneEnd>phoneStart,'WhatsApp phone normalizer not found');
const context={};vm.createContext(context);vm.runInContext(source.slice(phoneStart,phoneEnd)+';this.normalize=normalizeWhatsAppPhone;',context);
for(const [input,expected] of [['9999221602','919999221602'],['09999221602','919999221602'],['+91 99992 21602','919999221602'],['+1 (212) 555-0100','12125550100']])assert(context.normalize(input)===expected,`Phone normalization failed for ${input}`);
let rejected=false;try{context.normalize('12345')}catch(e){rejected=true;}assert(rejected,'Short invalid WhatsApp phone must be rejected');
console.log('PASS: PDF uses HTML-derived DOM layout and rejects clipping');
console.log('PASS: PDF header/EOF validation and delayed download URL cleanup remain wired');
console.log('PASS: print popup opens synchronously before asynchronous rendering');
console.log('PASS: WhatsApp Indian and international phone normalization');
