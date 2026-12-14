#!/usr/bin/env node
// Runtime check for desktop/mobile WhatsApp target generation and popup-block detection.
const fs=require('fs'),vm=require('vm'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'..','frontend','Billing','Billing.js'),'utf8');
const start=source.indexOf('  function openWhatsAppTarget(phone,text){');
const end=source.indexOf('  async function fileToBase64(file){',start);
if(start<0||end<0)throw new Error('WhatsApp target helper not found');
const helper=source.slice(start,end);
function run(userAgent,blocked=false){
  let openedUrl=null;
  const window={open(url){openedUrl=url;return blocked?null:{opener:{}};}};
  const context={window,navigator:{userAgent}};vm.createContext(context);vm.runInContext(helper+';this.__openWhatsAppTarget=openWhatsAppTarget;',context);
  const target=context.__openWhatsAppTarget('9119221601','Bill BILL00000024 ready');
  return {target,openedUrl};
}
let r=run('Mozilla/5.0 (Windows NT 10.0; Win64; x64)');
if(!r.openedUrl.startsWith('https://web.whatsapp.com/send?phone=9119221601&text='))throw new Error('Desktop WhatsApp Web URL is incorrect');
if(r.target.waWindow.opener!==null)throw new Error('Opened WhatsApp tab retains opener access');
r=run('Mozilla/5.0 (Linux; Android 14)');
if(!r.openedUrl.startsWith('https://wa.me/9119221601?text='))throw new Error('Mobile wa.me URL is incorrect');
r=run('Mozilla/5.0 (Windows NT 10.0; Win64; x64)',true);
if(r.target.waWindow!==null)throw new Error('Popup-blocked target was not detectable');
console.log('PASS: desktop WhatsApp Web, mobile wa.me, opener isolation and popup-block detection.');
