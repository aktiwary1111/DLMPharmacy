(()=>{'use strict';
  const root=document.getElementById('app');
  const esc=value=>window.esc?window.esc(value):String(value??'');
  async function get(path){
    const response=await fetch('/api/v1/pharmacy'+path,{credentials:'same-origin',headers:{Accept:'application/json'}});
    if(response.status===401){location.href='/login.html';throw Error('Please sign in again.');}
    const body=await response.text();let data=null;try{data=body?JSON.parse(body):null}catch{}
    if(!response.ok)throw Error(data?.detail||data?.message||`Unable to load dashboard data (HTTP ${response.status}).`);
    return data;
  }
  const head=(kicker,title,subtitle)=>`<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><div class="muted">${subtitle}</div></div></div>`;
  async function open(){
    try{
      const summary=await get('/dashboard/summary');
      root.innerHTML=`<div class="pharmacy-module-page pharmacy-dashboard">${head('OVERVIEW','Good day','Your pharmacy workspace is ready for master-data setup.')}<div class="cards"><div class="card"><div class="metric-label">Medicine SKUs</div><div class="metric">${Number(summary.medicineCount||0)}</div></div><div class="card"><div class="metric-label">Active suppliers</div><div class="metric">${Number(summary.supplierCount||0)}</div></div><div class="card"><div class="metric-label">Registered customers</div><div class="metric">${Number(summary.customerCount||0)}</div></div><div class="card"><div class="metric-label">Implementation</div><div class="metric">Phase 1</div></div></div><section class="panel"><div class="panel-head"><h2>Implementation roadmap</h2><span class="pill">Foundation</span></div><p class="muted">Phase 1 establishes pharmacy profile, medicine master, categories, suppliers and optional customer records. Inventory, batch-level stock, purchase, POS billing and alert automation follow in later phases.</p></section></div>`;
    }catch(error){root.innerHTML=`<section class="panel"><h2>Dashboard could not be opened</h2><p class="muted">${esc(error.message||'Unable to load dashboard.')}</p><button type="button" class="btn secondary" id="dashboardRetry">Retry</button></section>`;root.querySelector('#dashboardRetry')?.addEventListener('click',open);window.toast?.(error.message||'Unable to load dashboard.',true);}
  }
  window.DLMPharmacyDashboard={open};
})();
