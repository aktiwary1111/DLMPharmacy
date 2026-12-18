(()=>{'use strict';
const API='/api/v1/pharmacy/medicine-bulk',app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLUMNS=[
['sku','SKU / Product Code (Auto-generated)'],['medicineName','Product Name'],['genericName','Generic Name'],['brandName','Brand Name'],['manufacturer','Manufacturer'],['marketer','Marketer'],['productCategory','Product Category'],['productType','Product Type'],['categoryId','Product Class ID'],['therapeuticCategory','Therapeutic Category'],['dosageForm','Dosage Form'],['strength','Strength'],['concentration','Concentration'],['routeOfAdministration','Route of Administration'],['dosageFormDetails','Dosage Form Details'],['activeIngredientDetails','Active Ingredients / Composition'],['packSize','Pack Description'],['packagingType','Packaging Type'],['packQuantity','Pack Quantity'],['packQuantityUnit','Pack Quantity Unit'],['purchaseUnit','Purchase Unit'],['baseStockUnit','Base Stock Unit'],['unitsPerPurchasePack','Units per Purchase Pack'],['productWeightage','Product Weightage'],['productWeightageUnit','Weightage Unit'],['canSellLoose','Allow Loose Sale'],['barcode','Barcode'],['hsnCode','HSN Code'],['gstRate','GST Rate'],['gstType','GST Treatment'],['drugSchedule','Drug Schedule'],['prescriptionRequired','Prescription Required'],['controlledMedicine','Controlled Medicine'],['drugLicenseDetails','Drug Licence Details'],['dpcoPriceControlled','DPCO Price Controlled'],['priceControlReference','Price Control Reference'],['priceControlEffectiveDate','Price Control Effective Date'],['reorderLevel','Minimum Stock Level'],['maximumStockLevel','Maximum Stock Level'],['reorderQuantity','Reorder Quantity'],['preferredSupplierId','Preferred Supplier ID'],['defaultLocationCode','Default Rack / Shelf Location'],['storageCondition','Storage Condition'],['coldChainRequired','Cold-chain Required'],['defaultSellingPrice','Default Selling Price'],['defaultDiscountPct','Default Discount (%)'],['material','Material'],['productSize','Size / Model'],['capacity','Capacity'],['volume','Volume'],['sterile','Sterile'],['warranty','Warranty'],['description','Product Description'],['notes','Internal Notes'],['active','Active'],['ingredientsJson','Ingredients JSON'],['identifiersJson','Product Identifiers JSON'],['frontImageDataUrl','Front Image Data URL'],['frontImageName','Front Image File Name'],['backImageDataUrl','Back Image Data URL'],['backImageName','Back Image File Name'],['productImagesJson','Product Image Gallery JSON']
];
const REQUIRED=new Set(['medicineName','productCategory','productType','packSize','baseStockUnit']);
let file=null,preview=null,visible=new Set(COLUMNS.map(c=>c[0])),query='';
const toast=(m,bad=false)=>{const h=document.getElementById('toast');if(h){h.textContent=m;h.className=bad?'show bad':'show'}};
async function call(path,body){const r=await fetch(API+path,{method:'POST',body,credentials:'same-origin'});const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch{}if(!r.ok)throw Error(d.detail||d.message||t||'Request failed');return d}
function parseCsv(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell='';}else if(ch==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=ch;}
 if(cell.length||row.length){row.push(cell.replace(/\\r$/,''));rows.push(row);}return rows;
}
function open(){
 file=null;preview=null;query='';
 app.innerHTML='<main class="mb-page"><header class="mb-heading"><h1>Batch Register Medicines</h1><button id="mbBack" class="mb-secondary" type="button">← Back to Medicine Master</button></header><section class="mb-workspace"><div class="mb-steps" aria-label="Batch registration steps"><span class="mb-step mb-step-active"><b>1</b> Upload Workbook</span><i></i><span class="mb-step"><b>2</b> Preview &amp; Validate</span><i></i><span class="mb-step"><b>3</b> Register Products</span></div><div class="mb-upload-row"><label class="mb-file-label">Excel Workbook <input id="mbFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><span class="mb-limit">.xlsx · Max 5 MB</span><a class="mb-button mb-primary" href="'+API+'/template">↓ Download Template</a><button id="mbPreview" class="mb-button mb-primary" type="button" disabled>Preview &amp; Validate</button></div><div id="mbResults" class="mb-results" aria-live="polite"></div></section><footer class="mb-footer"><span id="mbFooterNote">Choose an .xlsx workbook, then select Preview &amp; Validate.</span><div class="mb-footer-actions"><button id="mbCancel" class="mb-secondary" type="button">Cancel</button><button id="mbImport" class="mb-button mb-primary" type="button" disabled>Create / Register Batch Products</button></div></footer></main>;
 document.getElementById('mbBack').onclick=()=>window.DLMMedicineMaster.openLanding();
 document.getElementById('mbCancel').onclick=()=>window.DLMMedicineMaster.openLanding();
 const pick=document.getElementById('mbFile'),prev=document.getElementById('mbPreview');
 pick.onchange=()=>{file=pick.files[0]||null;preview=null;document.getElementById('mbResults').innerHTML='';document.getElementById('mbImport').disabled=true;document.getElementById('mbFooterNote').textContent='Choose an .xlsx workbook, then select Preview & Validate.';if(file&&(!file.name.toLowerCase().endsWith('.xlsx')||file.size>5*1024*1024)){toast(!file.name.toLowerCase().endsWith('.xlsx')?'Select an .xlsx workbook.':'Workbook must be 5 MB or smaller.',true);pick.value='';file=null;}prev.disabled=!file;};
 prev.onclick=async()=>{if(!file)return;prev.disabled=true;prev.textContent='Validating…';const b=new FormData();b.append('file',file);try{preview=await call('/preview',b);renderPreview()}catch(e){toast(e.message,true)}finally{prev.disabled=!file;prev.textContent='Preview & Validate'}};
 document.getElementById('mbImport').onclick=importRows;
}
function issueKeys(row){
 const map=new Set();
 (row.errors||[]).forEach(e=>{
  const s=String(e);
  if(s.includes('Duplicate product name')||s.includes('matching product already exists'))map.add('medicineName');
  if(s.startsWith('ingredientsJson'))map.add('ingredientsJson');
  if(s.startsWith('identifiersJson'))map.add('identifiersJson');
  const m=s.match(/^([A-Za-z][A-Za-z0-9]*)\s+(?:is required|must be numeric|cannot be negative|must use|must be a valid)/);
  if(m)map.add(m[1]);
 });
 return map;
}
function renderPreview(){
 const host=document.getElementById('mbResults'),rows=preview.rows||[];const steps=document.querySelectorAll('.mb-step');steps.forEach((s,i)=>{s.classList.toggle('mb-step-active',i===1||(i===2&&preview.invalidRows===0&&rows.length>0));});
 document.getElementById('mbFooterNote').textContent=preview.invalidRows?'Correct the highlighted Excel cells and upload the corrected workbook to validate again.':'All rows passed validation and are ready to register.';
 document.getElementById('mbImport').disabled=!rows.length||preview.invalidRows>0||preview.validRows!==preview.totalRows;
 host.innerHTML='<div class="mb-table-toolbar"><div class="mb-summary">Excel Validation Preview <small>'+preview.totalRows+' records · '+preview.validRows+' valid · '+preview.invalidRows+' need correction</small></div><div class="mb-table-tools"><input id="mbSearch" class="mb-search" type="search" placeholder="Search product, generic name, brand, manufacturer…"><button id="mbClear" class="mb-secondary" type="button">Clear</button><button id="mbColumnsButton" class="mb-secondary" type="button">⚙ Columns</button><div id="mbColumns" class="mb-columns" hidden>'+COLUMNS.map(([k,l])=>'<label><input type="checkbox" data-col="'+k+'" '+(visible.has(k)?'checked':'')+'> '+esc(l)+'</label>').join('')+'</div></div></div><div class="mb-table-scroll"><table class="mb-table"><thead><tr><th class="mb-row-number">Excel Row</th>'+COLUMNS.map(([k,l])=>'<th data-col="'+k+'">'+esc(l)+(REQUIRED.has(k)?' *':'')+'</th>').join('')+'<th class="mb-status-col">Validation</th><th class="mb-issues-col">Validation Issues</th></tr></thead><tbody>'+rows.map(row=>{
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
 if(!file||!preview||!preview.totalRows||preview.invalidRows>0||preview.validRows!==preview.totalRows)return;
 const btn=document.getElementById('mbImport');btn.disabled=true;btn.textContent='Registering…';
 const b=new FormData();b.append('file',file);
 try{const result=await call('/import',b);toast(result.message||'Medicines registered successfully.');window.DLMMedicineMaster.openLanding()}
 catch(e){toast(e.message,true);btn.disabled=false;btn.textContent='Create / Register Batch Products'}
}
window.DLMMedicineBulk={open};
})();