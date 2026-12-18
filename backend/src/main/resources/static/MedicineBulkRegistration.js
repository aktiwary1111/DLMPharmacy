(()=>{'use strict';
const API='/api/v1/pharmacy/medicine-bulk',app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLUMNS=[
['medicineName','Product Name'],['genericName','Generic Name'],['brandName','Brand Name'],['manufacturer','Manufacturer'],['marketer','Marketer'],['productCategory','Product Category'],['productType','Product Type'],['categoryId','Product Class ID'],['therapeuticCategory','Therapeutic Category'],['dosageForm','Dosage Form'],['strength','Strength'],['concentration','Concentration'],['routeOfAdministration','Route of Administration'],['dosageFormDetails','Dosage Form Details'],['activeIngredientDetails','Active Ingredients / Composition'],['packSize','Pack Description'],['packagingType','Packaging Type'],['packQuantity','Pack Quantity'],['packQuantityUnit','Pack Quantity Unit'],['purchaseUnit','Purchase Unit'],['baseStockUnit','Base Stock Unit'],['unitsPerPurchasePack','Units per Purchase Pack'],['canSellLoose','Allow Loose Sale'],['barcode','Barcode'],['hsnCode','HSN Code'],['gstRate','GST Rate'],['gstType','GST Treatment'],['drugSchedule','Drug Schedule'],['prescriptionRequired','Prescription Required'],['controlledMedicine','Controlled Medicine'],['drugLicenseDetails','Drug Licence Details'],['dpcoPriceControlled','DPCO Price Controlled'],['priceControlReference','Price Control Reference'],['priceControlEffectiveDate','Price Control Effective Date'],['reorderLevel','Minimum Stock Level'],['maximumStockLevel','Maximum Stock Level'],['reorderQuantity','Reorder Quantity'],['preferredSupplierId','Preferred Supplier ID'],['defaultLocationCode','Default Rack / Shelf Location'],['storageCondition','Storage Condition'],['coldChainRequired','Cold-chain Required'],['defaultSellingPrice','Default Selling Price'],['defaultDiscountPct','Default Discount (%)'],['material','Material'],['productSize','Size / Model'],['capacity','Capacity'],['volume','Volume'],['sterile','Sterile'],['warranty','Warranty'],['description','Product Description'],['notes','Internal Notes'],['active','Active']
];
const REQUIRED=new Set(['medicineName','productCategory','productType','packSize','baseStockUnit']);
let file=null,preview=null,visible=new Set(COLUMNS.map(c=>c[0])),query='';
const toast=(m,bad=false)=>{const h=document.getElementById('toast');if(h){h.textContent=m;h.className=bad?'show bad':'show'}};
async function call(path,body){const r=await fetch(API+path,{method:'POST',body,credentials:'same-origin'});const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch{}if(!r.ok)throw Error(d.detail||d.message||t||'Request failed');return d}
function parseCsv(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell='';}else if(ch==='\\n'){row.push(cell.replace(/\\r$/,''));rows.push(row);row=[];cell='';}else cell+=ch;}
 if(cell.length||row.length){row.push(cell.replace(/\\r$/,''));rows.push(row);}return rows;
}
async function loadCandidates(){
 const host=document.getElementById('mbResults');if(!host)return;
 try{
  const response=await fetch(API+'/candidates',{credentials:'same-origin'});if(!response.ok)throw Error('Candidate list is unavailable.');
  const parsed=parseCsv(await response.text());const header=parsed.shift()||[];const at=k=>header.indexOf(k);
  const items=parsed.filter(r=>r[at('candidate_code')]).map(r=>({code:r[at('candidate_code')],name:r[at('medicine_name')],category:r[at('product_category')],status:r[at('transcription_status')],approval:r[at('approval_status')],source:r[at('source_lines')]}));
  host.innerHTML='<div class="mb-candidate-heading"><strong>Catalogue candidates awaiting review</strong><span>'+items.length+' candidates · includes PAN 40 · review only</span><a href="'+API+'/candidates">Download source CSV</a></div><div class="mb-candidate-scroll"><table class="mb-candidate-table"><thead><tr><th>Candidate</th><th>Product name</th><th>Category</th><th>Transcription</th><th>Source line(s)</th><th>Approval</th></tr></thead><tbody>'+items.map(x=>'<tr><td>'+esc(x.code)+'</td><td>'+esc(x.name)+'</td><td>'+esc(x.category)+'</td><td>'+esc(x.status)+'</td><td>'+esc(x.source)+'</td><td>'+esc(x.approval)+'</td></tr>').join('')+'</tbody></table></div><p class="mb-candidate-note">These are not registered products. Unclear names remain pending verification; crossed-out entries are excluded. No stock, batches, purchases or balances are created.</p>';
 }catch(e){host.innerHTML='<div class="mb-empty"><strong>Candidate list could not be loaded</strong><span>'+esc(e.message)+'</span></div>';}
}
function open(){
 file=null;preview=null;query='';
 app.innerHTML='<main class="mb-page"><header class="mb-heading"><h1>Batch Register Medicines</h1><button id="mbBack" class="mb-secondary" type="button">← Back to Medicine Master</button></header><section class="mb-workspace"><div class="mb-upload-row"><label class="mb-file-label">Excel Workbook <input id="mbFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><span class="mb-limit">.xlsx · Max 5 MB</span><a class="mb-button mb-primary" href="'+API+'/template">↓ Download Template</a><button id="mbPreview" class="mb-button mb-primary" type="button" disabled>Preview &amp; Validate</button></div><div id="mbResults" class="mb-results" aria-live="polite"></div></section><footer class="mb-footer"><span id="mbFooterNote">Choose an .xlsx workbook, then select Preview & Validate.</span><div class="mb-footer-actions"><button id="mbCancel" class="mb-secondary" type="button">Cancel</button><button id="mbImport" class="mb-button mb-primary" type="button" disabled>Upload &amp; Register</button></div></footer></main>';
 document.getElementById('mbBack').onclick=()=>window.DLMMedicineMaster.openLanding();
 document.getElementById('mbCancel').onclick=()=>window.DLMMedicineMaster.openLanding();
 loadCandidates();
 const pick=document.getElementById('mbFile'),prev=document.getElementById('mbPreview');
 pick.onchange=()=>{file=pick.files[0]||null;preview=null;document.getElementById('mbResults').innerHTML='';document.getElementById('mbImport').disabled=true;document.getElementById('mbFooterNote').textContent='Choose an .xlsx workbook, then select Preview & Validate.';prev.disabled=!file;};
 prev.onclick=async()=>{if(!file)return;prev.disabled=true;prev.textContent='Validating…';const b=new FormData();b.append('file',file);try{preview=await call('/preview',b);renderPreview()}catch(e){toast(e.message,true)}finally{prev.disabled=!file;prev.textContent='Preview & Validate'}};
 document.getElementById('mbImport').onclick=importRows;
}
function issueKeys(row){
 const map=new Set();
 (row.errors||[]).forEach(e=>{
  const s=String(e);
  if(s.includes('Duplicate product name')||s.includes('matching product already exists'))map.add('medicineName');
  const m=s.match(/^([A-Za-z][A-Za-z0-9]*)\s+(?:is required|must be numeric|cannot be negative|must use)/);
  if(m)map.add(m[1]);
 });
 return map;
}
function renderPreview(){
 const host=document.getElementById('mbResults'),rows=preview.rows||[];
 document.getElementById('mbFooterNote').textContent=preview.invalidRows?'Correct the highlighted Excel cells and upload the corrected workbook to validate again.':'All rows passed validation and are ready to register.';
 document.getElementById('mbImport').disabled=!rows.length||preview.invalidRows>0;
 host.innerHTML='<div class="mb-import-result" role="status">'+esc(preview.message||'Validation preview complete. No products have been saved yet.')+'</div><div class="mb-table-toolbar"><div class="mb-summary">Excel Validation Preview <small>'+preview.totalRows+' records · '+preview.validRows+' valid · '+preview.invalidRows+' need correction</small></div><div class="mb-table-tools"><input id="mbSearch" class="mb-search" type="search" placeholder="Search product, generic name, brand, manufacturer…"><button id="mbClear" class="mb-secondary" type="button">Clear</button><button id="mbColumnsButton" class="mb-secondary" type="button">⚙ Columns</button><div id="mbColumns" class="mb-columns" hidden>'+COLUMNS.map(([k,l])=>'<label><input type="checkbox" data-col="'+k+'" '+(visible.has(k)?'checked':'')+'> '+esc(l)+'</label>').join('')+'</div></div></div><div class="mb-table-scroll"><table class="mb-table"><thead><tr><th class="mb-row-number">Excel Row</th>'+COLUMNS.map(([k,l])=>'<th data-col="'+k+'">'+esc(l)+(REQUIRED.has(k)?' *':'')+'</th>').join('')+'<th class="mb-status-col">Validation</th><th class="mb-issues-col">Validation Issues</th></tr></thead><tbody>'+rows.map(row=>{
 const bad=issueKeys(row);
 return '<tr><td class="mb-row-number">'+esc(row._row)+'</td>'+COLUMNS.map(([k])=>'<td data-col="'+k+'" class="'+(bad.has(k)?'mb-invalid':'')+'" title="'+esc(row[k]??'')+'">'+esc(row[k]??'')+'</td>').join('')+'<td class="'+(row.valid?'mb-valid':'mb-invalid-status')+'">'+(row.valid?'Valid':'Invalid')+'</td><td class="mb-issues">'+esc((row.errors||[]).join('; ')||'—')+'</td></tr>';
 }).join('')+'</tbody></table></div>';
 const search=document.getElementById('mbSearch');search.value=query;search.oninput=()=>{query=search.value.toLowerCase();host.querySelectorAll('tbody tr').forEach(tr=>tr.hidden=!tr.textContent.toLowerCase().includes(query))};
 document.getElementById('mbClear').onclick=()=>{query='';search.value='';host.querySelectorAll('tbody tr').forEach(tr=>tr.hidden=false)};
 const menu=document.getElementById('mbColumns');document.getElementById('mbColumnsButton').onclick=()=>{menu.hidden=!menu.hidden};
 menu.querySelectorAll('input[data-col]').forEach(cb=>cb.onchange=()=>{const k=cb.dataset.col;if(cb.checked)visible.add(k);else visible.delete(k);host.querySelectorAll('[data-col="'+k+'"]').forEach(el=>el.hidden=!cb.checked)});
 visible=new Set(COLUMNS.filter(([k])=>visible.has(k)).map(([k])=>k));
 host.querySelectorAll('[data-col]').forEach(el=>{if(!visible.has(el.dataset.col))el.hidden=true});
}
async function importRows(){
 if(!file||!preview||!preview.totalRows||preview.invalidRows>0)return;
 const btn=document.getElementById('mbImport');btn.disabled=true;btn.textContent='Registering…';
 const b=new FormData();b.append('file',file);
 try{const result=await call('/import',b);toast(result.message||'Medicines registered successfully.');window.DLMMedicineMaster.openLanding()}
 catch(e){toast(e.message,true);btn.disabled=false;btn.textContent='Retry Registration'}
}
window.DLMMedicineBulk={open};
})();