#!/usr/bin/env node
// Source guard for PDF page geometry. Real Chromium output/page-count checks are in
// qa/pr179-canonical-pdf-browser-runtime.py.
const fs=require('fs'),path=require('path');
const source=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','frontend','Billing','Billing.js'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);}
assert(source.includes('const pageWidth=841.8898,pageHeightA4=595.2756'),'PDF MediaBox must be A4 landscape');
assert(source.includes('/MediaBox [0 0 ${pageWidth} ${pageHeightA4}]'),'Each PDF page must declare the A4 landscape MediaBox');
assert(source.includes('const pages=await billCanvasPages(b,configOverride)'),'PDF must use the HTML-derived canonical page renderer');
console.log('PASS: canonical PDF uses A4 landscape MediaBox and HTML-derived pages');
