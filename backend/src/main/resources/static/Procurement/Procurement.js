(()=>{'use strict';
const API='/api/v1/pharmacy/procurement',app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=(m,e=false)=>window.toast?.(m,e);
async function req(path,options={}){const r=await fetch(API+path,{credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})},...options});const t=await r.text();let d;try{d=t?JSON.parse(t):{}}catch{d={message:t}}if(!r.ok)throw Error(d.detail||d.message||d.title||'Request failed');return d}
async function uploadAttachment(file,kind){const data=new FormData();data.append('file',file);data.append('kind',kind);const token=decodeURIComponent((document.cookie.split('; ').find(x=>x.startsWith('XSRF-TOKEN='))||'').split('=').slice(1).join('='));const r=await fetch(API+'/attachments',{method:'POST',credentials:'same-origin',headers:token?{'X-XSRF-TOKEN':token}:{},body:data});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.detail||d.message||'Attachment upload failed');return d.attachmentId}
async function master(path){const r=await fetch('/api/v1/pharmacy/'+path,{credentials:'same-origin'});if(!r.ok)throw Error('Unable to load '+path);return r.json()}
let active='requisitions',cache={};
function shell(){return `<section class="dlm-procurement"><header class="proc-head"><div><h1>Procurement Lifecycle</h1></div><button class="btn secondary" id="procRefresh">Refresh</button></header><nav class="proc-tabs" aria-label="Procurement modules">${[['requisitions','Requisitions'],['orders','Purchase Orders'],['grns','Goods Receipt'],['schemes','Schemes'],['payments','Supplier Payments']].map(([k,v])=>`<button data-proc-tab="${k}" class="${active===k?'active':''}">${v}</button>`).join('')}</nav><div id="procContent" class="proc-content"><p>Loading…</p></div></section>`}
function table(headers,rows){return `<div class="proc-table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="proc-empty">No records yet</td></tr>`}</tbody></table></div>`}
function action(label,id,kind){return `<button class="btn secondary proc-action" data-proc-action="${kind}" data-id="${id}">${label}</button>`}
async function load(){const host=document.getElementById('procContent');if(!host)return;try{
 if(active==='requisitions'){cache.requisitions=await req('/requisitions');host.innerHTML=`<div class="proc-toolbar"><h2>Purchase Requisitions</h2><button class="btn" id="procCreate">New Requisition</button></div>`+table(['Number','Status','Requested By','Request Date','Required By','Approver','Decision / Reason','Approved At','Revision','Justification',''],cache.requisitions.map(x=>`<tr><td>${esc(x.requisition_number)}</td><td><span class="proc-status">${esc(x.status)}</span></td><td>${esc(x.requested_by_name||x.requested_by||'—')}</td><td>${esc(x.created_at||x.requested_at||'—')}</td><td>${esc(x.required_by_date||'—')}</td><td>${esc(x.approved_by_name||x.approved_by||'—')}</td><td>${esc(x.decision_reason||'—')}</td><td>${esc(x.approved_at||'—')}</td><td>${esc(x.revision_number||1)}</td><td>${esc(x.notes||'—')}</td><td>${x.status==='DRAFT'||x.status==='RETURNED'?action('Edit',x.id,'edit-requisition'):''} ${x.status==='DRAFT'||x.status==='RETURNED'?action('Submit',x.id,'submit-requisition'):''} ${x.status==='SUBMITTED'?action('Approve',x.id,'approve-requisition')+' '+action('Reject',x.id,'reject-requisition')+' '+action('Return',x.id,'return-requisition'):''} ${action('History',x.id,'requisition-history')}</td></tr>`).join(''));}
 if(active==='orders'){cache.orders=await req('/orders');host.innerHTML=`<div class="proc-toolbar"><h2>Purchase Orders</h2><button class="btn" id="procCreate">New Purchase Order</button></div>`+table(['Order No.','Supplier','Order Date','Expected Delivery','Status','Expected Total',''],cache.orders.map(x=>`<tr><td>${esc(x.order_number)}</td><td>${esc(x.supplier_name)}</td><td>${esc(x.order_date)}</td><td>${esc(x.expected_delivery_date||'—')}</td><td><span class="proc-status">${esc(x.status)}</span></td><td>₹${esc(x.expected_total)}</td><td>${x.status==='PENDING_APPROVAL'?action('Approve',x.id,'approve-order')+' '+action('Reject',x.id,'reject-order'):''} ${x.status==='DRAFT'?action('Edit',x.id,'amend-order')+' '+action('Submit',x.id,'submit-order'):''} ${['DRAFT','PENDING_APPROVAL','APPROVED'].includes(x.status)?action('Cancel',x.id,'cancel-order'):''}</td></tr>`).join(''));}
 if(active==='grns'){cache.grns=await req('/grns');cache.orders=await req('/orders');host.innerHTML=`<div class="proc-toolbar"><h2>Goods Receipt Notes</h2><button class="btn" id="procCreate">Receive Purchase Order</button></div>`+table(['GRN Number','Purchase Order','Supplier','Status','Received Date'],cache.grns.map(g=>`<tr><td>${esc(g.grn_number)}</td><td>${esc(g.order_number||'Direct receipt')}</td><td>${esc(g.supplier_name||'—')}</td><td><span class="proc-status">${esc(g.status)}</span></td><td>${esc(g.received_at||g.created_at||'—')}</td></tr>`).join(''));}if(active==='schemes'){cache.schemes=await req('/schemes');host.innerHTML=`<div class="proc-toolbar"><h2>Bulk Purchase & Schemes</h2><button class="btn" id="procCreate">Add Scheme</button></div>`+table(['Scheme','Code','Type','Supplier','Buy Qty','Free Qty','Discount','Validity','Source'],cache.schemes.map(x=>`<tr><td>${esc(x.scheme_name)}</td><td>${esc(x.scheme_code)}</td><td>${esc(x.scheme_type)}</td><td>${esc(x.supplier_id)}</td><td>${esc(x.buy_quantity)}</td><td>${esc(x.free_quantity)}</td><td>${esc(x.discount_value)}</td><td>${esc(x.valid_from)} – ${esc(x.valid_to||'—')}</td><td>${esc(x.promotion_source)}</td></tr>`).join(''));}
 if(active==='payments'){const [suppliers,payments]=await Promise.all([master('supplier-master/suppliers'),req('/payments')]);cache.suppliers=suppliers;host.innerHTML=`<div class="proc-toolbar"><h2>Supplier Payments</h2><button class="btn" id="procCreate">Create Payment Voucher</button></div><p class="proc-hint">Payments remain pending until approved. Unallocated amounts are retained as supplier advances. Posted vouchers can be reversed with a recorded reason.</p>`+table(['Supplier','Voucher','Date','Mode','Amount','Status','Actions'],payments.map(x=>`<tr><td>${esc(x.supplier_name)}</td><td>${esc(x.voucher_number)}</td><td>${esc(x.payment_date)}</td><td>${esc(x.payment_mode)}</td><td>₹${esc(x.amount)}</td><td><span class="proc-status">${esc(x.status)}</span></td><td>${x.status==='PENDING_APPROVAL'?action('Approve & Post',x.id,'approve-payment'):x.status==='POSTED'?action('Reverse',x.id,'reverse-payment'):''}</td></tr>`).join(''));}
 }catch(e){host.innerHTML=`<p class="proc-error">${esc(e.message)}</p>`;}}
function form(title,fields,submitText){const host=document.getElementById('procContent');host.innerHTML=`<section class="proc-workspace"><header><h2>${esc(title)}</h2><button type="button" class="btn secondary" id="procClose">Back</button></header><form id="procForm"><div class="proc-form-grid">${fields}</div><footer><button type="button" class="btn secondary" id="procCancel">Cancel</button><button class="btn" type="submit">${submitText}</button></footer></form></section>`;host.querySelectorAll('#procClose,#procCancel').forEach(b=>b.onclick=load);return host.querySelector('form')}
const input=(label,name,type='text',required=true)=>`<label>${label}<input name="${name}" type="${type}" ${required?'required':''}></label>`;
const select=(label,name,options)=>`<label>${label}<select name="${name}" required><option value="">Select</option>${options.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></label>`;
async function create(){
 try{
 if(active==='requisitions'){
  const [meds,suppliers,context,identity]=await Promise.all([master('medicines'),master('supplier-master/suppliers'),fetch('/api/v1/context/snapshot',{credentials:'same-origin'}).then(async r=>{if(!r.ok)throw Error('Unable to load authenticated operating context');return r.json()}),fetch('/api/v1/auth/me',{credentials:'same-origin'}).then(async r=>{if(!r.ok)throw Error('Unable to load authenticated user');return r.json()})]);
  const editing=window.__dlmEditingRequisition||null;window.__dlmEditingRequisition=null;
  const existing=editing?await req('/requisitions/'+editing):null;
  const f=form(editing?'Edit Purchase Requisition':'New Purchase Requisition',
   '<section class="proc-req-header"><div class="proc-req-header-grid">'+
    '<label>Requisition Number<input name="requisitionNumber" value="Generated automatically on save" readonly aria-readonly="true"></label>'+
    '<label>Business<input name="businessDisplay" readonly aria-readonly="true"></label>'+
    '<label>Branch<input name="branchDisplay" readonly aria-readonly="true"></label>'+
    '<label>Requested By<input name="requestedByDisplay" readonly aria-readonly="true"></label>'+
    '<label>Request Date<input name="requestDateDisplay" readonly aria-readonly="true"></label>'+
    '<label>Required By Date<input name="requiredByDate" type="date" required></label>'+
    '<label>Justification / Notes<input name="notes" maxlength="1000" placeholder="Reason for this requisition"></label>'+
   '</div></section>'+
   '<section class="proc-req-lines"><div class="proc-grn-lines-head"><h3>Medicine requirements</h3><button type="button" class="btn secondary" id="addReqLine">Add medicine</button></div><div class="proc-req-rows" id="reqLines"></div></section>',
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
 }
 if(active==='orders'){
  const [suppliers,meds,requisitions,orders]=await Promise.all([master('supplier-master/suppliers'),master('medicines'),req('/requisitions'),req('/orders')]);cache.orders=orders;
  const approved=requisitions.filter(r=>r.status==='APPROVED');
  const options=approved.map(r=>({value:r.id,label:r.requisition_number+' · '+(r.branch_name||'Active branch')}));
  const f=form('New Purchase Order',select('Approved Requisition','requisitionId',options)+
   '<label>Business<input name="businessDisplay" readonly></label><label>Branch<input name="branchDisplay" readonly></label>'+
   select('Supplier','supplierId',suppliers.map(v=>({value:v.id,label:v.supplier_name})))+
   input('Expected Delivery','expectedDeliveryDate','date')+
   '<section class="proc-req-lines"><div class="proc-grn-lines-head"><h3>Medicine lines</h3><span class="proc-hint">Choose quantities up to the remaining approved requisition quantity.</span></div><div id="poLines"></div></section>'+
   input('Terms & Conditions','termsConditions','text',false),'Save Draft');
  const access=window.EFFECTIVE_ACCESS||{};f.elements.businessDisplay.value=access.businessName||access.business?.name||'Current business';f.elements.branchDisplay.value=access.activeBranchName||access.activeBranch?.name||access.branchName||'Current branch';
  const rows=f.querySelector('#poLines');let requisition=null;
  const medicineById=new Map(meds.map(m=>[String(m.id),m]));
  const addLine=(line,remaining)=>{const node=document.createElement('section');node.className='proc-req-line';node.dataset.medicineId=line.medicine_id;
   const med=medicineById.get(String(line.medicine_id));node.innerHTML='<div class="proc-req-line-grid"><label>Medicine<input readonly value="'+esc(med?med.medicine_name+' · '+med.sku:'Medicine '+line.medicine_id)+'"></label><label>Approved Qty<input readonly value="'+esc(line.requested_quantity)+'"></label><label>Remaining Qty<input data-remaining readonly value="'+esc(remaining)+'"></label><label>Order Qty<input name="quantity" type="number" min="0.001" max="'+esc(remaining)+'" step="0.001" value="'+esc(remaining)+'" required></label><label>PTR<input name="ptr" type="number" min="0.0001" step="0.0001" required></label><label>Free Qty<input name="freeQuantity" type="number" min="0" step="0.001" value="0"></label><label>Discount %<input name="discountPct" type="number" min="0" max="100" step="0.01" value="0"></label><label>Scheme Amount<input name="schemeAmount" type="number" min="0" step="0.01" value="0"></label><label>GST %<input name="gstRate" type="number" min="0" max="100" step="0.01" value="0"></label></div>';
   rows.appendChild(node);
  };
  const loadRequisition=async()=>{rows.replaceChildren();const id=f.elements.requisitionId.value;if(!id){requisition=null;return;}
   requisition=await req('/requisitions/'+id);f.elements.branchDisplay.value=requisition.branch_name||f.elements.branchDisplay.value;
   const prior=orders.filter(o=>String(o.requisition_id)===String(id)&&o.status!=='CANCELLED');
   const details=await Promise.all(prior.map(o=>req('/orders/'+o.id)));
   const used=new Map();details.forEach(o=>(o.lines||[]).forEach(l=>used.set(String(l.medicine_id),(used.get(String(l.medicine_id))||0)+Number(l.ordered_quantity||0))));
   const available=(requisition.lines||[]).map(l=>({line:l,remaining:Math.max(0,Number(l.requested_quantity)-Number(used.get(String(l.medicine_id))||0))})).filter(x=>x.remaining>0);
   if(!available.length){rows.innerHTML='<p class="proc-hint">No outstanding requisition quantities remain for this requisition.</p>';return;}
   const preferred=[...new Set(available.map(x=>x.line.preferred_supplier_id).filter(Boolean).map(String))];if(preferred.length===1&&suppliers.some(v=>String(v.id)===preferred[0]))f.elements.supplierId.value=preferred[0];
   available.forEach(x=>addLine(x.line,x.remaining));
  };
  f.elements.requisitionId.addEventListener('change',()=>loadRequisition().catch(e=>toast(e.message,true)));
  f.onsubmit=async e=>{e.preventDefault();if(!requisition){toast('Select an approved requisition',true);return;}const lines=[...rows.children].map(n=>({medicineId:n.dataset.medicineId,quantity:n.querySelector('[name=quantity]').value,ptr:n.querySelector('[name=ptr]').value,freeQuantity:n.querySelector('[name=freeQuantity]').value,discountPct:n.querySelector('[name=discountPct]').value,schemeAmount:n.querySelector('[name=schemeAmount]').value,gstRate:n.querySelector('[name=gstRate]').value}));if(!lines.length||lines.some(l=>!l.quantity||!l.ptr)){toast('Enter quantity and PTR for at least one medicine',true);return;}
   const now=new Date(),orderNumber='PO-'+now.getFullYear()+String(now.getMonth()+1).padStart(2,'0')+String(now.getDate()).padStart(2,'0')+'-'+now.getTime();
   await req('/orders',{method:'POST',body:JSON.stringify({orderNumber,requisitionId:requisition.id,supplierId:f.elements.supplierId.value,expectedDeliveryDate:f.elements.expectedDeliveryDate.value||null,termsConditions:f.elements.termsConditions.value,lines})});toast('Purchase order saved as Draft');load();
  };
 }
 if(active==='grns'){
  const [suppliers,meds]=await Promise.all([master('supplier-master/suppliers'),master('medicines')]);
  const orders=(cache.orders||[]).filter(o=>['APPROVED','PARTIALLY_RECEIVED'].includes(o.status));
  const medOptions=meds.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.medicine_name+' · '+m.sku)+'</option>').join('');
  const f=form('Receive Purchase Order',
   select('Receipt Source','receiptSource',[{value:'ORDER',label:'Against Purchase Order'},{value:'DIRECT',label:'Direct Supplier Receipt'}])+
   select('Supplier','supplierId',suppliers.map(s=>({value:s.id,label:s.supplier_name})))+
   select('Approved Order','orderId',orders.map(o=>({value:o.id,label:o.order_number+' · '+o.supplier_name})))+
   '<section class="proc-req-lines"><div class="proc-grn-lines-head"><h3>Medicine lines</h3><button type="button" class="btn secondary" id="addGrnLine">Add another medicine</button></div><div id="grnLines"></div></section>'+
   select('Cold-chain Status','coldChainStatus',['NOT_APPLICABLE','MAINTAINED','BREACHED','PENDING_VERIFICATION'].map(x=>({value:x,label:x.replaceAll('_',' ')})))+
   input('Supplier Document Name','supplierDocumentName','text',false)+
   '<label>Supplier Document (PDF/JPG/PNG)<input name="supplierDocumentFile" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"></label>'+
   input('Receipt / Inspection Notes','inspectionNotes','text',false),'Save for Inspection');
  const host=f.querySelector('#grnLines');
  const addLine=()=>{
   const row=document.createElement('section');row.className='proc-req-line proc-grn-line';
   row.innerHTML='<div class="proc-grn-lines-head"><h4>Medicine line '+(host.children.length+1)+'</h4><button type="button" class="btn secondary" data-remove-grn-line>Remove</button></div>'+
    '<label>Order Line<select name="orderLineId"><option value="">Select order line</option></select></label>'+
    '<label>Medicine<select name="medicineId"><option value="">Select medicine</option>'+medOptions+'</select></label>'+
    '<label>Purchase Rate<input name="purchaseRate" type="number" min="0.0001" step="0.0001"></label>'+
    '<label>Received Quantity<input name="receivedQuantity" type="number" min="0.001" step="0.001" required></label>'+
    '<label>Barcode<input name="barcode"></label><label>Batch Number<input name="batchNumber" required></label>'+
    '<label>Manufacturing Date<input name="manufacturingDate" type="date"></label>'+
    '<label>Expiry Date<input name="expiryDate" type="date" required></label>'+
    '<label>MRP<input name="mrp" type="number" min="0.01" step="0.01" required></label>'+
    '<label>Rejected Quantity<input name="rejectedQuantity" type="number" min="0" step="0.001" value="0"></label>'+
    '<label>Damaged Quantity<input name="damagedQuantity" type="number" min="0" step="0.001" value="0"></label>'+
    '<label>Accepted Quantity<input name="acceptedQuantity" type="number" step="0.001" value="0" readonly aria-readonly="true"></label>'+
    '<label>Short Quantity<input name="shortQuantity" type="number" min="0" step="0.001" value="0"></label>'+
    '<label>Excess Quantity<input name="excessQuantity" type="number" min="0" step="0.001" value="0"></label>'+
    '<label>Wrong Medicine<select name="wrongMedicine"><option value="false">No</option><option value="true">Yes</option></select></label>'+
    '<label>Free Quantity<input name="freeQuantity" type="number" min="0" step="0.001" value="0"></label>'+
    '<label>Inspection Notes<input name="inspectionNotes"></label>';
   const updateAccepted=()=>{
    const received=Number(row.querySelector('[name=receivedQuantity]').value)||0;
    const rejected=Number(row.querySelector('[name=rejectedQuantity]').value)||0;
    const damaged=Number(row.querySelector('[name=damagedQuantity]').value)||0;
    row.querySelector('[name=acceptedQuantity]').value=Math.max(0,received-rejected-damaged).toFixed(3);
   };
   row.querySelectorAll('[name=receivedQuantity],[name=rejectedQuantity],[name=damagedQuantity]').forEach(el=>el.addEventListener('input',updateAccepted));
   updateAccepted();
   row.querySelector('[data-remove-grn-line]').onclick=()=>{if(host.children.length>1)row.remove();else toast('A GRN must contain at least one medicine line',true);};
   host.appendChild(row);
  };
  const sync=()=>{
   const direct=f.elements.receiptSource.value==='DIRECT';
   f.elements.orderId.disabled=direct;f.elements.orderId.required=!direct;
   host.querySelectorAll('.proc-grn-line').forEach(row=>{
    row.querySelector('[name=orderLineId]').disabled=direct;
    row.querySelector('[name=orderLineId]').required=!direct;
    row.querySelector('[name=medicineId]').disabled=!direct;
    row.querySelector('[name=medicineId]').required=direct;
    row.querySelector('[name=purchaseRate]').disabled=!direct;
    row.querySelector('[name=purchaseRate]').required=direct;
   });
  };
  f.elements.receiptSource.addEventListener('change',sync);
  f.elements.orderId.addEventListener('change',async()=>{
   try{const o=await req('/orders/'+f.elements.orderId.value);f.elements.supplierId.value=o.supplier_id;
    host.querySelectorAll('[name=orderLineId]').forEach(sel=>{sel.innerHTML='<option value="">Select order line</option>'+o.lines.map(l=>'<option value="'+l.id+'">Medicine '+l.medicine_id+' · Outstanding '+l.outstanding_quantity+'</option>').join('');});
   }catch(err){toast(err.message,true);}
  });
  f.querySelector('#addGrnLine').onclick=()=>{addLine();sync();};
  addLine();sync();
  f.onsubmit=async e=>{
   e.preventDefault();
   const direct=f.elements.receiptSource.value==='DIRECT';
   const file=f.elements.supplierDocumentFile.files[0];
   const supplierDocumentAttachmentId=file?await uploadAttachment(file,'SUPPLIER_DOCUMENT'):null;
   const lines=[...host.querySelectorAll('.proc-grn-line')].map(row=>({
    orderLineId:direct?null:row.querySelector('[name=orderLineId]').value,
    medicineId:direct?row.querySelector('[name=medicineId]').value:null,
    purchaseRate:direct?row.querySelector('[name=purchaseRate]').value:null,
    receivedQuantity:row.querySelector('[name=receivedQuantity]').value,
    barcode:row.querySelector('[name=barcode]').value,batchNumber:row.querySelector('[name=batchNumber]').value,
    manufacturingDate:row.querySelector('[name=manufacturingDate]').value,expiryDate:row.querySelector('[name=expiryDate]').value,
    mrp:row.querySelector('[name=mrp]').value,rejectedQuantity:row.querySelector('[name=rejectedQuantity]').value,
    damagedQuantity:row.querySelector('[name=damagedQuantity]').value,shortQuantity:row.querySelector('[name=shortQuantity]').value,
    excessQuantity:row.querySelector('[name=excessQuantity]').value,wrongMedicine:row.querySelector('[name=wrongMedicine]').value==='true',
    freeQuantity:row.querySelector('[name=freeQuantity]').value,inspectionNotes:row.querySelector('[name=inspectionNotes]').value
   }));
   if(!lines.length||lines.some(l=>!l.receivedQuantity||!l.batchNumber||!l.expiryDate||!l.mrp||(direct&&(!l.medicineId||!l.purchaseRate))||(!direct&&!l.orderLineId))){toast('Complete the required fields for every medicine line',true);return;}
   await req('/grns',{method:'POST',body:JSON.stringify({receiptSource:direct?'DIRECT':'ORDER',supplierId:f.elements.supplierId.value,orderId:direct?null:f.elements.orderId.value,coldChainStatus:f.elements.coldChainStatus.value,supplierDocumentName:f.elements.supplierDocumentName.value,supplierDocumentAttachmentId,inspectionNotes:f.elements.inspectionNotes.value,lines})});
   toast('GRN saved for inspection');load();
  };
 }
 if(active==='schemes'){const suppliers=await master('supplier-master/suppliers');const f=form('Add Supplier Scheme',input('Scheme Code','schemeCode')+input('Scheme Name','schemeName')+select('Supplier','supplierId',suppliers.map(s=>({value:s.id,label:s.supplier_name})))+select('Scheme Type','schemeType',['BUY_X_GET_Y','PERCENT_DISCOUNT','FIXED_DISCOUNT','FREE_QUANTITY','BONUS_STOCK'].map(x=>({value:x,label:x.replaceAll('_',' ')})))+input('Buy Quantity','buyQuantity','number',false)+input('Free Quantity','freeQuantity','number',false)+input('Discount Value','discountValue','number',false)+input('Valid From','validFrom','date')+input('Valid To','validTo','date',false)+select('Promotion Source','promotionSource',['MANUFACTURER','DISTRIBUTOR'].map(x=>({value:x,label:x}))), 'Save Scheme');f.onsubmit=async e=>{e.preventDefault();await req('/schemes',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))});load();toast('Scheme saved');load()};}
 if(active==='payments'){const suppliers=cache.suppliers||[];const f=form('Create Supplier Payment Voucher',input('Voucher Number','voucherNumber')+select('Supplier','supplierId',suppliers.map(s=>({value:s.id,label:s.supplier_name})))+input('Payment Date','paymentDate','date')+select('Payment Mode','paymentMode',['CASH','BANK','UPI','NEFT','RTGS','IMPS','CHEQUE'].map(x=>({value:x,label:x})))+input('Amount','amount','number')+input('Reference / UTR / Cheque No.','referenceNumber','text',false)+input('Notes','notes','text',false)+'<div class="proc-allocation"><h3>Allocate to posted invoices</h3><p class="proc-hint" id="allocationHint">Select a supplier to load outstanding invoices.</p><div id="allocationRows"></div></div>','Submit for Approval');const supplier=f.elements.supplierId,rows=f.querySelector('#allocationRows'),hint=f.querySelector('#allocationHint');supplier.addEventListener('change',async()=>{rows.replaceChildren();if(!supplier.value){hint.textContent='Select a supplier to load outstanding invoices.';return;}try{const data=await req('/suppliers/'+supplier.value+'/outstanding');hint.textContent='Supplier ledger balance: ₹'+Number(data.ledgerBalance||0).toFixed(2);rows.innerHTML=(data.invoices||[]).filter(i=>Number(i.outstanding)>0).map(i=>'<label class="proc-allocation-row"><span><strong>'+esc(i.supplier_invoice_number||('Invoice '+i.id))+'</strong><small>Invoice date: '+esc(i.invoice_date)+' · Outstanding: ₹'+Number(i.outstanding).toFixed(2)+'</small></span><input type="number" min="0" max="'+Number(i.outstanding)+'" step="0.01" data-invoice-id="'+i.id+'" data-outstanding="'+i.outstanding+'" placeholder="Allocate amount"></label>').join('')||'<p class="proc-hint">No posted invoices have an outstanding balance.</p>';}catch(err){hint.textContent=err.message;}});f.onsubmit=async e=>{e.preventDefault();const x=Object.fromEntries(new FormData(f));const allocations=[...rows.querySelectorAll('[data-invoice-id]')].filter(el=>Number(el.value)>0).map(el=>({invoiceId:Number(el.dataset.invoiceId),amount:Number(el.value)}));const allocated=allocations.reduce((n,a)=>n+a.amount,0);if(allocated>Number(x.amount)){toast('Allocated amount cannot exceed payment amount',true);return;}if(allocations.some(a=>a.amount>Number(rows.querySelector('[data-invoice-id="'+a.invoiceId+'"]').dataset.outstanding))){toast('Allocation cannot exceed invoice outstanding balance',true);return;}await req('/payments',{method:'POST',body:JSON.stringify({...x,allocations})});load();toast('Payment voucher submitted for approval');load()};}
 }catch(e){toast(e.message,true)}
}
async function reasonEntry(title,label,path,method){return new Promise(resolve=>{const f=form(title,input(label,'reason','text',true),'Confirm');let done=false;const finish=v=>{if(done)return;done=true;resolve(v)};f.onsubmit=async e=>{e.preventDefault();const reason=String(new FormData(f).get('reason')||'').trim();if(!reason){toast('A reason is required',true);return}try{await req(path,{method,body:JSON.stringify({reason,decision:title.startsWith('Reject')?'REJECT':'RETURN'})});finish(reason);toast('Action recorded');load()}catch(err){toast(err.message,true)}}})}
async function act(button){const id=button.dataset.id,kind=button.dataset.procAction;try{if(kind==='requisition-history'){const [detail,events]=await Promise.all([req('/requisitions/'+id),req('/requisitions/'+id+'/history')]);const modal=document.getElementById('procContent');const lastDecision=[...events].reverse().find(v=>['APPROVED','REJECTED','RETURNED'].includes(v.action));const stamp=v=>v?esc(new Date(v).toLocaleString()):'—';modal.innerHTML=`<section class="proc-workspace proc-req-tracking"><header><h2>Requisition Approval & Tracking · ${esc(detail.requisition_number||'')}</h2><button type="button" class="proc-close" id="procHistoryClose" aria-label="Close">×</button></header><div class="proc-tracking-content"><section class="proc-tracking-summary"><h3>Approval and tracking details</h3><div class="proc-tracking-grid"><label>Approval Status<strong>${esc(detail.status||'—')}</strong></label><label>Approver<strong>${esc(detail.approved_by_name||detail.approved_by||'—')}</strong></label><label>Approval / Rejection / Return Decision<strong>${esc(lastDecision?.action||detail.decision||'Pending')}</strong></label><label>Decision Reason<strong>${esc(detail.decision_reason||lastDecision?.reason||'—')}</strong></label><label>Submission Timestamp<strong>${stamp(detail.requested_at||detail.submitted_at||detail.submission_timestamp)}</strong></label><label>Approval Timestamp<strong>${stamp(detail.approved_at||detail.approval_timestamp)}</strong></label><label>Revision Number<strong>${esc(detail.revision_number??1)}</strong></label><label>Created Timestamp<strong>${stamp(detail.created_at)}</strong></label><label>Updated Timestamp<strong>${stamp(detail.updated_at)}</strong></label></div></section><section class="proc-tracking-history"><h3>Complete requisition history</h3>${table(['Date & Time','Action','Actor','Reason'],events.map(v=>`<tr><td>${stamp(v.created_at)}</td><td>${esc(v.action)}</td><td>${esc(v.actor_name||v.actor_id||'—')}</td><td>${esc(v.reason||'—')}</td></tr>`).join(''))}</section></div><footer><button type="button" class="btn secondary" id="procHistoryDone">Close</button></footer></section>`;modal.querySelectorAll('#procHistoryClose,#procHistoryDone').forEach(b=>b.onclick=load);return;}if(kind==='edit-requisition'){window.__dlmEditingRequisition=id;await create();return;}if(kind==='submit-requisition')await req('/requisitions/'+id+'/submit',{method:'POST',body:'{}'});if(kind==='approve-requisition')await req('/requisitions/'+id+'/approve',{method:'POST',body:JSON.stringify({decision:'APPROVE'})});if(kind==='reject-requisition'){await reasonEntry('Reject Requisition','Enter rejection reason','/requisitions/'+id+'/approve','POST');return;}if(kind==='return-requisition'){await reasonEntry('Return Requisition for Correction','Enter correction reason','/requisitions/'+id+'/approve','POST');return;}if(kind==='submit-order')await req('/orders/'+id+'/submit',{method:'POST',body:'{}'});if(kind==='approve-order')await req('/orders/'+id+'/approve',{method:'POST',body:JSON.stringify({approve:true})});if(kind==='reject-order'){await reasonEntry('Reject Purchase Order','Enter rejection reason','/orders/'+id+'/approve','POST');return;}if(kind==='amend-order'){const order=await req('/orders/'+id),meds=await master('medicines');const f=form('Edit Draft Purchase Order · '+esc(order.order_number),input('Expected Delivery','expectedDeliveryDate','date',false)+input('Terms','termsConditions','text',false)+'<div id="editPoLines"></div>'+input('Reason','reason','text',true),'Save Changes');f.elements.expectedDeliveryDate.value=order.expected_delivery_date||'';f.elements.termsConditions.value=order.terms_conditions||'';const host=f.querySelector('#editPoLines');(order.lines||[]).forEach(line=>{const n=document.createElement('section');n.className='proc-req-line';n.dataset.medicineId=line.medicine_id;n.innerHTML='<div class="proc-req-line-grid"><label>Medicine<input readonly value="'+esc((meds.find(m=>String(m.id)===String(line.medicine_id))||{}).medicine_name||('Medicine '+line.medicine_id))+'"></label><label>Quantity<input name="quantity" type="number" min="0.001" step="0.001" value="'+esc(line.ordered_quantity)+'" required></label><label>PTR<input name="ptr" type="number" min="0.0001" step="0.0001" value="'+esc(line.ptr)+'" required></label><label>Free Quantity<input name="freeQuantity" type="number" min="0" step="0.001" value="'+esc(line.free_quantity||0)+'"></label><label>Discount %<input name="discountPct" type="number" min="0" max="100" step="0.01" value="'+esc(line.discount_pct||0)+'"></label><label>Scheme Amount<input name="schemeAmount" type="number" min="0" step="0.01" value="'+esc(line.scheme_amount||0)+'"></label><label>GST %<input name="gstRate" type="number" min="0" max="100" step="0.01" value="'+esc(line.gst_rate||0)+'"></label></div>';host.appendChild(n)});f.onsubmit=async e=>{e.preventDefault();const x=Object.fromEntries(new FormData(f));x.lines=[...host.children].map(n=>({medicineId:n.dataset.medicineId,quantity:n.querySelector('[name=quantity]').value,ptr:n.querySelector('[name=ptr]').value,freeQuantity:n.querySelector('[name=freeQuantity]').value,discountPct:n.querySelector('[name=discountPct]').value,schemeAmount:n.querySelector('[name=schemeAmount]').value,gstRate:n.querySelector('[name=gstRate]').value}));await req('/orders/'+id,{method:'PUT',body:JSON.stringify(x)});toast('Purchase order amended');load()};return;}if(kind==='cancel-order'){await reasonEntry('Cancel Purchase Order','Enter the cancellation reason','/orders/'+id+'/cancel','POST');return;}if(kind==='inspect-grn'){const data=await req('/grns/'+id);const modal=document.getElementById('procContent');modal.innerHTML=`<section class="proc-workspace"><header><h2>GRN Inspection · ${esc(data.grn_number)}</h2><button type="button" class="proc-close" id="procInspectClose">×</button></header><div class="proc-inspection-list">${(data.lines||[]).map(l=>`<section class="proc-inspection-line" data-line-id="${l.id}"><h3>Medicine ${esc(l.medicine_id)} · Received ${esc(l.received_quantity)}</h3><div class="proc-inspection-grid"><label>Barcode<input name="barcode" value="${esc(l.barcode||'')}"></label><label>Batch Number<input name="batchNumber" value="${esc(l.batch_number||'')}"></label><label>Manufacturing Date<input name="manufacturingDate" type="date" value="${esc(l.manufacturing_date||'')}"></label><label>Expiry Date<input name="expiryDate" type="date" value="${esc(l.expiry_date||'')}"></label><label>MRP<input name="mrp" type="number" min="0" step="0.01" value="${esc(l.mrp)}"></label><label>Accepted<input name="acceptedQuantity" type="number" min="0" step="0.001" value="${esc(l.accepted_quantity)}"></label><label>Rejected<input name="rejectedQuantity" type="number" min="0" step="0.001" value="${esc(l.rejected_quantity)}"></label><label>Damaged<input name="damagedQuantity" type="number" min="0" step="0.001" value="${esc(l.damaged_quantity)}"></label><label>Wrong medicine<select name="wrongMedicine"><option value="false" ${!l.wrong_medicine?'selected':''}>No</option><option value="true" ${l.wrong_medicine?'selected':''}>Yes</option></select></label><label class="proc-inspection-notes">Inspection notes<input name="notes" value="${esc(l.notes||'')}"></label><label>Inspection photo (JPG/PNG/WEBP)<input name="inspectionPhoto" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"></label></div><button type="button" class="btn secondary" data-save-inspection>Save inspection</button><span class="proc-inspection-state">${esc(l.inspection_status)}</span></section>`).join('')}</div><footer><button type="button" class="btn secondary" id="procInspectDone">Close</button></footer></section>`;modal.querySelectorAll('#procInspectClose,#procInspectDone').forEach(b=>b.onclick=load);modal.querySelectorAll('[data-save-inspection]').forEach(b=>b.onclick=async()=>{const s=b.closest('[data-line-id]'),v={};s.querySelectorAll('input,select').forEach(e=>{if(e.type!=='file')v[e.name]=e.value});v.wrongMedicine=v.wrongMedicine==='true';try{const photo=s.querySelector('[name=inspectionPhoto]').files[0];v.photoPaths=photo?[await uploadAttachment(photo,'INSPECTION_PHOTO')]:[];const result=await req('/grns/'+id+'/lines/'+s.dataset.lineId+'/inspection',{method:'PUT',body:JSON.stringify(v)});const line=result.lines.find(x=>String(x.id)===s.dataset.lineId);s.querySelector('.proc-inspection-state').textContent=line.inspection_status;toast('Inspection saved');}catch(err){toast(err.message,true)}});return;}if(kind==='approve-grn')await req('/grns/'+id+'/approve-and-post',{method:'POST',body:JSON.stringify({approve:true})});if(kind==='approve-payment')await req('/payments/'+id+'/approve-and-post',{method:'POST',body:JSON.stringify({approve:true})});if(kind==='reverse-payment'){await reasonEntry('Reverse Supplier Payment','Enter the reversal reason','/payments/'+id+'/reverse','POST');return;}toast(kind==='reverse-payment'?'Payment reversed with audit reason':'Approval recorded');load()}catch(e){toast(e.message,true)}}
async function openLanding(tab){if(tab)active=tab;app.innerHTML=shell();app.querySelectorAll('[data-proc-tab]').forEach(b=>b.onclick=()=>{active=b.dataset.procTab;app.querySelectorAll('[data-proc-tab]').forEach(x=>x.classList.toggle('active',x===b));load()});document.getElementById('procRefresh').onclick=load;app.addEventListener('click',e=>{if(e.target.closest('#procCreate'))create();const b=e.target.closest('[data-proc-action]');if(b)act(b)});await load()}
window.DLMProcurement={openLanding};
})();