(()=>{'use strict';
/* Procurement Lifecycle: page title and tab bar only. Each tab is its own page with its own JS and CSS file. */
const TABS=[{key:'requisitions',label:'Requisitions',page:'DLMProcurementRequisitions'},
 {key:'orders',label:'Purchase Orders',page:'DLMProcurementOrders'},
 {key:'grns',label:'Goods Receipt',page:'DLMProcurementGoodsReceipt'},
 {key:'invoices',label:'Supplier Invoices',page:'DLMProcurementInvoices'},
 {key:'schemes',label:'Schemes',page:'DLMProcurementSchemes'},
 {key:'analytics',label:'Cost Analysis',page:'DLMProcurementCostAnalysis'},
 {key:'payments',label:'Supplier Payments',page:'DLMProcurementPayments'}];
let active='requisitions',app=null;
async function openTab(key,keep=false){
 active=key;app.querySelectorAll('[data-proc-tab]').forEach(b=>b.classList.toggle('active',b.dataset.procTab===key));
 const content=document.createElement('div');content.id='procContent';content.className='proc-content';content.innerHTML='<p class="proc-loading">Loading…</p>';app.querySelector('#procContent').replaceWith(content);
 await window[TABS.find(t=>t.key===key).page].open(content,keep);
}
async function openLanding(initialTab){
 app=document.getElementById('app');if(!app)return;if(TABS.some(t=>t.key===initialTab))active=initialTab;
 app.innerHTML=`<section class="dlm-procurement"><header class="proc-head"><h1>Procurement Lifecycle</h1><button type="button" id="procRefresh">Refresh</button></header><nav class="proc-tabs" aria-label="Procurement modules">${TABS.map(t=>`<button type="button" data-proc-tab="${t.key}">${t.label}</button>`).join('')}</nav><div id="procContent" class="proc-content"></div></section>`;
 app.querySelectorAll('[data-proc-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.procTab));app.querySelector('#procRefresh').onclick=()=>openTab(active,true);await openTab(active);
}
window.DLMProcurement={openLanding};
})();
