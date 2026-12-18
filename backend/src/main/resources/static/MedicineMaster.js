(()=>{'use strict';
// Medicine & Product Master owns its complete landing-page implementation.
// This module intentionally does not call Customer/Doctor page functions.
const API='/api/v1/pharmacy';
const app=document.getElementById('app');
let rows=[];
const state={query:'',page:0,size:10,sort:'medicine_name',direction:'asc',filters:{},draftFilters:{},activeFilter:null,hidden:{gtin_values:true,upic_values:true},columnsMenuOpen:false};
const columns=[
 ['sku','SKU / Code','Generated product identifier'],
 ['medicine_name','Product Name','Product name'],
 ['generic_name','Generic Name','Generic name'],
 ['medicine_family_name','Medicine family','Medicine family grouping'],
 ['brand_name','Brand Name','Brand name'],
 ['manufacturer','Manufacturer','Manufacturer'],
 ['marketer','Marketer','Marketer'],
 ['product_category','Product Category','Product category'],
 ['product_type','Product Type','Product type'],
 ['category_name','Category','Medicine category'],
 ['subcategory_name','Subcategory','Medicine subcategory'],
 ['category_id','Product Class','Product class identifier'],
 ['therapeutic_category','Therapeutic Category','Therapeutic category'],
 ['dosage_form','Dosage Form','Dosage form'],
 ['strength','Strength','Strength'],
 ['concentration','Concentration','Concentration'],
 ['route_of_administration','Route of Administration','Route of administration'],
 ['dosage_form_details','Dosage Form Details','Dosage form details'],
 ['ingredients_summary','Active Ingredients / Composition','Structured active ingredients'],
 ['product_images_summary','Product Image Gallery','Uploaded product image views'],
 ['pack_size','Pack Description','Pack description'],
 ['packaging_type','Packaging Type','Packaging type'],
 ['pack_quantity','Pack Quantity','Pack quantity'],
 ['pack_quantity_unit','Pack Quantity Unit','Pack quantity unit'],
 ['purchase_unit','Purchase Unit','Purchase unit'],
 ['base_stock_unit','Base Stock Unit','Base stock unit'],
 ['sale_unit','Sale Unit','Independent customer sale unit'],
 ['units_per_purchase_pack','Units per Purchase Pack','Units per purchase pack'],
 ['product_weightage','Product Weightage','Product weightage'],
 ['product_weightage_unit','Weightage Unit','Weightage unit'],
 ['can_sell_loose','Allow Loose Sale','Allow loose sale'],
 ['identifiers_summary','Product Identifiers','Structured GTIN, UPIC and barcode identifiers'],
 ['hsn_code','HSN Code','HSN code'],
 ['gst_rate','GST Rate','GST rate'],
 ['gst_type','GST Treatment','GST treatment'],
 ['drug_schedule','Drug Schedule','Drug schedule'],
 ['prescription_required','Prescription Required','Prescription required'],
 ['controlled_medicine','Controlled Medicine','Controlled medicine'],
 ['drug_license_details','Drug Licence Details','Drug licence details'],
 ['dpco_price_controlled','DPCO Price Controlled','DPCO price controlled'],
 ['price_control_reference','Price Control Reference','Price control reference'],
 ['price_control_effective_date','Price Control Effective Date','Price control effective date'],
 ['reorder_level','Minimum Stock Level','Minimum stock level'],
 ['maximum_stock_level','Maximum Stock Level','Maximum stock level'],
 ['reorder_quantity','Reorder Quantity','Reorder quantity'],
 ['preferred_supplier_id','Preferred Supplier','Preferred supplier'],
 ['default_location_code','Default Rack / Shelf Location','Default storage location'],
 ['storage_condition','Storage Condition','Storage condition'],
 ['cold_chain_required','Cold-chain Required','Cold-chain required'],
 ['default_selling_price','Default Selling Price','Default selling price'],
 ['default_discount_pct','Default Discount (%)','Default discount'],
 ['units_per_strip','Units per Strip','Product-level units per strip'],['strips_per_box','Strips per Box','Product-level strips per box'],['units_per_carton','Units per Carton','Product-level units per carton'],['loose_tablet_sale','Loose Tablet Sale','Product-level loose tablet sale permission'],['loose_capsule_sale','Loose Capsule Sale','Product-level loose capsule sale permission'],['default_purchase_price','Default Purchase Price','Product-level reference only'],['default_ptr','PTR','Product-level reference price'],['default_pts','PTS','Product-level reference price'],['default_mrp','Default MRP','Product-level reference only; batch MRP is captured on receipt'],['max_retail_price','Maximum Retail Price','Product-level maximum permitted retail price'],['default_wholesale_price','Wholesale Price','Product-level wholesale default'],['default_retail_price','Retail Price','Product-level retail default'],['price_tax_mode','Price Tax Basis','Inclusive or exclusive product pricing basis'],['restricted_sale','Restricted Sale','Product-level dispensing control'],['pharmacist_supervision_required','Pharmacist Supervision','Product-level supervision requirement'],['patient_details_required','Patient Details Required','Product-level dispensing data requirement'],['prescriber_details_required','Prescriber Details Required','Product-level prescriber data requirement'],['batch_tracking_required','Batch Tracking Required','Product-level batch tracking requirement'],['expiry_tracking_required','Expiry Tracking Required','Product-level expiry tracking requirement'],['recall_control_required','Recall Control Required','Product-level recall workflow requirement'],['quarantine_control_required','Quarantine Control Required','Product-level quarantine workflow requirement'],['controlled_stock_register_required','Controlled Stock Register','Product-level controlled stock record requirement'],
 ['material','Material','Material'],
 ['product_size','Size / Model','Size or model'],
 ['capacity','Capacity','Capacity'],
 ['volume','Volume','Volume'],
 ['sterile','Sterile','Sterile'],
 ['warranty','Warranty','Warranty'],
 ['description','Product Description','Product description'],
 ['notes','Internal Notes','Internal notes'],
 ['active','Status','Active status']
];
const actions=['__actions','Action','Open the product record to view or edit it'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(message,isError=false)=>{const host=document.getElementById('toast');if(!host)return;host.replaceChildren();const n=document.createElement('div');n.className='toast'+(isError?' bad':'');n.setAttribute('role',isError?'alert':'status');n.textContent=String(message??'');host.append(n);host.classList.add('show');clearTimeout(host._dlmToastTimer);host._dlmToastTimer=setTimeout(()=>{host.classList.remove('show');host.replaceChildren()},3500)};
async function request(path){const r=await fetch(API+path,{credentials:'same-origin',headers:{Accept:'application/json'}});if(r.status===401){location.href='/login.html';throw Error('Please sign in again.')}const body=await r.text();if(!r.ok){let message=body;try{const j=JSON.parse(body);message=j.detail||j.message||j.reason||j.error||j.title||message}catch(_){}throw Error(message||`Request failed (${r.status})`)}return body?JSON.parse(body):[]}
const visibleColumns=()=>columns.filter(([key])=>!state.hidden[key]).concat([actions]);
const FIELD_ALIASES={
 sku:['sku'],medicine_name:['medicine_name'],generic_name:['generic_name'],medicine_family_name:['medicine_family_name'],brand_name:['brand_name'],manufacturer:['manufacturer'],
 marketer:['marketer'],product_category:['product_category'],product_type:['product_type'],category_name:['category_name'],subcategory_name:['subcategory_name'],sale_unit:['sale_unit'],category_id:['category_id'],
 therapeutic_category:['therapeutic_category'],dosage_form:['dosage_form'],strength:['strength'],concentration:['concentration'],
 route_of_administration:['route_of_administration'],dosage_form_details:['dosage_form_details'],pack_size:['pack_size'],
 packaging_type:['packaging_type'],pack_quantity:['pack_quantity'],pack_quantity_unit:['pack_quantity_unit'],purchase_unit:['purchase_unit'],
 base_stock_unit:['base_stock_unit'],units_per_purchase_pack:['units_per_purchase_pack'],product_weightage:['product_weightage'],
 product_weightage_unit:['product_weightage_unit'],can_sell_loose:['can_sell_loose'],hsn_code:['hsn_code'],gst_rate:['gst_rate'],
 gst_type:['gst_type'],drug_schedule:['drug_schedule'],prescription_required:['prescription_required'],controlled_medicine:['controlled_medicine'],
 drug_license_details:['drug_license_details'],dpco_price_controlled:['dpco_price_controlled'],price_control_reference:['price_control_reference'],
 price_control_effective_date:['price_control_effective_date'],reorder_level:['reorder_level'],maximum_stock_level:['maximum_stock_level'],
 reorder_quantity:['reorder_quantity'],preferred_supplier_id:['preferred_supplier_id'],default_location_code:['default_location_code'],
 storage_condition:['storage_condition'],cold_chain_required:['cold_chain_required'],default_selling_price:['default_selling_price'],
 default_discount_pct:['default_discount_pct'],units_per_strip:['units_per_strip'],strips_per_box:['strips_per_box'],units_per_carton:['units_per_carton'],loose_tablet_sale:['loose_tablet_sale'],loose_capsule_sale:['loose_capsule_sale'],default_purchase_price:['default_purchase_price'],default_ptr:['default_ptr'],default_pts:['default_pts'],default_mrp:['default_mrp'],max_retail_price:['max_retail_price'],default_wholesale_price:['default_wholesale_price'],default_retail_price:['default_retail_price'],price_tax_mode:['price_tax_mode'],restricted_sale:['restricted_sale'],pharmacist_supervision_required:['pharmacist_supervision_required'],patient_details_required:['patient_details_required'],prescriber_details_required:['prescriber_details_required'],batch_tracking_required:['batch_tracking_required'],expiry_tracking_required:['expiry_tracking_required'],recall_control_required:['recall_control_required'],quarantine_control_required:['quarantine_control_required'],controlled_stock_register_required:['controlled_stock_register_required'],material:['material'],product_size:['product_size'],capacity:['capacity'],volume:['volume'],
 sterile:['sterile'],warranty:['warranty'],description:['description'],notes:['notes'],active:['active']
}
function normalizeMedicineRow(source){const row={...source};for(const [canonical,names] of Object.entries(FIELD_ALIASES)){if(row[canonical]!==undefined)continue;const found=names.find(name=>row[name]!==undefined);if(found)row[canonical]=row[found]}return row;}
function displayValue(row,key){
 if(key==='ingredients_summary')return row.ingredients_summary||row.active_ingredient_details||'';
 if(key==='identifiers_summary')return row.identifiers_summary||row.barcode_values||'';
 if(key==='product_images_summary')return row.product_images_summary||'';
 if(['can_sell_loose','prescription_required','controlled_medicine','dpco_price_controlled','cold_chain_required','sterile','active','loose_tablet_sale','loose_capsule_sale','restricted_sale','pharmacist_supervision_required','patient_details_required','prescriber_details_required','batch_tracking_required','expiry_tracking_required','recall_control_required','quarantine_control_required','controlled_stock_register_required'].includes(key))return row[key]===true?'Yes':row[key]===false?'No':'';
 if(key==='gst_rate'||key==='default_discount_pct')return row[key]===null||row[key]===undefined?'':String(row[key])+(key==='gst_rate'||key==='default_discount_pct'?'%':'');
 return row[key]??'';
}
// PR374 correction: use fixed, deterministic tracks. Fractional tracks inside
// max-content grids were independently sized for the header and each data row,
// causing values and the Action button to drift under unrelated headings.
const COLUMN_WIDTHS=Object.fromEntries(columns.map(([key])=>[key,key==='medicine_name'?220:key==='ingredients_summary'||key==='identifiers_summary'?240:155]));
const gridTemplate=()=>visibleColumns().map(([key])=>`${COLUMN_WIDTHS[key]||140}px`).join(' ');
function valueFor(row,key){if(key==='active')return row.active===false?'Inactive':'Active';if(key==='gst_rate')return `${row.gst_rate??0}%`;return row[key]??''}
function getFilteredRows(){let data=[...rows];if(state.query){const q=state.query.toLowerCase();data=data.filter(x=>[x.medicine_family_name,x.sku,x.barcode,x.barcode_values,x.gtin_values,x.upic_values,x.medicine_name,x.generic_name,x.brand_name,x.manufacturer,x.marketer,x.product_category,x.product_type,x.therapeutic_category,x.active_ingredient_details,x.dosage_form,x.strength,x.route_of_administration,x.hsn_code,x.pack_size,x.description].some(v=>String(v??'').toLowerCase().includes(q)))}for(const [key,value] of Object.entries(state.filters)){if(value==='')continue;data=data.filter(x=>String(valueFor(x,key)).toLowerCase().includes(String(value).toLowerCase()))}if(state.sort){const key=state.sort;data.sort((a,b)=>String(valueFor(a,key)).localeCompare(String(valueFor(b,key)),undefined,{numeric:true,sensitivity:'base'})*(state.direction==='asc'?1:-1))}return data}
function renderCell(row,key){if(key==='sku')return `<span class="mm-cell-primary">${esc(row.sku||'—')}</span><span class="mm-cell-secondary">${esc(row.barcode||row.barcode_values||'No barcode')}</span>`;if(key==='medicine_name')return `<span class="mm-product-cell">${row.has_front_image?`<img class="mm-product-thumb" src="/api/v1/pharmacy/medicines/${Number(row.id)}/images/FRONT" alt="" loading="lazy" onerror="this.hidden=true">`:row.product_image_url?`<img class="mm-product-thumb" src="${esc(row.product_image_url)}" alt="" loading="lazy" onerror="this.hidden=true">`:''}<span class="mm-product-copy"><strong>${esc(row.medicine_name||'—')}</strong><span class="mm-cell-secondary mm-description" title="${esc(row.description||'')}">${esc(row.description||'')}</span></span></span>`;if(key==='active')return `<span class="mm-status ${row.active===false?'is-inactive':'is-active'}">${row.active===false?'Inactive':'Active'}</span>`;if(key==='gst_rate')return `${esc(row.gst_rate??0)}%`;const cell=displayValue(row,key);return esc(cell===null||cell===undefined||cell===''?'—':cell)}
function renderHeader(){const g=gridTemplate();return `<div class="mm-grid mm-grid-header" style="grid-template-columns:${g}">${visibleColumns().map(([key,label,tip])=>key==='__actions'?`<div class="mm-column-heading"><span>${label}</span></div>`:`<div class="mm-column-heading"><span class="mm-column-label" title="${esc(tip)}">${esc(label)}</span><button type="button" class="mm-filter-trigger ${state.filters[key]?'is-active':''}" data-filter="${key}" aria-label="Filter ${esc(label)}" title="Filter ${esc(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg></button><button type="button" class="mm-sort" data-sort="${key}" aria-label="Sort ${esc(label)}" title="Sort by ${esc(label)}">${state.sort===key?(state.direction==='asc'?'↑':'↓'):'↕'}</button></div>`).join('')}</div>`}
function renderBody(data){const g=gridTemplate();if(!data.length)return '<div class="mm-empty"><strong>No products found</strong><span>Try another search or adjust the selected column filters.</span></div>';const actual=data.map(row=>`<div class="mm-grid mm-grid-row" style="grid-template-columns:${g}">${visibleColumns().map(([key])=>key==='__actions'?`<div class="mm-cell mm-actions-cell"><button type="button" class="mm-edit" data-product-id="${Number(row.id)}" title="View or edit ${esc(row.medicine_name||'product')}">View / Edit</button></div>`:`<div class="mm-cell" title="${esc(valueFor(row,key))}">${renderCell(row,key)}</div>`).join('')}</div>`).join('');const blanks=Array.from({length:Math.max(0,state.size-data.length)},()=>`<div class="mm-grid mm-grid-row mm-empty-fill" aria-hidden="true" style="grid-template-columns:${g}">${visibleColumns().map(()=>'<div class="mm-cell"></div>').join('')}</div>`).join('');return actual+blanks}
function render(){const data=getFilteredRows(),pages=Math.max(1,Math.ceil(data.length/state.size));state.page=Math.min(state.page,pages-1);const pageRows=data.slice(state.page*state.size,(state.page+1)*state.size);const from=data.length?state.page*state.size+1:0,to=Math.min((state.page+1)*state.size,data.length);
 app.innerHTML=`<main class="mm-page"><section class="mm-heading"><div class="mm-heading-copy"><h1>Medicine &amp; Product Master</h1></div><div class="mm-heading-actions"><button type="button" class="mm-primary" id="mmBulkRegister">⇧ Batch Register</button><button type="button" class="mm-primary" id="mmAddProduct">＋ Add product</button></div></section><section class="mm-card"><div class="mm-list-head"><div class="mm-list-title"><b>Product Catalogue</b><small>(Total ${data.length.toLocaleString()} records)</small></div><div class="mm-toolbar"><label class="mm-search"><span aria-hidden="true">⌕</span><input id="mmSearch" type="search" value="${esc(state.query)}" placeholder="Search product, generic name, brand, manufacturer, SKU or barcode" autocomplete="off" aria-label="Search products"></label><button type="button" class="mm-secondary" id="mmSearchButton">Search</button><button type="button" class="mm-secondary" id="mmClearSearch">Clear</button><button type="button" class="mm-secondary" id="mmClearFilters">Clear filters</button><button type="button" class="mm-secondary" id="mmColumnsButton" aria-expanded="${state.columnsMenuOpen?'true':'false'}">⚙ Columns</button><div class="mm-columns-menu" id="mmColumnsMenu" ${state.columnsMenuOpen?'':'hidden'}>${columns.map(([key,label])=>`<label><input type="checkbox" data-column-visible="${key}" ${state.hidden[key]?'':'checked'}> ${esc(label)}</label>`).join('')}</div></div></div><section class="mm-table-area"><div class="mm-table-scroll"><div class="mm-table-head" id="mmTableHead">${renderHeader()}</div><div class="mm-table-body" id="mmTableBody">${renderBody(pageRows)}</div></div></section><footer class="mm-pager"><span>Showing ${from}–${to} of ${data.length.toLocaleString()} products</span><div class="mm-pager-controls"><div class="mm-page-buttons"><button type="button" id="mmPrev" ${state.page===0?'disabled':''} aria-label="Previous page">‹</button><span>Page ${state.page+1} of ${pages}</span><button type="button" id="mmNext" ${state.page>=pages-1?'disabled':''} aria-label="Next page">›</button></div><label class="mm-page-size">Rows <select id="mmPageSize" aria-label="Rows per page"><option value="10" ${state.size===10?'selected':''}>10</option><option value="15" ${state.size===15?'selected':''}>15</option><option value="20" ${state.size===20?'selected':''}>20</option></select></label></div></footer></section></main>`;
 bindEvents();fitRows();
}
function bindEvents(){document.getElementById('mmAddProduct').onclick=()=>window.DLMApplicationRouter.openProductEditor(null);document.getElementById('mmBulkRegister').onclick=()=>window.DLMMedicineBulk.open();const search=document.getElementById('mmSearch');const applySearch=()=>{state.query=search.value.trim();state.page=0;render()};document.getElementById('mmSearchButton').onclick=applySearch;search.onkeydown=e=>{if(e.key==='Enter')applySearch()};document.getElementById('mmClearSearch').onclick=()=>{state.query='';state.page=0;render()};document.getElementById('mmClearFilters').onclick=()=>{state.filters={};state.draftFilters={};state.activeFilter=null;state.page=0;render()};document.getElementById('mmPrev').onclick=()=>{state.page--;render()};document.getElementById('mmNext').onclick=()=>{state.page++;render()};document.getElementById('mmPageSize').onchange=e=>{state.size=[10,15,20].includes(Number(e.target.value))?Number(e.target.value):10;state.page=0;render()};document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{const key=b.dataset.sort;state.direction=state.sort===key&&state.direction==='asc'?'desc':'asc';state.sort=key;render()});document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>openFilter(b.dataset.filter));document.querySelectorAll('[data-product-id]').forEach(b=>b.onclick=()=>{const row=rows.find(x=>Number(x.id)===Number(b.dataset.productId));if(row)window.DLMApplicationRouter.openProductEditor(row)});const cb=document.getElementById('mmColumnsButton'),menu=document.getElementById('mmColumnsMenu');cb.onclick=()=>{state.columnsMenuOpen=!state.columnsMenuOpen;render()};menu.querySelectorAll('[data-column-visible]').forEach(ch=>ch.onchange=()=>{const key=ch.dataset.columnVisible;state.hidden[key]=!ch.checked;if(visibleColumns().length===1&&!ch.checked){state.hidden[key]=false;notify('At least one product column must remain visible.',true)}render()});}
function openFilter(key){document.querySelector('.mm-filter-panel')?.remove();state.activeFilter=key;const col=columns.find(c=>c[0]===key);if(!col)return;const trigger=document.querySelector(`[data-filter="${key}"]`);const panel=document.createElement('section');panel.className='mm-filter-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label',`Filter ${col[1]}`);panel.innerHTML=`<div class="mm-filter-title"><b>Filter ${esc(col[1])}</b><button type="button" class="mm-filter-close" aria-label="Close filter">×</button></div><input class="mm-filter-input" value="${esc(state.filters[key]||'')}" placeholder="Search ${esc(col[1])}…" aria-label="Filter ${esc(col[1])}"><div class="mm-filter-actions"><button type="button" class="mm-filter-clear">Clear</button><button type="button" class="mm-filter-apply">Apply</button></div>`;document.getElementById('mmTableHead').append(panel);const input=panel.querySelector('input');input.focus();panel.querySelector('.mm-filter-close').onclick=()=>{state.activeFilter=null;panel.remove()};panel.querySelector('.mm-filter-clear').onclick=()=>{delete state.filters[key];state.page=0;render()};panel.querySelector('.mm-filter-apply').onclick=()=>{state.filters[key]=input.value.trim();state.page=0;state.activeFilter=null;render()};input.onkeydown=e=>{if(e.key==='Enter')panel.querySelector('.mm-filter-apply').click();if(e.key==='Escape')panel.remove()};if(trigger){const h=document.getElementById('mmTableHead').getBoundingClientRect(),r=trigger.getBoundingClientRect();panel.style.left=`${Math.max(4,Math.min(r.left-h.left,h.width-250))}px`}}
function fitRows(){
 const body=app.querySelector('.mm-table-body');
 if(!body)return;
 const rowNodes=[...body.querySelectorAll('.mm-grid-row')];
 const pageSize=[10,15,20].includes(state.size)?state.size:10;
 const available=body.clientHeight;
 if(available<=0)return;
 const target=available/pageSize;
 const rowHeight=`${target}px`;
 body.classList.add('mm-page-fit');
 body.classList.remove('mm-records-scroll');
 body.style.setProperty('--mm-fit-row-height',rowHeight);
 rowNodes.forEach(row=>{
  row.style.height=rowHeight;
  row.style.minHeight=rowHeight;
  row.style.maxHeight=rowHeight;
  row.style.flex=`0 0 ${rowHeight}`;
  row.classList.toggle('mm-fit-compact',target<29);
 });
}
let resizeObserver=null;const handleResize=()=>requestAnimationFrame(fitRows);function observeLayout(){if(resizeObserver)resizeObserver.disconnect();if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(handleResize);const page=app.querySelector('.mm-page'),card=app.querySelector('.mm-card'),body=app.querySelector('.mm-table-body');if(page)resizeObserver.observe(page);if(card)resizeObserver.observe(card);if(body)resizeObserver.observe(body)}window.removeEventListener('resize',handleResize);window.addEventListener('resize',handleResize,{passive:true})}
async function openLanding(){try{rows=(await request('/medicines?includeInactive=true')).map(normalizeMedicineRow);render();observeLayout()}catch(error){notify(error.message,true);app.innerHTML='<main class="mm-page"><div class="mm-empty">Unable to load the product catalogue.</div></main>'}}
window.DLMMedicineMaster=Object.freeze({openLanding});
})();
