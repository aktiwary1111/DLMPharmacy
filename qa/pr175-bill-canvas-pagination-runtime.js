#!/usr/bin/env node
// PR182 source guard: exports are now painted from the production HTML bill DOM,
// not a second hand-authored canvas layout. Actual browser pagination is exercised
// by qa/pr179-canonical-pdf-browser-runtime.py.
const fs=require('fs'),path=require('path');
const source=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','frontend','Billing','Billing.js'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);}
const start=source.indexOf('  async function billCanvasPages(b,configOverride){');
const end=source.indexOf('  async function billJpgFile',start);
assert(start>=0&&end>start,'HTML-derived PDF page renderer not found');
const renderer=source.slice(start,end);
assert(renderer.includes('billDocumentContentHtml(b,cfg)'),'PDF renderer must use the production HTML bill content');
assert(renderer.includes('billDocumentCss()'),'PDF renderer must use the production HTML bill styles');
assert(renderer.includes('getBoundingClientRect()')&&renderer.includes('createTreeWalker'),'PDF text/box positions must come from the browser DOM');
assert(renderer.includes('ctx.fillText(g.text'),'DOM text must be painted at measured HTML coordinates');
assert(renderer.includes('Service row ${cursor+1} is taller'),'Oversized rows must fail explicitly rather than be silently cropped');
assert(!renderer.includes('const W=1120,H=792,pad=40'),'Old independent hard-coded canvas layout must not return');
assert(source.includes('function dataUrlBytes(dataUrl)'),'PDF JPEG encoding helper must exist');
console.log('PASS: PDF/JPG renderer reuses production HTML layout and DOM measurements');
console.log('PASS: over-height row handling rejects clipping instead of silently truncating');
console.log('PASS: PDF JPEG encoding helper is present');
