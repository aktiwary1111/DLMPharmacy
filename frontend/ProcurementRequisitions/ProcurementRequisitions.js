(()=>{'use strict';
/* Procurement > Requisitions. This page uses only its own methods and its own stylesheet, ProcurementRequisitions.css. */
const API='/api/v1/pharmacy/procurement',ROOT='dlm-procurement-requisitions';
let root=null,cache={},loadSequence=0,fitObserver=null;
const view={page:0,size:10,sort:'',dir:'asc',filters:{},hidden:{}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=(m,e=false)=>window.toast?.(m,e);
const day=v=>v?String(v).slice(0,10):'';
async function req(path,options={}){const r=await fetch(API+path,{credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})},...options});const t=await r.text();let d;try{d=t?JSON.parse(t):{}}catch{d={message:t}}if(!r.ok)throw Error(d.detail||d.message||d.title||'Request failed');return d}
async function master(path){const r=await fetch('/api/v1/pharmacy/'+path,{credentials:'same-origin'});if(!r.ok)throw Error('Unable to load '+path);return r.json()}
let editingRecord=null;
function table(headers,rows){return `<div class="proc-table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="proc-empty">No records yet</td></tr>`}</tbody></table></div>`}
function action(label,id,kind){return `<button class="btn secondary proc-action" data-proc-action="${kind}" data-id="${id}">${label}</button>`}
/* List: filter, sort, columns, export, total and pages, laid out like the Customer List. */
function fitRows(){const wrap=root?.querySelector('.proc-list-table');if(!wrap)return;const head=wrap.querySelector('thead')?.offsetHeight||26;wrap.style.setProperty('--proc-row-height',Math.max(30,Math.floor((wrap.clientHeight-head-1)/view.size))+'px')}
function showList(target,opt){
 const text=(c,x)=>{const v=c.value?c.value(x):x[c.key];return v===null||v===undefined||v===''?'—':String(v)};
 const columns=()=>opt.columns.filter(c=>!view.hidden[c.key]);
 const matching=()=>{let a=[...opt.rows];for(const [key,wanted] of Object.entries(view.filters)){const c=opt.columns.find(y=>y.key===key);if(c&&wanted)a=a.filter(x=>text(c,x).toLowerCase().includes(wanted.toLowerCase()));}const by=opt.columns.find(y=>y.key===view.sort);if(by)a.sort((x,y)=>text(by,x).localeCompare(text(by,y),undefined,{numeric:true,sensitivity:'base'})*(view.dir==='asc'?1:-1));return a};
 const draw=()=>{
  const all=matching(),pages=Math.max(1,Math.ceil(all.length/view.size));view.page=Math.min(view.page,pages-1);const shown=all.slice(view.page*view.size,(view.page+1)*view.size),cols=columns();
  target.innerHTML=`<section class="proc-list"><header class="proc-list-head"><div class="proc-list-title"><h2>${esc(opt.title)}</h2><small>(Total ${all.length.toLocaleString()} records)</small></div><div class="proc-list-tools"><button type="button" class="proc-tool" id="procClearFilters">Clear Filters</button><button type="button" class="proc-tool" id="procExport">⇩ Export</button><button type="button" class="proc-tool" id="procColumns">⚙ Columns</button>${opt.create?`<button type="button" class="proc-primary" id="procCreate">${esc(opt.create)}</button>`:''}</div><div class="proc-columns-menu" id="procColumnsMenu" hidden>${opt.columns.map(c=>`<label><input type="checkbox" data-column="${c.key}" ${view.hidden[c.key]?'':'checked'}> ${esc(c.label)}</label>`).join('')}</div></header>${opt.hint?`<p class="proc-hint">${esc(opt.hint)}</p>`:''}<div class="proc-table-wrap proc-list-table"><table><thead><tr>${cols.map(c=>`<th><span class="proc-column"><span class="proc-column-label">${esc(c.label)}</span><button type="button" class="proc-filter ${view.filters[c.key]?'active':''}" data-filter="${c.key}" aria-label="Filter ${esc(c.label)}" title="Filter ${esc(c.label)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg></button><button type="button" class="proc-sort" data-sort="${c.key}" data-dir="${view.sort===c.key?view.dir:''}" aria-label="Sort ${esc(c.label)}"></button></span></th>`).join('')}${opt.actions?'<th>Actions</th>':''}</tr></thead><tbody>${shown.map(x=>`<tr>${cols.map(c=>`<td>${c.cell?c.cell(x):esc(text(c,x))}</td>`).join('')}${opt.actions?`<td class="proc-actions">${opt.actions(x)}</td>`:''}</tr>`).join('')||`<tr><td colspan="${cols.length+1}" class="proc-empty">${opt.rows.length?'No records match the selected filters.':'No records yet'}</td></tr>`}</tbody></table></div><footer class="proc-pager"><span>Showing ${all.length?view.page*view.size+1:0} - ${Math.min((view.page+1)*view.size,all.length)} of ${all.length} records</span><div><button type="button" class="proc-page" id="procPrevPage" ${view.page===0?'disabled':''} aria-label="Previous page">‹</button><button type="button" class="proc-page active">${view.page+1}</button><button type="button" class="proc-page" id="procNextPage" ${view.page>=pages-1?'disabled':''} aria-label="Next page">›</button><label for="procPageSize">Rows</label><select id="procPageSize">${[10,15,20].map(n=>`<option ${view.size===n?'selected':''}>${n}</option>`).join('')}</select></div></footer></section>`;
  const on=(id,fn)=>{const e=target.querySelector('#'+id);if(e)e.onclick=fn};
  on('procClearFilters',()=>{view.filters={};view.page=0;draw()});on('procPrevPage',()=>{view.page--;draw()});on('procNextPage',()=>{view.page++;draw()});on('procCreate',()=>opt.onCreate());
  on('procColumns',()=>{const menu=target.querySelector('#procColumnsMenu');menu.hidden=!menu.hidden});
  on('procExport',()=>{const quote=v=>'"'+String(v).replaceAll('"','""')+'"',csv='\ufeff'+[cols.map(c=>quote(c.label)).join(','),...all.map(x=>cols.map(c=>quote(text(c,x))).join(','))].join('\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='DLM-Pharmacy-'+opt.title.replace(/[^A-Za-z]+/g,'-')+'.csv';a.click();URL.revokeObjectURL(url)});
  target.querySelector('#procPageSize').onchange=e=>{view.size=Number(e.target.value);view.page=0;draw()};
  target.querySelectorAll('[data-column]').forEach(box=>box.onchange=()=>{view.hidden[box.dataset.column]=!box.checked;if(!columns().length)view.hidden[box.dataset.column]=false;draw();target.querySelector('#procColumnsMenu').hidden=false});
  target.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{view.dir=view.sort===b.dataset.sort&&view.dir==='asc'?'desc':'asc';view.sort=b.dataset.sort;draw()});
  target.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
   target.querySelector('.proc-filter-panel')?.remove();const key=b.dataset.filter,label=opt.columns.find(c=>c.key===key).label,list=target.querySelector('.proc-list'),panel=document.createElement('section');panel.className='proc-filter-panel';
   panel.innerHTML=`<div><b>Filter ${esc(label)}</b><button type="button" class="proc-filter-close" aria-label="Close filter">×</button></div><input id="procFilterValue" value="${esc(view.filters[key]||'')}" placeholder="Search ${esc(label)}…"><div><button type="button" class="proc-filter-clear">Clear</button><button type="button" class="proc-filter-apply">Apply</button></div>`;
   list.appendChild(panel);const box=b.getBoundingClientRect(),area=list.getBoundingClientRect();panel.style.top=box.bottom-area.top+4+'px';panel.style.left=Math.max(4,Math.min(box.left-area.left-90,area.width-216))+'px';
   const field=panel.querySelector('input'),apply=value=>{if(value)view.filters[key]=value;else delete view.filters[key];view.page=0;draw()};field.focus();field.onkeydown=e=>{if(e.key==='Enter')apply(field.value.trim());if(e.key==='Escape')panel.remove()};
   panel.querySelector('.proc-filter-close').onclick=()=>panel.remove();panel.querySelector('.proc-filter-clear').onclick=()=>apply('');panel.querySelector('.proc-filter-apply').onclick=()=>apply(field.value.trim())});
  fitObserver?.disconnect();if(typeof ResizeObserver!=='undefined'){fitObserver=new ResizeObserver(fitRows);fitObserver.observe(target.querySelector('.proc-list-table'))}fitRows();
 };
 draw();
}
/* Form: titled sections, a red star on required fields and the action bar, laid out like Register Customer. */
const part=(title,icon)=>`<i hidden data-section="${title}" data-icon="${icon}"></i>`;
function markRequired(form){form.querySelectorAll('label').forEach(label=>{const field=label.querySelector('input,select,textarea'),star=label.querySelector('.proc-star'),needed=Boolean(field&&field.required&&!field.readOnly&&!['radio','checkbox'].includes(field.type));if(needed&&!star){const mark=document.createElement('b');mark.className='proc-star';mark.setAttribute('aria-hidden','true');field.before(mark)}else if(!needed&&star)star.remove()})}
function form(title,fields,submitText){
 const host=root;host.innerHTML=`<section class="proc-workspace"><header><h2>${esc(title)}</h2><button type="button" class="proc-primary" id="procClose">← Back</button></header><form id="procForm"><div class="proc-form-body"></div><footer><button type="button" class="proc-secondary" id="procCancel">Cancel</button><button class="proc-primary" type="submit">${esc(submitText)}</button></footer></form></section>`;
 const f=host.querySelector('form'),body=f.querySelector('.proc-form-body'),holder=document.createElement('div');holder.innerHTML=fields;let grid=null;
 const open=(name,icon)=>{const box=document.createElement('section');box.className='proc-section';box.innerHTML=`<div class="proc-section-header"><span class="proc-section-icon" aria-hidden="true">${icon}</span><h2>${name}</h2></div><div class="proc-form-grid"></div>`;body.appendChild(box);grid=box.lastElementChild};
 for(const node of [...holder.childNodes]){if(node.dataset?.section)open(node.dataset.section,node.dataset.icon);else{if(!grid)open('Details','📋');grid.appendChild(node)}}
 host.querySelectorAll('#procClose,#procCancel').forEach(b=>b.onclick=()=>load());markRequired(f);new MutationObserver(()=>markRequired(f)).observe(f,{childList:true,subtree:true,attributes:true,attributeFilter:['required','readonly']});return f}
const input=(label,name,type='text',required=true)=>`<label>${label}<input name="${name}" type="${type}" ${type==='number'?'step="0.001"':''} ${required?'required':''}></label>`;
const select=(label,name,options,required=true)=>`<label>${label}<select name="${name}" ${required?'required':''}><option value="">Select</option>${options.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></label>`;
async function load(){const sequence=++loadSequence;try{
 const rows=await req('/requisitions');if(sequence!==loadSequence)return;
 showList(root,{title:'Purchase Requisitions',create:'New Requisition',onCreate:create,rows,
  columns:[{key:'requisition_number',label:'Number'},{key:'status',label:'Status',cell:x=>'<span class="proc-status">'+esc(x.status)+'</span>'},{key:'requested_by',label:'Requested By',value:x=>x.requested_by_name||x.requested_by},{key:'created_at',label:'Request Date',value:x=>day(x.created_at||x.requested_at)},{key:'required_by_date',label:'Required By',value:x=>day(x.required_by_date)},{key:'approved_by',label:'Approver',value:x=>x.approved_by_name||x.approved_by},{key:'decision_reason',label:'Decision / Reason'},{key:'approved_at',label:'Approved At',value:x=>day(x.approved_at)},{key:'revision_number',label:'Revision',value:x=>x.revision_number||1},{key:'notes',label:'Justification'}],
  actions:x=>(['DRAFT','RETURNED'].includes(x.status)?action('Edit',x.id,'edit-requisition')+action('Submit',x.id,'submit-requisition'):'')+(x.status==='SUBMITTED'?action('Approve',x.id,'approve-requisition')+action('Reject',x.id,'reject-requisition')+action('Return',x.id,'return-requisition'):'')+action('History',x.id,'requisition-history')});
}catch(e){if(sequence===loadSequence)root.innerHTML='<p class="proc-error" role="alert">'+esc(e.message)+'</p>'}}
async function create(){try{

  const [meds,suppliers,context,identity]=await Promise.all([master('medicines'),master('supplier-master/suppliers'),fetch('/api/v1/context/snapshot',{credentials:'same-origin'}).then(async r=>{if(!r.ok)throw Error('Unable to load authenticated operating context');return r.json()}),fetch('/api/v1/auth/me',{credentials:'same-origin'}).then(async r=>{if(!r.ok)throw Error('Unable to load authenticated user');return r.json()})]);
  const editing=editingRecord||null;editingRecord=null;
  const existing=editing?await req('/requisitions/'+editing):null;
  const f=form(editing?'Edit Purchase Requisition':'New Purchase Requisition',
   part('Requisition Information','📋')+'<section class="proc-req-header"><div class="proc-req-header-grid">'+
    '<label>Requisition Number<input name="requisitionNumber" value="Generated automatically on save" readonly aria-readonly="true"></label>'+
    '<label>Business<input name="businessDisplay" readonly aria-readonly="true"></label>'+
    '<label>Branch<input name="branchDisplay" readonly aria-readonly="true"></label>'+
    '<label>Requested By<input name="requestedByDisplay" readonly aria-readonly="true"></label>'+
    '<label>Request Date<input name="requestDateDisplay" readonly aria-readonly="true"></label>'+
    '<label>Required By Date<input name="requiredByDate" type="date" required></label>'+
    '<label>Justification / Notes<input name="notes" maxlength="1000" placeholder="Reason for this requisition"></label>'+
   '</div></section>'+
   part('Medicines','💊')+'<section class="proc-req-lines"><div class="proc-grn-lines-head"><h3>Medicine requirements</h3><button type="button" class="btn secondary" id="addReqLine">Add medicine</button></div><div class="proc-req-rows" id="reqLines"></div></section>',
   editing?'Save Changes':'Save Draft');
  f.elements.requisitionNumber.value=existing?.requisition_number||'Generated automatically on save';
  f.elements.requisitionNumber.readOnly=true;
  const access=window.EFFECTIVE_ACCESS||{};
  f.elements.businessDisplay.value=existing?.business_name||context.business?.name||context.business?.legal_name||access.businessName||'—';
  f.elements.branchDisplay.value=existing?.branch_name||context.activeBranch?.name||access.activeBranchName||access.activeBranch?.name||access.branchName||'—';
  f.elements.requestedByDisplay.value=existing?.requested_by_name||identity.username||access.username||'Current user';
  f.elements.requestDateDisplay.value=existing?.created_at?new Date(existing.created_at).toLocaleDateString():new Date().toLocaleDateString();
  f.elements.requiredByDate.value=existing?.required_by_date||'';f.elements.notes.value=existing?.notes||'';
  const rows=f.querySelector('#reqLines');
  const medicineOptions=meds.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.medicine_name+' · '+m.sku)+'</option>').join('');
  const supplierOptions=suppliers.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.supplier_name)+'</option>').join('');
  const addLine=(line={})=>{
   const node=document.createElement('section');node.className='proc-req-line';
   node.innerHTML='<button type="button" class="btn secondary proc-remove-line" data-remove-line aria-label="Remove medicine row" title="Remove this medicine">×</button>'+
    '<div class="proc-req-line-grid"><label>Search medicine<input type="search" data-medicine-search placeholder="Type medicine name or SKU"></label><label>Medicine<select name="medicineId" required><option value="">Select medicine</option>'+medicineOptions+'</select></label>'+
    '<label>Preferred supplier (optional)<select name="preferredSupplierId"><option value="">No preference</option>'+supplierOptions+'</select></label>'+
    '<label>Requested quantity<input name="requestedQuantity" type="number" min="0.001" step="0.001" required></label>'+
    '<label>Demand adjustment<input name="demandAdjustment" type="number" min="0" step="0.001" value="0"></label>'+
    '<label>Forecast demand (optional)<input name="expectedDemand" type="number" min="0" step="0.001" placeholder="Use 60-day net sales"></label>'+
    '<label>Current Available Stock<input data-stock readonly value="Calculated on selection"></label><label>Minimum Stock Level<input data-minimum readonly value="Calculated on selection"></label><label>System Expected Demand (60-day net sales less posted returns)<input data-system-demand readonly value="Calculated on selection"></label><label>Reorder Quantity (suggested)<input data-reorder readonly value="Calculated on selection"></label>'+
    '<label class="proc-line-notes">Line notes<input name="notes"></label></div>';
   node.querySelector('[name=medicineId]').value=line.medicine_id||line.medicineId||'';
   const search=node.querySelector('[data-medicine-search]');search.addEventListener('input',()=>{const q=search.value.trim().toLowerCase();[...node.querySelector('[name=medicineId]').options].forEach((o,i)=>{if(i)o.hidden=!o.textContent.toLowerCase().includes(q)});});
   node.querySelector('[name=preferredSupplierId]').value=line.preferred_supplier_id||line.preferredSupplierId||'';
   node.querySelector('[name=requestedQuantity]').value=line.requested_quantity||line.requestedQuantity||'';
   node.querySelector('[name=demandAdjustment]').value=line.demand_adjustment||line.demandAdjustment||0;
   node.querySelector('[name=expectedDemand]').value=line.expected_demand||line.expectedDemand||'';
   node.querySelector('[name=notes]').value=line.notes||'';
   node.querySelector('[data-remove-line]').onclick=()=>{if(rows.children.length>1)node.remove();else toast('A requisition needs at least one medicine line',true)};
   node.querySelector('[name=medicineId]').onchange=async e=>{
    if(!e.target.value){node.querySelectorAll('[data-stock],[data-minimum],[data-system-demand],[data-reorder]').forEach(x=>x.value='Select medicine');return;}
    try{const q=await req('/requisitions/estimate/'+e.target.value);node.querySelector('[data-stock]').value=q.availableStock;node.querySelector('[data-minimum]').value=q.minimumStock;node.querySelector('[data-system-demand]').value=q.netSales;node.querySelector('[data-reorder]').value=q.suggestedReorderQuantity;}
    catch(err){node.querySelectorAll('[data-stock],[data-minimum],[data-system-demand],[data-reorder]').forEach(x=>x.value='Unable to calculate');toast(err.message,true)}
   };
   rows.appendChild(node);if(node.querySelector('[name=medicineId]').value)node.querySelector('[name=medicineId]').dispatchEvent(new Event('change'));
  };
  f.querySelector('#addReqLine').onclick=()=>addLine();(existing?.lines?.length?existing.lines:[{}]).forEach(addLine);
  f.onsubmit=async e=>{
   e.preventDefault();const normalized=[...rows.children].map(n=>({medicineId:n.querySelector('[name=medicineId]').value,preferredSupplierId:n.querySelector('[name=preferredSupplierId]').value||null,requestedQuantity:n.querySelector('[name=requestedQuantity]').value,demandAdjustment:n.querySelector('[name=demandAdjustment]').value,expectedDemand:n.querySelector('[name=expectedDemand]').value||null,notes:n.querySelector('[name=notes]').value}));
   if(normalized.some(l=>!l.medicineId||!l.requestedQuantity)){toast('Select a medicine and requested quantity for every line',true);return;}
   const payload={requiredByDate:f.elements.requiredByDate.value,notes:f.elements.notes.value,lines:normalized};
   if(editing)await req('/requisitions/'+editing,{method:'PUT',body:JSON.stringify(payload)});else await req('/requisitions',{method:'POST',body:JSON.stringify(payload)});
   load();toast(editing?'Requisition updated':'Requisition saved');load();
  };
 
}catch(e){root.innerHTML='<div class="proc-error" role="alert">Unable to open this procurement form: '+esc(e.message)+'</div>';toast(e.message,true)}}
async function reasonEntry(title,label,path,method){return new Promise(resolve=>{const f=form(title,input(label,'reason','text',true),'Confirm');let done=false;const finish=v=>{if(done)return;done=true;resolve(v)};f.onsubmit=async e=>{e.preventDefault();const reason=String(new FormData(f).get('reason')||'').trim();if(!reason){toast('A reason is required',true);return}try{await req(path,{method,body:JSON.stringify({reason,decision:title.startsWith('Reject')?'REJECT':'RETURN'})});finish(reason);toast('Action recorded');load()}catch(err){toast(err.message,true)}}})}
async function act(button){const id=button.dataset.id,kind=button.dataset.procAction;try{
 if(kind==='requisition-history'){const [detail,events]=await Promise.all([req('/requisitions/'+id),req('/requisitions/'+id+'/history')]);const modal=root;const lastDecision=[...events].reverse().find(v=>['APPROVED','REJECTED','RETURNED'].includes(v.action));const stamp=v=>v?esc(new Date(v).toLocaleString()):'—';modal.innerHTML=`<section class="proc-workspace proc-req-tracking"><header><h2>Requisition Approval & Tracking · ${esc(detail.requisition_number||'')}</h2><button type="button" class="proc-close" id="procHistoryClose" aria-label="Close">×</button></header><div class="proc-tracking-content"><section class="proc-tracking-summary"><h3>Approval and tracking details</h3><div class="proc-tracking-grid"><label>Approval Status<strong>${esc(detail.status||'—')}</strong></label><label>Approver<strong>${esc(detail.approved_by_name||detail.approved_by||'—')}</strong></label><label>Approval / Rejection / Return Decision<strong>${esc(lastDecision?.action||detail.decision||'Pending')}</strong></label><label>Decision Reason<strong>${esc(detail.decision_reason||lastDecision?.reason||'—')}</strong></label><label>Submission Timestamp<strong>${stamp(detail.requested_at||detail.submitted_at||detail.submission_timestamp)}</strong></label><label>Approval Timestamp<strong>${stamp(detail.approved_at||detail.approval_timestamp)}</strong></label><label>Revision Number<strong>${esc(detail.revision_number??1)}</strong></label><label>Created Timestamp<strong>${stamp(detail.created_at)}</strong></label><label>Updated Timestamp<strong>${stamp(detail.updated_at)}</strong></label></div></section><section class="proc-tracking-history"><h3>Complete requisition history</h3>${table(['Date & Time','Action','Actor','Reason'],events.map(v=>`<tr><td>${stamp(v.created_at)}</td><td>${esc(v.action)}</td><td>${esc(v.actor_name||v.actor_id||'—')}</td><td>${esc(v.reason||'—')}</td></tr>`).join(''))}</section></div><footer><button type="button" class="btn secondary" id="procHistoryDone">Close</button></footer></section>`;modal.querySelectorAll('#procHistoryClose,#procHistoryDone').forEach(b=>b.onclick=load);return;}
 if(kind==='edit-requisition'){editingRecord=id;await create();return;}
 if(kind==='submit-requisition')await req('/requisitions/'+id+'/submit',{method:'POST',body:'{}'});
 if(kind==='approve-requisition')await req('/requisitions/'+id+'/approve',{method:'POST',body:JSON.stringify({decision:'APPROVE'})});
 if(kind==='reject-requisition'){await reasonEntry('Reject Requisition','Enter rejection reason','/requisitions/'+id+'/approve','POST');return;}
 if(kind==='return-requisition'){await reasonEntry('Return Requisition for Correction','Enter correction reason','/requisitions/'+id+'/approve','POST');return;}
 toast('Approval recorded');load()}catch(e){toast(e.message,true)}}
/* The Procurement tab bar opens this page in an empty container. */
async function open(container,keep=false){root=container;root.classList.add(ROOT);if(!keep)Object.assign(view,{page:0,sort:'',dir:'asc',filters:{},hidden:{}});root.onclick=e=>{const b=e.target.closest('[data-proc-action]');if(b)act(b)};await load()}
window.DLMProcurementRequisitions={open};
})();
