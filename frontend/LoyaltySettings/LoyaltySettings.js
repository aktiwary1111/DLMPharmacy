(function(){'use strict';
const root=document.getElementById('app'),endpoint='/api/v1/pharmacy/business-admin/loyalty-settings';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let settings={enabled:false,earning_points_per_currency:null,redemption_value_per_point:null,maximum_redemption_percent:null};
async function api(method='GET',body){const headers={Accept:'application/json','Content-Type':'application/json'};if(!['GET','HEAD'].includes(method.toUpperCase())){const csrfResponse=await fetch('/api/v1/auth/csrf',{credentials:'same-origin',headers:{Accept:'application/json'}});if(!csrfResponse.ok)throw Error(`Unable to obtain security token (${csrfResponse.status}).`);const csrf=await csrfResponse.json();if(!csrf?.headerName||!csrf?.token)throw Error('Security token response is incomplete.');headers[csrf.headerName]=csrf.token;}const response=await fetch(endpoint,{method,credentials:'same-origin',headers,...(body?{body:JSON.stringify(body)}:{})});const raw=await response.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{}if(!response.ok)throw Error(data.detail||data.message||data.error||raw||`Request failed (${response.status})`);return data?.data??data?.content??data;}
const field=(id,label,value,step,min,max,help)=>`<div class="loyalty-field"><label for="loyalty-${id}">${label}</label><input id="loyalty-${id}" name="${id}" type="number" step="${step}" min="${min}" ${max? `max="${max}"`:''} value="${value??''}" placeholder="Enter business rate"><small>${help}</small></div>`;
function render(message=''){root.innerHTML=`<section class="loyalty-page">
<header class="loyalty-header"><div><h1>Loyalty Programme Settings</h1><p>Configure one loyalty programme shared by all branches of this business.</p></div><span class="loyalty-status ${settings.enabled?'is-enabled':'is-disabled'}">${settings.enabled?'Enabled':'Disabled'}</span></header>
<div class="loyalty-notice" role="status" aria-live="polite">${esc(message|| (settings.enabled?'Loyalty is active using the business rates below.':'Loyalty is off. No points are earned or redeemed until you configure and enable it.'))}</div>
<form id="loyalty-form" novalidate>
<section class="loyalty-card"><h2>Business rates</h2><p>These values are set by the business and apply across every branch. No default rates are assumed.</p>
<div class="loyalty-grid">
${field('earningPointsPerCurrency','Points earned per ₹1',settings.earning_points_per_currency,'0.0001','0.0001',null,'Example: enter the number of points earned for each ₹1 spent.')}
${field('redemptionValuePerPoint','₹ value of 1 point',settings.redemption_value_per_point,'0.0001','0.0001',null,'Defines the cash value applied when a customer redeems one point.')}
${field('maximumRedemptionPercent','Maximum bill value payable with points (%)',settings.maximum_redemption_percent,'0.01','0','100','Caps the share of an eligible bill that can be paid using points.')}
</div></section>
<section class="loyalty-card loyalty-enable-card"><div><h2>Programme status</h2><p>Keep disabled while deciding rates. Enabling is blocked until all three values are valid.</p></div><label class="loyalty-toggle"><input type="checkbox" id="loyalty-enabled" name="loyaltyEnabled" ${settings.enabled?'checked':''}><span>Enable loyalty for this business</span></label></section>
<footer class="loyalty-actions"><span class="loyalty-scope">Business-wide settings · Shared across branches</span><button type="submit" class="loyalty-save">Save Settings</button></footer>
</form></section>`;
root.querySelector('#loyalty-form').addEventListener('submit',save);
}
async function save(event){event.preventDefault();const form=event.currentTarget;const payload={enabled:form.elements.loyaltyEnabled.checked,earningPointsPerCurrency:form.elements.earningPointsPerCurrency.value.trim()||null,redemptionValuePerPoint:form.elements.redemptionValuePerPoint.value.trim()||null,maximumRedemptionPercent:form.elements.maximumRedemptionPercent.value.trim()||null};
if(payload.enabled&&([payload.earningPointsPerCurrency,payload.redemptionValuePerPoint].some(v=>v===null||!Number.isFinite(Number(v))||Number(v)<=0)||payload.maximumRedemptionPercent===null||!Number.isFinite(Number(payload.maximumRedemptionPercent)))){window.toast?.('Enter valid earning, redemption and maximum bill percentage values before enabling.',true);return;}
if(payload.maximumRedemptionPercent!==null&&(Number(payload.maximumRedemptionPercent)<0||Number(payload.maximumRedemptionPercent)>100)){window.toast?.('Maximum redemption must be between 0 and 100%.',true);return;}
const button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='Saving…';
try{settings=await api('PUT',payload);render('Loyalty settings saved for this business.');window.toast?.('Loyalty settings saved.');}
catch(error){window.toast?.(error.message||'Unable to save loyalty settings.',true);render(error.message||'Unable to save loyalty settings.');}
finally{const current=root.querySelector('.loyalty-save');if(current){current.disabled=false;current.textContent='Save Settings';}}
}
async function open(){root.innerHTML='<section class="loyalty-page"><p>Loading loyalty settings…</p></section>';try{settings=await api();render();}catch(error){root.innerHTML=`<section class="loyalty-page"><h1>Loyalty Programme Settings</h1><p class="loyalty-error">${esc(error.message||'Unable to load settings.')}</p><button type="button" class="loyalty-save" id="loyalty-retry">Retry</button></section>`;root.querySelector('#loyalty-retry')?.addEventListener('click',open);}}
window.DLMLoyaltySettings={open};
})();