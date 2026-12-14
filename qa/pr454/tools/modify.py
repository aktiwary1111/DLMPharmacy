from pathlib import Path
base=Path('/mnt/data/pr454_impl/source')
# Opening Stock JS: replace only osForm renderer; preserve all data/API behaviour.
p=base/'frontend/OpeningStock/OpeningStock.js'; s=p.read_text()
start=s.index('function osForm(ms){')
end=s.index('\nfunction showPostConfirmation',start)
new=r'''function osForm(ms){
 let lines=[{}];
 const draw=()=>{
  app.querySelector('#osLines').innerHTML=lines.map((x,i)=>`<div class="os-batch-row" data-i="${i}">
   <label class="os-field os-product-field"><span>Product <b>*</b></span><select data-k="medicineId" required><option value="">Select product</option>${ms.map(m=>`<option value="${m.id}" ${String(m.id)===String(x.medicineId||'')?'selected':''}>${esc(m.medicine_name)} · ${esc(m.sku)}</option>`).join('')}</select></label>
   ${[['batchNumber','Batch No.','text'],['expiryDate','Expiry','date'],['quantity','Quantity','number'],['purchaseRate','Purchase Rate','number'],['mrp','MRP','number'],['rackShelf','Rack / Shelf','text']].map(([k,l,t])=>`<label class="os-field"><span>${l}${['batchNumber','expiryDate','quantity'].includes(k)?' <b>*</b>':''}</span><input data-k="${k}" type="${t}" value="${esc(x[k]||'')}" ${t==='number'?'min="0" step="0.001"':''} ${['batchNumber','expiryDate','quantity'].includes(k)?'required':''}></label>`).join('')}
   <button type="button" class="os-remove-batch" data-del="${i}" aria-label="Remove batch ${i+1}" title="Remove batch">×</button>
  </div>`).join('');
  app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{lines.splice(+b.dataset.del,1);if(!lines.length)lines.push({});draw()});
  app.querySelectorAll('[data-k]').forEach(el=>{el.oninput=el.onchange=()=>lines[+el.closest('[data-i]').dataset.i][el.dataset.k]=el.value});
 };
 app.innerHTML=`<div class="pharmacy-module-page pharmacy-opening-stock os-form-page">
  <header class="os-form-header"><div class="os-form-title"><h1>New Opening Stock</h1></div><button class="os-back-action" id="back" type="button">← Back</button></header>
  <main class="os-form-main">
   <section class="os-form-section">
    <div class="os-section-heading"><span class="os-section-icon">▤</span><h2>Opening Information</h2></div>
    <div class="os-opening-fields">
     <label class="os-field"><span>Opening Date <b>*</b></span><input id="osDate" type="date" required value="${new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)}"></label>
     <label class="os-field"><span>Remarks</span><input id="osNotes" type="text" maxlength="500" placeholder="Enter remarks (optional)"></label>
    </div>
   </section>
   <section class="os-form-section os-batch-section">
    <div class="os-section-heading"><span class="os-section-icon">▦</span><h2>Batch Details</h2><button class="os-add-batch" id="add" type="button">＋ Add Batch</button></div>
    <div class="os-batch-list" id="osLines"></div>
   </section>
  </main>
  <footer class="os-form-actions"><span class="os-form-message" aria-live="polite"></span><button class="os-save-action" id="save" type="button">Save Draft</button></footer>
 </div>`;
 document.getElementById('back').onclick=opening;
 document.getElementById('add').onclick=()=>{lines.push({});draw()};
 draw();
 document.getElementById('save').onclick=async()=>{try{
  if(!document.getElementById('osDate').value)throw Error('Select an opening date.');
  if(lines.some(x=>!x.medicineId||!x.batchNumber||!x.expiryDate||!(Number(x.quantity)>0)))throw Error('Complete product, batch, expiry and positive quantity for every line.');
  let e=await api('/opening-stock',{method:'POST',body:JSON.stringify({openingDate:document.getElementById('osDate').value,notes:document.getElementById('osNotes').value,lines:lines.map(x=>({...x,medicineId:+x.medicineId,quantity:+x.quantity,purchaseRate:+(x.purchaseRate||0),mrp:+(x.mrp||0)}))})});osDetail(e.id,true)
 }catch(e){err(e)}}
}'''
s=s[:start]+new+s[end:];p.write_text(s)
# Blocked Stock JS: replace blockForm renderer; keep API payload and validation unchanged.
p=base/'frontend/BlockedStock/BlockedStock.js';s=p.read_text()
start=s.index('function blockForm(bs){')
end=s.index('\nwindow.DLMBlockedStock',start)
new=r'''function blockForm(bs){
 app.innerHTML=`<div class="pharmacy-module-page pharmacy-blocked-stock bs-form-page">
  <header class="bs-form-header"><div class="bs-form-title"><h1>Block Stock</h1></div><button class="bs-back-action" id="back" type="button">← Back</button></header>
  <main class="bs-form-main">
   <section class="bs-form-section">
    <div class="bs-section-heading"><span class="bs-section-icon">▦</span><h2>Block Details</h2></div>
    <div class="bs-fields-grid">
     <label class="bs-field bs-batch-field"><span>Product / Batch <b>*</b></span><select id="batch" required><option value="">Select batch</option>${bs.map(x=>`<option value="${x.batch_id}">${esc(x.medicine_name)} · ${esc(x.batch_number)} · Saleable ${x.saleable_quantity}</option>`).join('')}</select></label>
     <label class="bs-field"><span>Quantity <b>*</b></span><input id="qty" type="number" min="0.001" step="0.001" required></label>
     <label class="bs-field"><span>Reason <b>*</b></span><select id="reason" required><option value="">Select reason</option>${['Quality Hold','Customer Return Inspection','Regulatory Recall','Damaged Packaging','Temperature Excursion','Suspected Counterfeit','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label>
     <label class="bs-field bs-remarks-field"><span>Remarks</span><textarea id="remarks" rows="3" maxlength="1000" placeholder="Enter remarks (optional)"></textarea></label>
    </div>
   </section>
  </main>
  <footer class="bs-form-actions"><span class="bs-form-message" aria-live="polite"></span><button class="bs-confirm-action" id="saveBlock" type="button">Confirm Block</button></footer>
 </div>`;
 document.getElementById('back').onclick=blocked;
 document.getElementById('saveBlock').onclick=async()=>{try{let batchId=+document.getElementById('batch').value,quantity=+document.getElementById('qty').value,reason=document.getElementById('reason').value;if(!batchId||!(quantity>0)||!reason)throw Error('Select batch, reason and positive quantity.');await api('/blocked-stock',{method:'POST',body:JSON.stringify({batchId,quantity,reason,remarks:document.getElementById('remarks').value})});blocked()}catch(e){err(e)}}
}'''
s=s[:start]+new+s[end:];p.write_text(s)
# CSS: replace old form-only tail with page-owned CSS, retaining modal styles.
p=base/'frontend/OpeningStock/OpeningStock.css';s=p.read_text()
start=s.index('/* Form-only styling remains local to the Opening Stock page. */')
modal=s[s.index('.io-modal-backdrop',start):]
# keep modal rules and add page-owned form styles
styles=r'''/* Opening Stock form — independent page-owned styling aligned to Register Doctor/Customer. */
#app .os-form-page{box-sizing:border-box;width:100%;height:100%;min-height:0;display:flex;flex-direction:column;padding:0 var(--dlm-page-inset,12px);overflow:auto;background:#fff;color:#203f66}
#app .os-form-page .os-form-header{height:var(--dlm-page-header,38px);min-height:var(--dlm-page-header,38px);max-height:var(--dlm-page-header,38px);display:flex;align-items:center;justify-content:space-between;gap:8px;padding:3px 8px;box-sizing:border-box;border-bottom:1px solid #e1e8f0;background:transparent}
#app .os-form-page .os-form-title{min-width:0;display:flex;align-items:center}
#app .os-form-page .os-form-title h1{margin:0;color:#20364f;font-size:16px;line-height:1.05;font-weight:800;white-space:nowrap}
#app .os-form-page .os-back-action{height:var(--dlm-action-button,24px);min-height:var(--dlm-action-button,24px);padding:0 10px;border:1px solid #0b877b;border-radius:7px;background:#0b877b;color:#fff;font-size:9px;font-weight:800;cursor:pointer;white-space:nowrap}
#app .os-form-page .os-form-main{width:100%;min-width:0;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px 0;box-sizing:border-box;overflow:visible}
#app .os-form-page .os-form-section{width:100%;min-width:0;border:1px solid #dbe5ef;border-radius:10px;background:#fff;box-shadow:0 3px 12px rgba(34,58,85,.045);overflow:visible;box-sizing:border-box}
#app .os-form-page .os-section-heading{height:30px;min-height:30px;display:flex;align-items:center;gap:7px;padding:3px 9px;box-sizing:border-box;background:#f5f8fc;border-bottom:1px solid #dce6ef;border-radius:10px 10px 0 0}
#app .os-form-page .os-section-heading h2{margin:0;color:#0b6f67;font-size:10px;line-height:1.1;font-weight:900;letter-spacing:.01em}
#app .os-form-page .os-section-icon{width:24px;height:24px;min-width:24px;min-height:24px;display:grid;place-items:center;border-radius:7px;background:#0b877b;color:#fff;font-size:12px;font-weight:900;line-height:1}
#app .os-form-page .os-field{display:flex;flex-direction:column;gap:3px;min-width:0;color:#526a80}
#app .os-form-page .os-field>span{display:block;margin:0;color:#526a80;font-size:10px;line-height:1.05;font-weight:850}
#app .os-form-page .os-field b{color:#c44b4b;font-weight:800}
#app .os-form-page .os-field input,#app .os-form-page .os-field select{width:100%;height:var(--dlm-control-height,28px);min-height:var(--dlm-control-height,28px);max-height:var(--dlm-control-height,28px);box-sizing:border-box;border:1px solid #cfdbe7;border-radius:6px;background:#fff;color:#29445f;padding:0 8px;font-size:10px;outline:none}
#app .os-form-page .os-field input:focus,#app .os-form-page .os-field select:focus{border-color:#6ecbc3;box-shadow:0 0 0 2px rgba(11,135,123,.08);outline:none}
#app .os-form-page .os-opening-fields{display:grid;grid-template-columns:minmax(180px,.8fr) minmax(240px,1.6fr);gap:8px;padding:8px 10px}
#app .os-form-page .os-section-heading .os-add-batch{margin-left:auto;height:24px;min-height:24px;padding:0 10px;border:1px solid #cfdbe7;border-radius:6px;background:#fff;color:#173d68;font-size:9px;font-weight:800;cursor:pointer}
#app .os-form-page .os-section-heading .os-add-batch:hover{border-color:#0b877b;color:#0b6f67;background:#f4fbfa}
#app .os-form-page .os-batch-list{display:grid;gap:6px;padding:8px 10px}
#app .os-form-page .os-batch-row{display:grid;grid-template-columns:1.5fr .9fr 1fr .8fr .9fr .8fr .9fr 26px;gap:8px;align-items:end;padding:8px;border:1px solid #dbe5ef;border-radius:8px;background:#fff;box-shadow:0 2px 6px rgba(34,58,85,.035)}
#app .os-form-page .os-remove-batch{width:26px;height:var(--dlm-control-height,28px);min-height:var(--dlm-control-height,28px);border:1px solid #e9c7c5;border-radius:6px;background:#fff6f5;color:#b33b3b;font-size:15px;font-weight:800;cursor:pointer}
#app .os-form-page .os-remove-batch:hover{background:#ffeded;border-color:#d99b97}
#app .os-form-page .os-form-actions{width:100%;min-width:0;min-height:var(--dlm-action,28px);height:var(--dlm-action,28px);display:flex;align-items:center;justify-content:flex-end;gap:7px;margin-top:auto;padding:0 4px;border-top:1px solid #e1e8f0;box-sizing:border-box;background:#fff}
#app .os-form-page .os-save-action{height:var(--dlm-action-button,24px);min-height:var(--dlm-action-button,24px);padding:0 14px;border:1px solid #0b877b;border-radius:7px;background:#0b877b;color:#fff;font-size:10px;font-weight:850;cursor:pointer}
#app .os-form-page .os-save-action:hover{background:#08766d;border-color:#08766d}
#app .os-form-page .os-form-message{flex:1 1 auto;min-width:0;font-size:8px;color:#b33b3b}
@media(max-width:1000px){#app .os-form-page .os-batch-row{grid-template-columns:repeat(4,minmax(0,1fr))}#app .os-form-page .os-remove-batch{grid-column:4;justify-self:end}}
@media(max-width:640px){#app .os-form-page .os-opening-fields{grid-template-columns:1fr}#app .os-form-page .os-batch-row{grid-template-columns:repeat(2,minmax(0,1fr))}#app .os-form-page .os-remove-batch{grid-column:2;justify-self:end}}
'''
p.write_text(s[:start]+styles+modal)
# Blocked CSS: replace block/release form styling tail with page-owned styles and keep modal rules separately scoped.
p=base/'frontend/BlockedStock/BlockedStock.css';s=p.read_text()
start=s.index('/* Block / release / disposal form styling retained from the page-owned workflow. */')
# preserve modal styles from .io-modal-backdrop onwards
modal=s[s.index('.io-modal-backdrop',start):]
styles=r'''/* Block Stock form — independent page-owned styling aligned to Register Doctor/Customer. */
#app .bs-form-page{box-sizing:border-box;width:100%;height:100%;min-height:0;display:flex;flex-direction:column;padding:0 var(--dlm-page-inset,12px);overflow:auto;background:#fff;color:#203f66}
#app .bs-form-page .bs-form-header{height:var(--dlm-page-header,38px);min-height:var(--dlm-page-header,38px);max-height:var(--dlm-page-header,38px);display:flex;align-items:center;justify-content:space-between;gap:8px;padding:3px 8px;box-sizing:border-box;border-bottom:1px solid #e1e8f0;background:transparent}
#app .bs-form-page .bs-form-title{min-width:0;display:flex;align-items:center}
#app .bs-form-page .bs-form-title h1{margin:0;color:#20364f;font-size:16px;line-height:1.05;font-weight:800;white-space:nowrap}
#app .bs-form-page .bs-back-action{height:var(--dlm-action-button,24px);min-height:var(--dlm-action-button,24px);padding:0 10px;border:1px solid #0b877b;border-radius:7px;background:#0b877b;color:#fff;font-size:9px;font-weight:800;cursor:pointer;white-space:nowrap}
#app .bs-form-page .bs-form-main{width:100%;min-width:0;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px 0;box-sizing:border-box;overflow:visible}
#app .bs-form-page .bs-form-section{width:100%;min-width:0;border:1px solid #dbe5ef;border-radius:10px;background:#fff;box-shadow:0 3px 12px rgba(34,58,85,.045);overflow:visible;box-sizing:border-box}
#app .bs-form-page .bs-section-heading{height:30px;min-height:30px;display:flex;align-items:center;gap:7px;padding:3px 9px;box-sizing:border-box;background:#f5f8fc;border-bottom:1px solid #dce6ef;border-radius:10px 10px 0 0}
#app .bs-form-page .bs-section-heading h2{margin:0;color:#0b6f67;font-size:10px;line-height:1.1;font-weight:900;letter-spacing:.01em}
#app .bs-form-page .bs-section-icon{width:24px;height:24px;min-width:24px;min-height:24px;display:grid;place-items:center;border-radius:7px;background:#0b877b;color:#fff;font-size:12px;font-weight:900;line-height:1}
#app .bs-form-page .bs-fields-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(150px,1fr);gap:8px;padding:8px 10px}
#app .bs-form-page .bs-field{display:flex;flex-direction:column;gap:3px;min-width:0;color:#526a80}
#app .bs-form-page .bs-field>span{display:block;margin:0;color:#526a80;font-size:10px;line-height:1.05;font-weight:850}
#app .bs-form-page .bs-field b{color:#c44b4b;font-weight:800}
#app .bs-form-page .bs-field input,#app .bs-form-page .bs-field select,#app .bs-form-page .bs-field textarea{width:100%;min-width:0;box-sizing:border-box;border:1px solid #cfdbe7;border-radius:6px;background:#fff;color:#29445f;padding:0 8px;font-size:10px;outline:none}
#app .bs-form-page .bs-field input,#app .bs-form-page .bs-field select{height:var(--dlm-control-height,28px);min-height:var(--dlm-control-height,28px);max-height:var(--dlm-control-height,28px)}
#app .bs-form-page .bs-field textarea{height:54px;min-height:54px;max-height:54px;resize:vertical;padding:6px 8px}
#app .bs-form-page .bs-field input:focus,#app .bs-form-page .bs-field select:focus,#app .bs-form-page .bs-field textarea:focus{border-color:#6ecbc3;box-shadow:0 0 0 2px rgba(11,135,123,.08);outline:none}
#app .bs-form-page .bs-remarks-field{grid-column:2;grid-row:2}
#app .bs-form-page .bs-form-actions{width:100%;min-width:0;min-height:var(--dlm-action,28px);height:var(--dlm-action,28px);display:flex;align-items:center;justify-content:flex-end;gap:7px;margin-top:auto;padding:0 4px;border-top:1px solid #e1e8f0;box-sizing:border-box;background:#fff}
#app .bs-form-page .bs-confirm-action{height:var(--dlm-action-button,24px);min-height:var(--dlm-action-button,24px);padding:0 14px;border:1px solid #0b877b;border-radius:7px;background:#0b877b;color:#fff;font-size:10px;font-weight:850;cursor:pointer}
#app .bs-form-page .bs-confirm-action:hover{background:#08766d;border-color:#08766d}
#app .bs-form-page .bs-form-message{flex:1 1 auto;min-width:0;font-size:8px;color:#b33b3b}
@media(max-width:700px){#app .bs-form-page .bs-fields-grid{grid-template-columns:1fr}#app .bs-form-page .bs-remarks-field{grid-column:auto;grid-row:auto}}
'''
p.write_text(s[:start]+styles+modal)
# Mirror each page's own CSS and JS byte-for-byte into backend static resources.
for module in ['OpeningStock','BlockedStock']:
 for ext in ['js','css']:
  src=base/f'frontend/{module}/{module}.{ext}'
  dst=base/f'backend/src/main/resources/static/{module}/{module}.{ext}'
  dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(src.read_bytes())
