(function(){
 'use strict';
 const API='/api/v1/pharmacy';
 const app=document.getElementById('app');
 const state={kind:'customers',rows:[],page:0,size:10,sort:'',dir:'asc',filters:{},hidden:{}};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const notify=(message,isError=false)=>{const host=document.getElementById('toast');if(!host)return;host.replaceChildren();const el=document.createElement('div');el.className='toast'+(isError?' bad':'');el.setAttribute('role',isError?'alert':'status');el.textContent=String(message??'');host.appendChild(el);host.classList.add('show');clearTimeout(host._dlmToastTimer);host._dlmToastTimer=setTimeout(()=>{if(el.parentNode===host)host.replaceChildren();host.classList.remove('show')},3600)};
 async function req(path,opts={}){const r=await fetch(API+path,{credentials:'same-origin',...opts,headers:{'Content-Type':'application/json',...(opts.headers||{})}});if(r.status===401){location.href='/login.html';throw Error('Please sign in again.')}const t=await r.text();if(!r.ok){let message=t;try{const p=JSON.parse(t);message=p.detail||p.message||p.reason||p.error||'';if(!message&&p.title&&p.title!=='Conflict')message=p.title}catch(_){}if(!message||message==='Conflict'||message==='Internal Server Error'||message==='{}'){const raw=t.trim();message=r.status===409?(raw&&!raw.startsWith('{')?raw:'Duplicate record detected, but the server did not identify the matching field. Please check the field-level validation response.'):'The request could not be completed. Please review the details and try again.'}throw Error(message||`Request failed (${r.status})`)}return t?JSON.parse(t):null}
 const request=req;
/* Pharmacy master landing pages. Uses the exact PR-309 Patients landing-page structure and CSS contract. */

 const defs={
  customers:{title:'Customers',subtitle:'Search, review and manage customer records',action:'＋ Register Customer',endpoint:'/customers?includeInactive=true',columns:[['customer_code','Customer ID'],['customer_name','Customer Name'],['phone','Mobile'],['email','Email'],['city','City'],['state','State'],['postal_code','PIN Code'],['gender','Gender'],['active','Status'],['__actions','Action']]}
 };
 const cols=()=>defs[state.kind].columns.filter(([k])=>!state.hidden[`${state.kind}:${k}`]);
 let masterFitObserver=null,masterFitFrame=0,masterFitResizeHandler=null;
 function fitCustomerRows(){
  const body=app.querySelector('#masterTableBody');if(!body)return;
  const rows=[...body.querySelectorAll('.v091-table-row')];
  rows.forEach(row=>{row.style.removeProperty('--v091-fit-row-height');row.style.removeProperty('height');row.style.removeProperty('flex');row.classList.remove('v091-fit-compact')});
  const pageSize=[10,15,20].includes(Number(state.size))?Number(state.size):10;
  const available=body.clientHeight;if(available<=0)return;
  const rowHeight=available/pageSize,cssHeight=`${rowHeight}px`;
  body.classList.add('v091-page-fit');body.style.setProperty('--v091-fit-row-height',cssHeight);
  rows.forEach(row=>{row.style.setProperty('--v091-fit-row-height',cssHeight);row.style.height=cssHeight;row.style.minHeight='0';row.style.maxHeight=cssHeight;row.style.flex=`0 0 ${cssHeight}`;row.classList.toggle('v091-fit-compact',rowHeight<29)});
 }
 function cleanupCustomerRows(){if(masterFitObserver)masterFitObserver.disconnect();if(masterFitResizeHandler)window.removeEventListener('resize',masterFitResizeHandler);cancelAnimationFrame(masterFitFrame);masterFitObserver=null;masterFitResizeHandler=null}
 function observeCustomerRows(){
  cleanupCustomerRows();
  const fit=()=>{cancelAnimationFrame(masterFitFrame);masterFitFrame=requestAnimationFrame(fitCustomerRows)};
  if(typeof ResizeObserver!=='undefined'){masterFitObserver=new ResizeObserver(fit);[app.querySelector('.v091-patient-frame'),app.querySelector('.v091-patient-record'),app.querySelector('.v091-table-area'),app.querySelector('#masterTableBody')].filter(Boolean).forEach(x=>masterFitObserver.observe(x))}
  if(masterFitResizeHandler)window.removeEventListener('resize',masterFitResizeHandler);masterFitResizeHandler=fit;window.addEventListener('resize',masterFitResizeHandler,{passive:true});app._dlmPageCleanup=cleanupCustomerRows;fit();
 }
 function visibleRows(){let a=[...state.rows];for(const [k,v] of Object.entries(state.filters)){if(v)a=a.filter(x=>String(x[k]??'').toLowerCase().includes(v.toLowerCase()))}if(state.sort){const k=state.sort;a.sort((x,y)=>String(x[k]??'').localeCompare(String(y[k]??''),undefined,{numeric:true,sensitivity:'base'})*(state.dir==='asc'?1:-1))}return a}
 function grid(){return cols().map(([k],i)=>k==='__actions'?'224px':`minmax(0,${i===1?2:1}fr)`).join(' ')}
 function render(){const d=defs[state.kind],all=visibleRows(),pages=Math.max(1,Math.ceil(all.length/state.size));state.page=Math.min(state.page,pages-1);const slice=all.slice(state.page*state.size,(state.page+1)*state.size),g=grid();
  app.innerHTML=`<div class="page customer-module-page v091-patient-page patients-page"><div class="v091-patient-frame patients-frame dlm-standard-landing-page">
   <section class="patient-page-header"><div class="patient-page-title"><span class="patient-page-title-icon" aria-hidden="true"></span><div class="patient-page-title-copy"><h1>${d.title}</h1><p>${d.subtitle}</p></div></div><button class="patient-page-action" type="button" id="masterAdd">${d.action}</button></section>
   <section class="v091-patient-record"><section class="v091-list-head"><div class="v091-list-title"><b>${state.kind==='customers'?'Customer List':'Medicine List'}</b><small>(Total ${all.length.toLocaleString()} records)</small></div><div class="v091-list-actions"><button class="v091-tool-btn" id="clearFilters">Clear Filters</button><button class="v091-tool-btn" id="exportRows">⇩ Export</button><button class="v091-tool-btn" id="toggleColumns">⚙ Columns</button></div><div id="masterColumnsMenu" class="v091-columns-menu" hidden></div></section>
   <section class="v091-table-area"><div class="v091-table-scroll"><div id="masterTableHead" class="v091-table-head"><div class="v091-table-heading-row" style="grid-template-columns:${g}">${cols().map(([k,l])=>k==='__actions'?`<div class="v091-column-heading"><span class="v091-column-label">${l}</span></div>`:`<div class="v091-column-heading"><span class="v091-column-label">${l}</span><button class="v091-column-filter-trigger" data-filter="${k}" data-label="${l}" aria-label="Filter ${l}" title="Filter ${l}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg></button><button class="v091-sort-btn" data-sort="${k}" aria-label="Sort ${l}">${state.sort===k?(state.dir==='asc'?'↑':'↓'):'↕'}</button></div>`).join('')}</div></div><div id="masterTableBody" class="v091-table-body">${slice.length?slice.map(x=>`<div class="v091-table-row" style="grid-template-columns:${g}">${cols().map(([k])=>k==='__actions'?`<span class="v091-table-cell v091-actions-cell customer-actions-cell"><span class="ph-master-row-actions"><button type="button" class="ph-row-action ph-row-view customer-view-action" data-customer-view="${esc(x.id)}" title="View customer">View</button><button type="button" class="ph-row-action ph-row-edit customer-edit-action" data-customer-edit="${esc(x.id)}" title="Edit customer">Edit</button><button type="button" class="ph-row-action ph-master-toggle" data-customer-toggle="${esc(x.id)}" data-active="${x.active===false?'true':'false'}" title="${x.active===false?'Activate':'Deactivate'}">${x.active===false?'Activate':'Deactivate'}</button></span></span>`:`<span class="v091-table-cell">${esc(k==='active'?(x.active===false?'Inactive':'Active'):k==='gst_rate'?`${x[k]??0}%`:x[k]||'—')}</span>`).join('')}</div>`).join(''):'<div class="v091-empty">No records match the selected filters.</div>'}</div></div></section>
   <section class="v091-pager"><span class="v091-pager-summary">Showing ${all.length?state.page*state.size+1:0} - ${Math.min((state.page+1)*state.size,all.length)} of ${all.length} records</span><div class="v091-pager-controls"><div class="v091-page-buttons"><button class="v091-page-btn" id="prevPage" ${state.page===0?'disabled':''}>‹</button><button class="v091-page-btn active">${state.page+1}</button><button class="v091-page-btn" id="nextPage" ${state.page>=pages-1?'disabled':''}>›</button></div><div class="v091-page-size"><label for="masterPageSize">Rows</label><select id="masterPageSize" class="v091-page-size-select dlm-control-size-exempt"><option ${state.size===10?'selected':''}>10</option><option ${state.size===15?'selected':''}>15</option><option ${state.size===20?'selected':''}>20</option></select></div></div></section></section></div></div>`;
  document.getElementById('masterAdd').onclick=()=>{openRegistration({returnTo:'customers'})};
  document.getElementById('prevPage').onclick=()=>{state.page--;render()};document.getElementById('nextPage').onclick=()=>{state.page++;render()};document.getElementById('masterPageSize').onchange=e=>{state.size=Number(e.target.value);state.page=0;render()};
  document.getElementById('clearFilters').onclick=()=>{state.filters={};state.page=0;render()};
  document.getElementById('toggleColumns').onclick=()=>{const m=document.getElementById('masterColumnsMenu');m.hidden=!m.hidden;m.innerHTML=defs[state.kind].columns.filter(([k])=>k!=='__actions').map(([k,l])=>`<label><input type="checkbox" data-col-visible="${k}" ${!state.hidden[`${state.kind}:${k}`]?'checked':''}> ${l}</label>`).join('');m.querySelectorAll('[data-col-visible]').forEach(ch=>ch.onchange=()=>{state.hidden[`${state.kind}:${ch.dataset.colVisible}`]=!ch.checked;if(cols().length===0)state.hidden[`${state.kind}:${ch.dataset.colVisible}`]=false;render()})};
  document.querySelectorAll('[data-customer-view]').forEach(b=>b.onclick=async()=>{const row=state.rows.find(x=>String(x.id)===b.dataset.customerView);if(row)await viewCustomer(row)});
  document.querySelectorAll('[data-customer-edit]').forEach(b=>b.onclick=()=>{const row=state.rows.find(x=>String(x.id)===b.dataset.customerEdit);if(row)openRegistration({returnTo:'customers',editRecord:row})});
  document.querySelectorAll('[data-customer-toggle]').forEach(b=>b.onclick=async()=>{try{await req('/customers/'+encodeURIComponent(b.dataset.customerToggle)+'/status',{method:'PUT',body:JSON.stringify({active:b.dataset.active==='true'})});notify(b.dataset.active==='true'?'Customer activated successfully':'Customer deactivated successfully');await load('customers')}catch(e){notify(e.message||'Unable to update customer status',true)}});
  document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{const k=b.dataset.sort;state.dir=state.sort===k&&state.dir==='asc'?'desc':'asc';state.sort=k;render()});
  document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>openFilter(b.dataset.filter,b.dataset.label||b.dataset.filter));
  document.getElementById('exportRows').onclick=()=>exportCsv(all,d);
  observeCustomerRows();
 }

 async function viewCustomer(x){if(!x)return;await openRegistration({returnTo:'customers',editRecord:x,viewOnly:true});}
 function openFilter(key,label){document.querySelector('.v091-column-filter-panel')?.remove();const b=document.querySelector(`[data-filter="${key}"]`);const p=document.createElement('section');p.className='v091-column-filter-panel';p.innerHTML=`<div class="v091-column-filter-panel-title"><b>Filter ${esc(label)}</b><button class="v091-filter-close" type="button">×</button></div><div class="v091-column-filter-panel-control"><input class="v091-column-filter-control" id="masterFilterValue" value="${esc(state.filters[key]||'')}" placeholder="Search ${esc(label)}…"></div><div class="v091-column-filter-panel-actions"><button class="v091-filter-clear" type="button">Clear</button><button class="v091-filter-apply" type="button">Apply</button></div>`;b.closest('.v091-table-head').appendChild(p);p.querySelector('.v091-filter-close').onclick=()=>p.remove();p.querySelector('.v091-filter-clear').onclick=()=>{delete state.filters[key];state.page=0;render()};p.querySelector('.v091-filter-apply').onclick=()=>{state.filters[key]=p.querySelector('input').value.trim();state.page=0;render()};}
 function exportCsv(rows,d){const exportCols=cols().filter(([k])=>k!=='__actions');const h=exportCols.map(x=>x[1]).join(',');const body=rows.map(r=>exportCols.map(([k])=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(',')).join('\n');const u=URL.createObjectURL(new Blob([h+'\n'+body],{type:'text/csv'}));const a=document.createElement('a');a.href=u;a.download=`DLM-Pharmacy-${state.kind}.csv`;a.click();URL.revokeObjectURL(u)}
 async function load(kind){window.DLMPageShell?.clear();state.kind=kind;state.page=0;state.filters={};state.sort='';document.body.classList.add('v091');window.DLMApplicationRouter?.renderNavigation(kind);try{state.rows=await req(defs[kind].endpoint);render()}catch(e){state.rows=[];render();notify(e.message)}}



async function openRegistration({returnTo='customers',editRecord=null,viewOnly=false}={}){cleanupCustomerRows();

  if(window.DLMPageShell)window.DLMPageShell.mount('patientRegistration',()=>{});
  let discountPolicy={min_discount_pct:0,max_discount_pct:100};
  try{
    const rows=await request('/customer-categories');
    const retail=rows.find(x=>x.category_code==='RETAIL');
    if(retail)discountPolicy={min_discount_pct:Number(retail.min_discount_pct||0),max_discount_pct:Number(retail.max_discount_pct??100)};
  }catch(e){notify('Unable to load customer discount policy: '+e.message);return;}
  const options=(rows,selected='')=>rows.map(x=>`<option value="${esc(x.value)}" ${String(x.value)===String(selected)?'selected':''}>${esc(x.label)}</option>`).join('');
  const field=(label,name,value='',type='text',required=false,attrs='')=>`<div class="patient-field customer-field-${name}"><label>${label}${required?' <b class="patient-required">*</b>':''}</label><div class="patient-control"><input name="${name}" type="${type}" value="${esc(value??'')}" ${required?'required':''} ${attrs}></div></div>`;
  const select=(label,name,rows,selected='')=>`<div class="patient-field"><label>${label}</label><div class="patient-control"><select name="${name}">${options(rows,selected)}</select></div></div>`;
  app.innerHTML=`<div class="patient-registration-page customer-registration-page pharmacy-customer-page pharmacy-customer-registration">
    <header class="patient-page-header"><div class="patient-page-title"><div class="patient-page-title-copy"><h1>${viewOnly?'View Customer':editRecord?'Edit Customer':'Register Customer'}</h1><p>Customer identity, contact, address and pricing information</p></div></div><button class="patient-page-action" type="button" id="customerBack">← Back to Customers</button></header>
    <main class="patient-registration-main"><form id="pharmacyCustomerForm" class="patient-registration-form">
      <section class="patient-section"><div class="patient-section-header"><span class="patient-section-icon">👤</span><h2>Customer Information</h2></div>
        <div class="patient-customer-type-row customer-account-summary-row">${field('Customer ID','customerId','Generated on save','text',false,'readonly aria-readonly="true"')}${select('Customer type','customerType',[{value:'Individual',label:'Individual'},{value:'Business',label:'Business'}],'Individual')}${field('Set Default Discount (%)','discountPct','0','number',true,'min="'+discountPolicy.min_discount_pct+'" max="'+discountPolicy.max_discount_pct+'" step="0.01"')}${field('Credit Balance (₹)','creditBalance','0.00','text',false,'readonly aria-readonly="true"')}</div>
        <div id="individualCustomerFields" class="customer-type-fields">
          <div class="customer-individual-grid">
            <div class="customer-individual-row customer-individual-row-1">
              ${select('Salutation','salutation',[{value:'',label:'Select'},...['Mr.','Mrs.','Ms.','Miss','Dr.','Prof.','Master','Smt.'].map(x=>({value:x,label:x}))])}
              ${field('First name','firstName','','text',true)}${field('Middle name','middleName')}${field('Last name','lastName','','text',true)}
            </div>
            <div class="customer-individual-row customer-individual-row-2">
              ${select('Gender','gender',[{value:'',label:'Select'},...['Male','Female','Other'].map(x=>({value:x,label:x}))])}
              ${field('Mobile number','phone','','tel',true,'inputmode="numeric" maxlength="10"')}
              ${field('Alternate phone','alternatePhone','','tel',false,'inputmode="numeric" maxlength="10"')}
              ${field('Email','email','','email')}
            </div>
            <div class="customer-individual-row customer-individual-row-3">
              ${field('Date of birth','dateOfBirth','','date',false,'max="'+new Date().toISOString().slice(0,10)+'"')}
              ${field('Age','age','','number',true,'min="0" max="130" step="1" placeholder="Enter age (auto-filled from DOB)"')}
              ${select('Blood group','bloodGroup',['Unknown','A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=>({value:x,label:x})),'Unknown')}
              ${field('PAN','pan','','text',false,'maxlength="10" autocapitalize="characters"')}
            </div>
          </div>
        </div>
        <div id="businessCustomerFields" class="customer-type-fields" hidden>
          <div class="customer-business-grid">
            ${field('Business Name','businessName','','text',true)}
            ${field('GSTIN','gstin','','text',false,'maxlength="15" autocapitalize="characters"')}
          </div>
        </div>
      </section>
      <section class="patient-section"><div class="patient-section-header"><span class="patient-section-icon">⌂</span><h2>Address Information</h2></div>
        <div class="customer-address-line">${field('Address','addressLine1')}</div>
        <div class="customer-address-location">${field('City','city')}${field('State','state','Bihar')}${field('PIN Code','postalCode','','text',false,'inputmode="numeric" maxlength="6"')}${field('Country','country','India','text',true,'list="pharmacyCountryOptions" autocomplete="country-name"')}<datalist id="pharmacyCountryOptions"><option value="India"></option><option value="United States"></option><option value="United Kingdom"></option><option value="Canada"></option><option value="Australia"></option><option value="United Arab Emirates"></option><option value="Singapore"></option></datalist></div>
      </section>
    </form></main>
    <div class="patient-registration-actions"><div id="customerSaveMessage" class="patient-save-message" aria-live="polite"></div><button type="button" class="patient-secondary-action" id="customerClear">${viewOnly?'Close':'Clear'}</button><button type="submit" form="pharmacyCustomerForm" class="patient-primary-action" id="customerSave">${editRecord?'Update Customer':'Save Customer'}</button></div>
  </div>`;
  const form=document.getElementById('pharmacyCustomerForm'),dob=form.elements.dateOfBirth,age=form.elements.age,customerType=form.elements.customerType,msg=document.getElementById('customerSaveMessage'),save=document.getElementById('customerSave');if(editRecord){form.dataset.customerId=String(editRecord.id);form.elements.customerId.value=editRecord.customer_code||'';form.elements.customerType.value=editRecord.customer_type||'Individual';form.elements.firstName.value=editRecord.first_name||'';form.elements.middleName.value=editRecord.middle_name||'';form.elements.lastName.value=editRecord.last_name||'';form.elements.salutation.value=editRecord.salutation||'';form.elements.gender.value=editRecord.gender||'';form.elements.phone.value=editRecord.phone||'';form.elements.email.value=editRecord.email||'';form.elements.alternatePhone.value=editRecord.alternate_phone||'';form.elements.dateOfBirth.value=editRecord.date_of_birth||'';form.elements.age.value=editRecord.age??'';form.elements.bloodGroup.value=editRecord.blood_group||'Unknown';form.elements.pan.value=editRecord.pan||'';form.elements.businessName.value=editRecord.business_name||'';form.elements.gstin.value=editRecord.gstin||'';form.elements.addressLine1.value=editRecord.address_line1||'';form.elements.city.value=editRecord.city||'';form.elements.state.value=editRecord.state||'';form.elements.postalCode.value=editRecord.postal_code||'';form.elements.country.value=editRecord.country||'India';form.elements.discountPct.value=editRecord.discount_pct??0;form.elements.creditBalance.value=Number(editRecord.credit_balance||0).toFixed(2);if(!viewOnly){document.querySelector('.pharmacy-customer-page h1').textContent='Edit Customer';save.textContent='Update Customer';}}const validationError=text=>{msg.className='patient-save-message error';msg.textContent=text;notify(text,true)};
  const calcAge=()=>{
    if(!dob.value){age.value='';age.readOnly=false;age.required=true;return;}
    const [y,m,d]=dob.value.split('-').map(Number),today=new Date();
    const entered=new Date(y,m-1,d);
    if(Number.isNaN(entered.getTime())||entered.getFullYear()!==y||entered.getMonth()!==m-1||entered.getDate()!==d){age.value='';age.readOnly=false;return;}
    let n=today.getFullYear()-y;if(today.getMonth()+1<m||(today.getMonth()+1===m&&today.getDate()<d))n--;
    if(n<0||n>130){age.value='';age.readOnly=false;return;}
    age.value=String(n);age.readOnly=true;age.required=false;dob.readOnly=false;
  };
  const syncDobFromAge=()=>{
    const entered=String(age.value||'').trim();
    if(!entered){dob.readOnly=false;dob.required=false;age.required=true;return;}
    const n=Number(entered);
    if(Number.isInteger(n)&&n>=0&&n<=130){dob.readOnly=true;dob.required=false;age.readOnly=false;age.required=true;}
  };
  const setGroupEnabled=(group,enabled)=>{group.hidden=!enabled;group.querySelectorAll('input,select').forEach(el=>{el.disabled=!enabled;el.required=enabled&&el.dataset.required==='true';});};
  customerType.required=true;
  form.querySelectorAll('[required]').forEach(el=>el.dataset.required='true');
  const toggleCustomerType=()=>{const isBusiness=customerType.value==='Business';setGroupEnabled(document.getElementById('individualCustomerFields'),!isBusiness);setGroupEnabled(document.getElementById('businessCustomerFields'),isBusiness);};
  dob.addEventListener('input',calcAge);dob.addEventListener('change',calcAge);age.addEventListener('input',syncDobFromAge);age.addEventListener('change',syncDobFromAge);customerType.addEventListener('change',toggleCustomerType);toggleCustomerType();if(dob.value)calcAge();else syncDobFromAge();if(viewOnly){form.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);document.getElementById('customerClear').onclick=()=>{window.DLMPageShell?.clear();window.DLMApplicationRouter.navigate('customers')};save.hidden=true;document.getElementById('customerClear').textContent='Close';}
  document.getElementById('customerBack').onclick=()=>{window.DLMPageShell?.clear();window.DLMApplicationRouter.navigate('customers')};
  if(!viewOnly)document.getElementById('customerClear').onclick=()=>{form.reset();age.value='';age.readOnly=false;age.required=true;dob.readOnly=false;dob.required=false;form.elements.country.value='India';form.elements.state.value='Bihar';form.elements.bloodGroup.value='Unknown';form.elements.creditBalance.value='0.00';form.elements.customerId.value='Generated on save';customerType.value='Individual';toggleCustomerType();};
  if(viewOnly)return;form.onsubmit=async e=>{e.preventDefault();msg.className='patient-save-message';msg.textContent='';
    const raw=Object.fromEntries(new FormData(form)),isBusiness=raw.customerType==='Business';
    const digits=v=>String(v||'').replace(/\D/g,'');
    const phone=isBusiness?'':digits(raw.phone),email=isBusiness?'':raw.email,alternatePhone=isBusiness?'':digits(raw.alternatePhone);
    if(!isBusiness&&!/^[6-9]\d{9}$/.test(phone)){validationError('Mobile number must be a valid 10-digit Indian mobile number.');return;}
    if(email&&!/^\S+@\S+\.\S+$/.test(email)){validationError('Enter a valid email address.');return;}
    if(raw.postalCode&&!/^\d{6}$/.test(raw.postalCode)){validationError('PIN code must contain exactly 6 digits.');return;}
    if(isBusiness&&!raw.businessName?.trim()){validationError('Business name is required.');return;}
    if(isBusiness&&raw.gstin&&!/^[0-9A-Z]{15}$/.test(raw.gstin.toUpperCase())){validationError('GSTIN must contain 15 alphanumeric characters.');return;}
    if(!isBusiness&&raw.pan&&!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(raw.pan.toUpperCase())){validationError('PAN must follow the format ABCDE1234F.');return;}
    if(!isBusiness){if(raw.dateOfBirth&&new Date(raw.dateOfBirth+'T00:00:00')>new Date(new Date().toDateString())){validationError('Date of birth cannot be in the future.');return;}if(!/^\d{1,3}$/.test(String(raw.age||''))||Number(raw.age)<0||Number(raw.age)>130){validationError('Enter a valid age between 0 and 130 years.');return;}if(!raw.bloodGroup)raw.bloodGroup='Unknown';}
    const payload={customerType:raw.customerType,firstName:isBusiness?null:raw.firstName,lastName:isBusiness?null:raw.lastName,middleName:isBusiness?null:raw.middleName,salutation:isBusiness?null:raw.salutation,gender:isBusiness?null:raw.gender,bloodGroup:isBusiness?null:raw.bloodGroup,dateOfBirth:isBusiness?null:raw.dateOfBirth,age:isBusiness?null:Number(raw.age),businessName:isBusiness?raw.businessName:null,contactPerson:null,phone:phone||null,email:email||null,alternatePhone:alternatePhone||null,gstin:isBusiness?(raw.gstin?.toUpperCase()||null):null,pan:isBusiness?null:(raw.pan?.toUpperCase()||null),addressLine1:raw.addressLine1,city:raw.city,state:raw.state,postalCode:raw.postalCode,country:raw.country,discountPct:Number(raw.discountPct||0),creditLimit:0,openingBalance:0,active:true,categoryCode:'RETAIL'};
    if(payload.discountPct<Number(form.elements.discountPct.min||0)||payload.discountPct>Number(form.elements.discountPct.max||100)){validationError('Discount is outside the permitted range.');return;}
    save.disabled=true;save.textContent='Saving…';
    try{const editing=!!form.dataset.customerId;const saved=await request(editing?('/customers/'+form.dataset.customerId):'/customers',{method:editing?'PUT':'POST',body:JSON.stringify(payload),headers:returnTo==='billing'?{'X-DLM-Workflow':'BILLING'}:{}});form.elements.customerId.value=saved.customer_code||'Generated on save';form.elements.creditBalance.value=Number(saved.credit_balance||0).toFixed(2);const notice=editRecord?`Customer updated successfully. Customer ID: ${saved.customer_code||'saved'}`:`Customer registered successfully. Customer ID: ${saved.customer_code||'generated'}`;msg.className='patient-save-message';msg.textContent='';window.DLMPageShell?.clear();if(returnTo==='billing'){await window.DLMApplicationRouter.returnToBillingWithCustomer(saved,notice);}else{await window.DLMApplicationRouter.navigate('customers');notify(notice);}}
    catch(err){msg.className='patient-save-message error';msg.textContent='✕ '+err.message;notify(err.message,true);save.disabled=false;save.textContent='Save Customer';}
  };
};
 async function openLanding(){await load('customers')}
 window.DLMCustomers={openLanding,openRegistration};
})();
