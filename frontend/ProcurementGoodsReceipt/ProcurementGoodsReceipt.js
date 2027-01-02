(()=>{'use strict';
/* Procurement > Goods Receipt. This page uses only its own methods and its own stylesheet, ProcurementGoodsReceipt.css. */
const API='/api/v1/pharmacy/procurement',ROOT='dlm-procurement-goods-receipt';
let root=null,cache={},loadSequence=0,fitObserver=null;
const view={page:0,size:10,sort:'',dir:'asc',filters:{},hidden:{}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=(m,e=false)=>window.toast?.(m,e);
const day=v=>v?String(v).slice(0,10):'';
async function req(path,options={}){const r=await fetch(API+path,{credentials:'same-origin',headers:{'Content-Type':'application/json',...(options.headers||{})},...options});const t=await r.text();let d;try{d=t?JSON.parse(t):{}}catch{d={message:t}}if(!r.ok)throw Error(d.detail||d.message||d.title||'Request failed');return d}
async function master(path){const r=await fetch('/api/v1/pharmacy/'+path,{credentials:'same-origin'});if(!r.ok)throw Error('Unable to load '+path);return r.json()}
async function uploadAttachment(file,kind){const data=new FormData();data.append('file',file);data.append('kind',kind);const token=decodeURIComponent((document.cookie.split('; ').find(x=>x.startsWith('XSRF-TOKEN='))||'').split('=').slice(1).join('='));const r=await fetch(API+'/attachments',{method:'POST',credentials:'same-origin',headers:token?{'X-XSRF-TOKEN':token}:{},body:data});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.detail||d.message||'Attachment upload failed');return d.attachmentId}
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
 const [rows,orders]=await Promise.all([req('/grns'),req('/orders')]);if(sequence!==loadSequence)return;cache={grns:rows,orders};
 showList(root,{title:'Goods Receipt Notes',create:'Receive Purchase Order',onCreate:create,rows,
  columns:[{key:'grn_number',label:'GRN Number'},{key:'order_number',label:'Purchase Order',value:x=>x.order_number||'Direct receipt'},{key:'supplier_name',label:'Supplier'},{key:'status',label:'Status',cell:x=>'<span class="proc-status">'+esc(x.status)+'</span>'},{key:'received_at',label:'Received Date',value:x=>day(x.received_at||x.created_at)}],
  actions:x=>(x.status==='PENDING_INSPECTION'?action('Inspect',x.id,'inspect-grn')+action('Approve & Post',x.id,'approve-grn'):x.status==='POSTED'?action('Reverse',x.id,'reverse-grn'):'')+action('History',x.id,'grn-history')});
}catch(e){if(sequence===loadSequence)root.innerHTML='<p class="proc-error" role="alert">'+esc(e.message)+'</p>'}}
async function create(){try{

  const [suppliers,meds,invoices]=await Promise.all([master('supplier-master/suppliers'),master('medicines'),req('/invoices')]);
  const orders=(cache.orders||[]).filter(o=>['APPROVED','PARTIALLY_RECEIVED'].includes(o.status));
  const medOptions=meds.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.medicine_name+' · '+m.sku)+'</option>').join('');
  const f=form('Receive Purchase Order',
   part('Receipt Source','📦')+'<fieldset class="proc-source-type"><legend>GRN Source Type</legend><label><input type="radio" name="sourceType" value="PO" checked> Linked to Purchase Order (PO)</label><label><input type="radio" name="sourceType" value="DIRECT_INVOICE"> Direct Supplier Invoice (Without PO)</label></fieldset>'+select('Supplier Invoice','supplierInvoiceId',[{value:'',label:'Select draft supplier invoice'},...invoices.filter(x=>['DRAFT','REVIEW'].includes(x.intake_status)).map(x=>({value:x.id,label:x.supplier_invoice_number+' · '+x.supplier_name}))])+
   select('Supplier','supplierId',suppliers.map(s=>({value:s.id,label:s.supplier_name})))+
   select('Approved Order','orderId',orders.map(o=>({value:o.id,label:o.order_number+' · '+o.supplier_name})))+
   part('Medicines','💊')+'<section class="proc-req-lines"><div class="proc-grn-lines-head"><h3>Medicine lines</h3><button type="button" class="btn secondary" id="addGrnLine">Add another medicine</button></div><div id="grnLines"></div></section>'+
   part('Delivery Details','🚚')+select('Cold-chain Status','coldChainStatus',['NOT_APPLICABLE','MAINTAINED','BREACHED','PENDING_VERIFICATION'].map(x=>({value:x,label:x.replaceAll('_',' ')})))+
   input('Supplier Document Name','supplierDocumentName','text',false)+
   '<label>Supplier Document (PDF/JPG/PNG)<input name="supplierDocumentFile" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"></label>'+
   input('Receipt / Inspection Notes','inspectionNotes','text',false),'Save for Inspection');
  const host=f.querySelector('#grnLines');let selectedOrder=null,selectedInvoice=null;
  const orderLineOptions=o=>'<option value="">Select order line</option>'+o.lines.filter(l=>Number(l.outstanding_quantity)>0).map(l=>'<option value="'+l.id+'" data-ordered="'+esc(l.ordered_quantity)+'" data-outstanding="'+esc(l.outstanding_quantity)+'">Medicine '+l.medicine_id+' · Ordered '+l.ordered_quantity+' · Outstanding '+l.outstanding_quantity+'</option>').join('');
  const addLine=()=>{
   const row=document.createElement('section');row.className='proc-req-line proc-grn-line';
   row.innerHTML='<div class="proc-grn-lines-head"><h4>Medicine line '+(host.children.length+1)+'</h4><button type="button" class="btn secondary" data-remove-grn-line>Remove</button></div>'+
    '<label>PO Line<select name="orderLineId"><option value="">Select order line</option></select></label>'+ '<label>Supplier Invoice Line<select name="supplierInvoiceLineId"><option value="">Select invoice line</option></select></label>'+
    '<label>PO Ordered Quantity<input name="orderedQuantityDisplay" readonly aria-readonly="true" value="—"></label>'+
    '<label>PO Outstanding Quantity<input name="outstandingQuantityDisplay" readonly aria-readonly="true" value="—"></label>'+
    '<label>Medicine<select name="medicineId"><option value="">Select medicine</option>'+medOptions+'</select></label>'+
    '<label>Purchase Rate<input name="purchaseRate" type="number" min="0.0001" step="0.0001"></label>'+
    '<label>Received Quantity<input name="receivedQuantity" type="number" min="0.001" step="0.001" required></label>'+
    '<label>Barcode<input name="barcode" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Scan barcode, then press Enter"></label><label>Batch Number<input name="batchNumber" required></label>'+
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
   // Keyboard-wedge barcode scanners type into the focused field and commonly send Enter.
   // Consume that terminator so it does not submit the GRN; move directly to batch capture.
   const barcodeInput=row.querySelector('[name=barcode]');
   barcodeInput.addEventListener('keydown',event=>{
    if(event.key!=='Enter')return;
    event.preventDefault();
    barcodeInput.value=barcodeInput.value.trim();
    row.querySelector('[name=batchNumber]').focus();
   });
   row.querySelector('[name=orderLineId]').addEventListener('change',e=>{const option=e.target.selectedOptions[0];const remaining=Number(option?.dataset.outstanding||0);row.querySelector('[name=orderedQuantityDisplay]').value=option?.dataset.ordered||'—';row.querySelector('[name=outstandingQuantityDisplay]').value=option?.dataset.outstanding||'—';const received=Number(row.querySelector('[name=receivedQuantity]').value)||0;row.querySelector('[name=shortQuantity]').value=Math.max(0,remaining-received).toFixed(3);});
   const recalcDirectVariance=()=>{const option=row.querySelector('[name=supplierInvoiceLineId]').selectedOptions[0];if(!option?.value)return;const expected=Number(option.dataset.quantity||0),received=Number(row.querySelector('[name=receivedQuantity]').value)||0;row.querySelector('[name=shortQuantity]').value=Math.max(0,expected-received).toFixed(3);row.querySelector('[name=excessQuantity]').value=Math.max(0,received-expected).toFixed(3);};
   row.querySelector('[name=supplierInvoiceLineId]').addEventListener('change',e=>{const option=e.target.selectedOptions[0];row.querySelector('[name=medicineId]').value=option?.dataset.medicine||'';row.querySelector('[name=purchaseRate]').value=option?.dataset.rate||'';row.querySelector('[name=freeQuantity]').max=option?.dataset.free||'0';recalcDirectVariance();});
   row.querySelector('[name=receivedQuantity]').addEventListener('input',()=>{if(f.querySelector('[name=sourceType]:checked').value==='DIRECT_INVOICE')recalcDirectVariance();});
   row.querySelector('[name=receivedQuantity]').addEventListener('input',()=>{const option=row.querySelector('[name=orderLineId]').selectedOptions[0];if(option?.value){const remaining=Number(option.dataset.outstanding||0);const received=Number(row.querySelector('[name=receivedQuantity]').value)||0;row.querySelector('[name=shortQuantity]').value=Math.max(0,remaining-received).toFixed(3);}});
   updateAccepted();
   row.querySelector('[data-remove-grn-line]').onclick=()=>{if(host.children.length>1)row.remove();else toast('A GRN must contain at least one medicine line',true);};
   host.appendChild(row);if(selectedOrder)row.querySelector('[name=orderLineId]').innerHTML=orderLineOptions(selectedOrder);if(selectedInvoice)row.querySelector('[name=supplierInvoiceLineId]').innerHTML=invoiceLineOptions(selectedInvoice);
  };
  const invoiceLineOptions=inv=>'<option value="">Select invoice line</option>'+(inv.lines||[]).map(l=>'<option value="'+esc(l.id)+'" data-medicine="'+esc(l.medicine_id)+'" data-rate="'+esc(l.purchase_rate)+'" data-quantity="'+esc(l.quantity)+'" data-free="'+esc(l.free_quantity||0)+'">Medicine '+esc(l.medicine_id)+' · Qty '+esc(l.quantity)+' · Free '+esc(l.free_quantity||0)+'</option>').join('');
  const sync=()=>{
   const direct=f.querySelector('[name=sourceType]:checked').value==='DIRECT_INVOICE';
   f.elements.orderId.disabled=direct;f.elements.orderId.required=!direct;
   f.elements.supplierInvoiceId.disabled=!direct;f.elements.supplierInvoiceId.required=direct;
   host.querySelectorAll('.proc-grn-line').forEach(row=>{
    row.querySelector('[name=orderLineId]').disabled=direct;row.querySelector('[name=orderLineId]').required=!direct;
    row.querySelector('[name=supplierInvoiceLineId]').disabled=!direct;row.querySelector('[name=supplierInvoiceLineId]').required=direct;
    row.querySelector('[name=medicineId]').disabled=true;row.querySelector('[name=medicineId]').required=false;
    row.querySelector('[name=purchaseRate]').disabled=true;row.querySelector('[name=purchaseRate]').required=false;
   });
  };
  f.querySelectorAll('[name=sourceType]').forEach(r=>r.addEventListener('change',sync));
  f.elements.supplierInvoiceId.addEventListener('change',async()=>{try{selectedInvoice=f.elements.supplierInvoiceId.value?await req('/invoices/'+f.elements.supplierInvoiceId.value):null;if(selectedInvoice){f.elements.supplierId.value=selectedInvoice.supplier_id;host.querySelectorAll('[name=supplierInvoiceLineId]').forEach(sel=>sel.innerHTML=invoiceLineOptions(selectedInvoice));}else host.querySelectorAll('[name=supplierInvoiceLineId]').forEach(sel=>sel.innerHTML='<option value="">Select invoice line</option>');}catch(err){toast(err.message,true);}});
  f.elements.orderId.addEventListener('change',async()=>{
   try{const o=await req('/orders/'+f.elements.orderId.value);selectedOrder=o;f.elements.supplierId.value=o.supplier_id;
    host.querySelectorAll('[name=orderLineId]').forEach(sel=>{sel.innerHTML=orderLineOptions(o);});
   }catch(err){toast(err.message,true);}
  });
  f.querySelector('#addGrnLine').onclick=()=>{addLine();sync();};
  addLine();sync();
  f.onsubmit=async e=>{
   e.preventDefault();
   const direct=f.querySelector('[name=sourceType]:checked').value==='DIRECT_INVOICE';
   const file=f.elements.supplierDocumentFile.files[0];
   const supplierDocumentAttachmentId=file?await uploadAttachment(file,'SUPPLIER_DOCUMENT'):null;
   const lines=[...host.querySelectorAll('.proc-grn-line')].map(row=>({
    orderLineId:direct?null:row.querySelector('[name=orderLineId]').value,
    supplierInvoiceLineId:direct?row.querySelector('[name=supplierInvoiceLineId]').value:null,
    medicineId:null,purchaseRate:null,
    receivedQuantity:row.querySelector('[name=receivedQuantity]').value,
    barcode:row.querySelector('[name=barcode]').value,batchNumber:row.querySelector('[name=batchNumber]').value,
    manufacturingDate:row.querySelector('[name=manufacturingDate]').value,expiryDate:row.querySelector('[name=expiryDate]').value,
    mrp:row.querySelector('[name=mrp]').value,rejectedQuantity:row.querySelector('[name=rejectedQuantity]').value,
    damagedQuantity:row.querySelector('[name=damagedQuantity]').value,shortQuantity:row.querySelector('[name=shortQuantity]').value,
    excessQuantity:row.querySelector('[name=excessQuantity]').value,wrongMedicine:row.querySelector('[name=wrongMedicine]').value==='true',
    freeQuantity:row.querySelector('[name=freeQuantity]').value,inspectionNotes:row.querySelector('[name=inspectionNotes]').value
   }));
   if(!lines.length||lines.some(l=>!l.receivedQuantity||!l.batchNumber||!l.expiryDate||!l.mrp||(direct&&!l.supplierInvoiceLineId)||(!direct&&!l.orderLineId))){toast('Complete the required fields for every medicine line',true);return;}
   await req('/grns',{method:'POST',body:JSON.stringify({sourceType:direct?'DIRECT_INVOICE':'PO',supplierId:f.elements.supplierId.value,orderId:direct?null:f.elements.orderId.value,supplierInvoiceId:direct?f.elements.supplierInvoiceId.value:null,coldChainStatus:f.elements.coldChainStatus.value,supplierDocumentName:f.elements.supplierDocumentName.value,supplierDocumentAttachmentId,inspectionNotes:f.elements.inspectionNotes.value,lines})});
   toast('GRN saved for inspection');load();
  };
 
}catch(e){root.innerHTML='<div class="proc-error" role="alert">Unable to open this procurement form: '+esc(e.message)+'</div>';toast(e.message,true)}}
async function reasonEntry(title,label,path,method){return new Promise(resolve=>{const f=form(title,input(label,'reason','text',true),'Confirm');let done=false;const finish=v=>{if(done)return;done=true;resolve(v)};f.onsubmit=async e=>{e.preventDefault();const reason=String(new FormData(f).get('reason')||'').trim();if(!reason){toast('A reason is required',true);return}try{await req(path,{method,body:JSON.stringify({reason,decision:title.startsWith('Reject')?'REJECT':'RETURN'})});finish(reason);toast('Action recorded');load()}catch(err){toast(err.message,true)}}})}
async function act(button){const id=button.dataset.id,kind=button.dataset.procAction;try{
 if(kind==='grn-history'){const [detail,events]=await Promise.all([req('/grns/'+id),req('/grns/'+id+'/history')]);const stamp=v=>v?esc(new Date(v).toLocaleString()):'—';const stateLabel=value=>{if(!value)return '—';let s=value;if(typeof s==='string'){try{s=JSON.parse(s)}catch{return '—'}}if(s&&typeof s.value==='string'){try{s=JSON.parse(s.value)}catch{return '—'}}if(s.status)return esc(s.status);const accepted=s.accepted_quantity??s.acceptedQuantity,rejected=s.rejected_quantity??s.rejectedQuantity,damaged=s.damaged_quantity??s.damagedQuantity;if(accepted!==undefined&&rejected!==undefined&&damaged!==undefined)return 'Accepted '+esc(accepted)+' · Rejected '+esc(rejected)+' · Damaged '+esc(damaged);return '—'};const modal=root;modal.innerHTML=`<section class="proc-workspace"><header><h2>GRN History · ${esc(detail.grn_number||'')}</h2><button type="button" class="proc-primary" id="procGrnHistoryClose">Close</button></header><p class="proc-hint">Receipt, line inspection, cold-chain release, posting and reversal decisions are recorded here.</p>${table(['Date & Time','Action','Actor','Reason','Before / After'],events.map(v=>`<tr><td>${stamp(v.created_at)}</td><td>${esc(v.action)}</td><td>${esc(v.actor_name||v.actor_id||'—')}</td><td>${esc(v.reason||'—')}</td><td>${stateLabel(v.before_state)} → ${stateLabel(v.after_state)}</td></tr>`).join(''))}<footer><button type="button" class="btn secondary" id="procGrnHistoryDone">Close</button></footer></section>`;modal.querySelectorAll('#procGrnHistoryClose,#procGrnHistoryDone').forEach(b=>b.onclick=load);return;}
 if(kind==='inspect-grn'){const data=await req('/grns/'+id);const modal=root;modal.innerHTML=`<section class="proc-workspace"><header><h2>GRN Inspection · ${esc(data.grn_number)}</h2>${["BREACHED","PENDING_VERIFICATION"].includes(data.cold_chain_status)?'<button type="button" class="btn secondary" data-release-cold-chain>Resolve cold-chain hold</button>':""}<button type="button" class="proc-close" id="procInspectClose">×</button></header><div class="proc-inspection-list">${(data.lines||[]).map(l=>`<section class="proc-inspection-line" data-line-id="${l.id}" data-photo-paths="${esc((l.photo_paths||[]).join(','))}"><h3>Medicine ${esc(l.medicine_id)} · Received ${esc(l.received_quantity)}</h3><div class="proc-inspection-grid"><label>Barcode<input name="barcode" value="${esc(l.barcode||'')}"></label><label>Batch Number<input name="batchNumber" value="${esc(l.batch_number||'')}"></label><label>Manufacturing Date<input name="manufacturingDate" type="date" value="${esc(l.manufacturing_date||'')}"></label><label>Expiry Date<input name="expiryDate" type="date" value="${esc(l.expiry_date||'')}"></label><label>MRP<input name="mrp" type="number" min="0" step="0.01" value="${esc(l.mrp)}"></label><label>Accepted<input name="acceptedQuantity" type="number" min="0" step="0.001" value="${esc(l.accepted_quantity)}"></label><label>Rejected<input name="rejectedQuantity" type="number" min="0" step="0.001" value="${esc(l.rejected_quantity)}"></label><label>Damaged<input name="damagedQuantity" type="number" min="0" step="0.001" value="${esc(l.damaged_quantity)}"></label><label>Wrong medicine<select name="wrongMedicine"><option value="false" ${!l.wrong_medicine?'selected':''}>No</option><option value="true" ${l.wrong_medicine?'selected':''}>Yes</option></select></label><label class="proc-inspection-notes">Inspection notes<input name="notes" value="${esc(l.notes||'')}"></label><label>Inspection photo (JPG/PNG/WEBP)<input name="inspectionPhoto" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"></label></div><button type="button" class="btn secondary" data-save-inspection>Save inspection</button><span class="proc-inspection-state">${esc(l.inspection_status)}</span></section>`).join('')}</div><footer><button type="button" class="btn secondary" id="procInspectDone">Close</button></footer></section>`;modal.querySelectorAll('#procInspectClose,#procInspectDone').forEach(b=>b.onclick=load);const release=modal.querySelector('[data-release-cold-chain]');if(release)release.onclick=()=>{const rf=form('Cold-chain Remediation and Release',input('Observed minimum temperature °C','observedMinC','number',true)+input('Observed maximum temperature °C','observedMaxC','number',true)+input('Observed excursion duration (minutes)','observedExcursionMinutes','number',true)+input('Temperature evidence reference','evidenceReference','text',true)+input('Corrective action taken','correctiveAction','text',true)+input('Authorised release reason','releaseReason','text',true),'Authorise Release');rf.onsubmit=async ev=>{ev.preventDefault();try{const payload=Object.fromEntries(new FormData(rf));await req('/grns/'+id+'/cold-chain-release',{method:'POST',body:JSON.stringify(payload)});toast('Cold-chain release recorded with audit evidence');load();}catch(err){toast(err.message,true)}}};modal.querySelectorAll('[data-save-inspection]').forEach(b=>b.onclick=async()=>{const s=b.closest('[data-line-id]'),v={};s.querySelectorAll('input,select').forEach(e=>{if(e.type!=='file')v[e.name]=e.value});v.wrongMedicine=v.wrongMedicine==='true';try{const photo=s.querySelector('[name=inspectionPhoto]').files[0];const existingPhotos=(s.dataset.photoPaths||'').split(',').filter(Boolean);v.photoPaths=photo?[...existingPhotos,await uploadAttachment(photo,'INSPECTION_PHOTO')]:existingPhotos;const result=await req('/grns/'+id+'/lines/'+s.dataset.lineId+'/inspection',{method:'PUT',body:JSON.stringify(v)});const line=result.lines.find(x=>String(x.id)===s.dataset.lineId);s.dataset.photoPaths=(v.photoPaths||[]).join(',');s.querySelector('.proc-inspection-state').textContent=line.inspection_status;toast('Inspection saved');}catch(err){toast(err.message,true)}});return;}
 if(kind==='approve-grn'){const grn=await req('/grns/'+id);const hasExcess=(grn.lines||[]).some(line=>Number(line.excess_quantity)>0);if(hasExcess){const approval=form('Approve GRN Excess Quantity','<p class="proc-hint">This receipt exceeds the outstanding purchase-order quantity. Enter the reason authorizing the excess before stock can be posted.</p>'+input('Excess Approval Reason','excessApprovalReason','text',true),'Approve & Post');approval.onsubmit=async e=>{e.preventDefault();try{await req('/grns/'+id+'/approve-and-post',{method:'POST',body:JSON.stringify({approve:true,excessApprovalReason:approval.elements.excessApprovalReason.value})});toast('Excess quantity approved and GRN posted');load();}catch(err){toast(err.message,true)}};return;}await req('/grns/'+id+'/approve-and-post',{method:'POST',body:JSON.stringify({approve:true})});}
 if(kind==='reverse-grn'){await reasonEntry('Reverse Posted GRN','This removes only the remaining unblocked accepted stock. Reverse any posted supplier invoice first. Enter the reason','/grns/'+id+'/reverse','POST');return;}
 toast('Approval recorded');load()}catch(e){toast(e.message,true)}}
/* The Procurement tab bar opens this page in an empty container. */
async function open(container,keep=false){root=container;root.classList.add(ROOT);if(!keep)Object.assign(view,{page:0,sort:'',dir:'asc',filters:{},hidden:{}});root.onclick=e=>{const b=e.target.closest('[data-proc-action]');if(b)act(b)};await load()}
window.DLMProcurementGoodsReceipt={open};
})();
