#!/usr/bin/env node
// PR182 regression: View remains semantic HTML; Print, Download, and attachments use
// the same PDF builder whose page pixels are derived from that production HTML template.
const fs=require('fs'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'..','frontend','Billing','Billing.js'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);}
const view=source.slice(source.indexOf('  async function showBillView(id){'),source.indexOf('  async function showBillDownload(id){'));
assert(view.includes('billDocumentContentHtml(b,config)'),'Bill View must render the semantic HTML template');
assert(!view.includes('billCanvasPages(')&&!view.includes('billCanvasPreviewHtml'),'Bill View must not be replaced with a canvas image');
assert(source.includes('const pages=await billCanvasPages(b,configOverride)'),'PDF builder must consume canonical HTML-derived pages');
assert(source.includes('billDocumentContentHtml(b,cfg)')&&source.includes('billDocumentCss()'),'PDF renderer must use the same HTML content and CSS functions as View');
assert(source.includes("normalized==='PDF') downloadFile(await assertValidBillPdf(await billPdfFile(b)))"),'Download must use the canonical PDF builder');
assert(source.includes("format==='PDF'?await assertValidBillPdf(await billPdfFile(b)):await billJpgFile(b)"),'Send attachment must use the canonical PDF builder');
console.log('PASS: Bill View remains semantic HTML; PDF exports/attachments derive from the same HTML template');
