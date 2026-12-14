(function(){'use strict';
const BASE='/api/v1/pharmacy/sales';
async function request(url,options={}){const response=await fetch(url,{credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})},...options});const raw=await response.text();if(!response.ok){let message=raw;try{const data=JSON.parse(raw);message=data.detail||data.message||data.error||data.title||raw}catch(_){}throw new Error(message||`Request failed (${response.status})`)}return raw?JSON.parse(raw):null}
window.DLMPharmacyBillsApi={list(params={}){const q=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&String(v).trim())q.set(k,String(v))});return request(BASE+(q.size?'?'+q.toString():''))},detail(id){return request(BASE+'/'+encodeURIComponent(id))},create(body){return request(BASE,{method:'POST',body:JSON.stringify(body)})}};
})();
