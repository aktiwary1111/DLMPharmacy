(function(){'use strict';
const root=document.getElementById('app'),endpoint='/api/v1/pharmacy/business-admin/loyalty-settings';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let settings={enabled:false,earning_points_per_currency:null,redemption_value_per_point:null,maximum_redemption_percent:null};
async function api(method='GET',body){const headers={Accept:'application/json','Content-Type':'application/json'};if(!['GET','HEAD'].includes(method.toUpperCase())){const csrfResponse=await fetch('/api/v1/auth/csrf',{credentials:'same-origin',headers:{Accept:'application/json'}});if(!csrfResponse.ok)throw Error(`Unable to obtain security token (${csrfResponse.status}).`);const csrf=await csrfResponse.json();if(!csrf?.headerName||!csrf?.token)throw Error('Security token response is incomplete.');headers[csrf.headerName]=csrf.token;}const response=await fetch(endpoint,{method,credentials:'same-origin',headers,...(body?{body:JSON.stringify(body)}:{})});const raw=await response.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{}if(!response.ok)throw Error(data.detail||data.message||data.error||raw||`Request failed (${response.status})`);return data?.data??data?.content??data;}
const field=(id,label,value,step,min,max)=>`<div class="loyalty-field"><label for="loyalty-${id}">${label}</label><input id="loyalty-${id}" name="${id}" type="number" step="${step}" min="${min}" ${max!==null? `max="${max}"`:''} value="${value??''}" placeholder="Enter value" required></div>`;
function render(message=''){root.innerHTML=`<section class="loyalty-page">
<header class="loyalty-header"><div class="loyalty-page-title"><h1>Loyalty Programme Settings</h1></div><span class="loyalty-status ${settings.enabled?'is-enabled':'is-disabled'}">${settings.enabled?'Enabled':'Disabled'}</span></header>
<form id="loyalty-form" novalidate>
<section class="loyalty-card"><div class="loyalty-section-header"><h2>Business Rates</h2></div>
<div class="loyalty-grid">
${field('earningPointsPerCurrency','Points earned per ₹1',settings.earning_points_per_currency,'0.0001','0.0001',null)}
${field('redemptionValuePerPoint','₹ value of 1 point',settings.redemption_value_per_point,'0.0001','0.0001',null)}
${field('maximumRedemptionPercent','Maximum bill value payable with points (%)',settings.maximum_redemption_percent,'0.01','0','100')}
</div></section>
<section class="loyalty-card loyalty-enable-card"><div class="loyalty-section-header"><h2>Programme Status</h2></div><label class="loyalty-toggle"><input type="checkbox" id="loyalty-enabled" name="loyaltyEnabled" ${settings.enabled?'checked':''}><span>Enable loyalty for this business</span></label></section>
<div class="loyalty-feedback" role="status" aria-live="polite">${esc(message)}</div>
<footer class="loyalty-actions"><span class="loyalty-scope">Business-wide · All branches</span><button type="submit" class="loyalty-save">Save Settings</button></footer>
</form></section>`;
const form=root.querySelector('#loyalty-form');form.addEventListener('submit',save);
const enabled=form.elements.loyaltyEnabled;const sync=()=>{const valid=['earningPointsPerCurrency','redemptionValuePerPoint'].every(n=>Number(form.elements[n].value)>0)&&form.elements.maximumRedemptionPercent.value!==''&&Number(form.elements.maximumRedemptionPercent.value)>=0&&Number(form.elements.maximumRedemptionPercent.value)<=100;enabled.disabled=!valid&&!settings.enabled;if(!valid)enabled.checked=false;};form.querySelectorAll('input[type="number"]').forEach(input=>input.addEventListener('input',sync));sync();
}
async function save(event){event.preventDefault();const form=event.currentTarget;const payload={enabled:form.elements.loyaltyEnabled.checked,earningPointsPerCurrency:form.elements.earningPointsPerCurrency.value.trim()||null,redemptionValuePerPoint:form.elements.redemptionValuePerPoint.value.trim()||null,maximumRedemptionPercent:form.elements.maximumRedemptionPercent.value.trim()||null};
if(payload.enabled&&([payload.earningPointsPerCurrency,payload.redemptionValuePerPoint].some(v=>v===null||!Number.isFinite(Number(v))||Number(v)<=0)||payload.maximumRedemptionPercent===null||!Number.isFinite(Number(payload.maximumRedemptionPercent))||Number(payload.maximumRedemptionPercent)<0||Number(payload.maximumRedemptionPercent)>100)){const feedback=root.querySelector('.loyalty-feedback');if(feedback)feedback.textContent='Enter valid rates before enabling loyalty.';return;}
const button=form.querySelector('[type="submit"]');button.disabled=true;button.textContent='Saving…';
try{settings=await api('PUT',payload);render('Settings saved successfully.');window.toast?.('Loyalty settings saved.');}
catch(error){const feedback=root.querySelector('.loyalty-feedback');if(feedback)feedback.textContent=error.message||'Unable to save settings.';window.toast?.(error.message||'Unable to save loyalty settings.',true);}
finally{const current=root.querySelector('.loyalty-save');if(current){current.disabled=false;current.textContent='Save Settings';}}
}
async function open(){root.innerHTML='<section class="loyalty-page"><header class="loyalty-header"><h1>Loyalty Programme Settings</h1></header><div class="loyalty-loading">Loading…</div></section>';try{settings=await api();render();}catch(error){root.innerHTML=`<section class="loyalty-page"><header class="loyalty-header"><h1>Loyalty Programme Settings</h1></header><p class="loyalty-error">${esc(error.message||'Unable to load settings.')}</p><button type="button" class="loyalty-save" id="loyalty-retry">Retry</button></section>`;root.querySelector('#loyalty-retry')?.addEventListener('click',open);}}
window.DLMLoyaltySettings={open};
})();