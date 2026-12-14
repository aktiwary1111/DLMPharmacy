/* DLM Pharmacy — Business Profile.
   Independent implementation cloned from Register Doctor's page structure and UI conventions.
   Business Profile retains its own fields, API contract, validation and persistence. */
(function(){
  'use strict';
  const root=document.getElementById('app');
  const endpoint='/api/v1/pharmacy/business-admin/business';
  let record={},successMessage='',mode='landing';

  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const value=(...values)=>values.find(item=>item!==undefined&&item!==null&&String(item).trim()!=='')??'';
  const display=item=>esc(value(item)||'—');
  const addressValue=()=>String(record.address_line1??record.registered_address??'').trim();
  const label=(text,required=false)=>`${esc(text)}${required?' <span class="req">*</span>':''}`;
  const field=(name,text,current='',type='text',placeholder='',required=false,extra='')=>
    `<div class="rdc-field patient-field ${extra}"><label for="bp-${name}">${label(text,required)}</label><input id="bp-${name}" name="${name}" type="${type}" value="${esc(current)}" placeholder="${esc(placeholder)}"${required?' required':''}></div>`;
  const select=(name,text,options,current='',required=false,extra='')=>
    `<div class="rdc-field patient-field ${extra}"><label for="bp-${name}">${label(text,required)}</label><select id="bp-${name}" name="${name}"${required?' required':''}>${options.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(current??'')?' selected':''}>${esc(t)}</option>`).join('')}</select></div>`;
  const section=(number,title,body,address=false)=>
    `<section class="rdc-section patient-section"><div class="rdc-section-head patient-section-header"><span class="rdc-section-no patient-section-icon">${address?'⌂':'✚'}</span><h2>${title}</h2></div>${body}</section>`;
  const readField=(name,text,current,extra='')=>
    `<div class="rdc-field patient-field bp-read-field ${extra}"><label>${esc(text)}</label><div class="bp-read-value patient-read-control" title="${display(current)}">${display(current)}</div></div>`;

  async function request(method='GET',body){
    const response=await fetch(endpoint,{
      method,credentials:'same-origin',
      headers:{Accept:'application/json','Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    const text=await response.text();
    let result={};
    try{result=text?JSON.parse(text):{};}catch{result={message:text};}
    if(!response.ok)throw Error(result.message||result.error||text||`Request failed (${response.status})`);
    return result?.data??result?.content??result;
  }
  function setShell(){
    window.DLMPageShell?.setPage('businessProfile');
  }
  function notify(message,isError=false){
    const notice=root.querySelector('[data-bp-notice]');
    if(notice){notice.textContent=message;notice.hidden=false;notice.classList.toggle('error',isError);notice.classList.toggle('success',!isError);}
    if(typeof window.toast==='function')window.toast(message,isError);
  }
  function legalIdentity(){
    const constitution=String(record.constitution||'SOLE_PROPRIETORSHIP').toLowerCase().replaceAll('_',' ').replace(/\b\w/g,char=>char.toUpperCase());
    const panLabel=record.constitution==='SOLE_PROPRIETORSHIP'?'Proprietor PAN':'Entity PAN';
    return [
      ['Business Constitution',constitution],
      ['Business Legal Name',value(record.legal_name,record.name)],
      ['Trade Name',record.trade_name],
      ['Proprietor Name',record.proprietor_name],
      [panLabel,value(record.proprietor_pan,record.entity_pan)],
      ['Business Phone',record.phone],
      ['Business Email',record.email],
      ['Business Start Date',record.business_start_date],
      ['Financial Year Starts',Number(record.financial_year_start_month)===1?'January':'April']
    ];
  }
  function landing(){
    setShell();
    mode='landing';
    const address=[
      ['Address',addressValue(),'bp-wide'],
      ['City',record.city,''],['State',record.state,''],
      ['PIN Code',record.postal_code,''],['Country',record.country,'']
    ];
    const legal=legalIdentity().map(([name,text])=>readField(name,name,text)).join('');
    const addressHtml=address.map(([name,text,extra])=>readField(name,name,text,extra)).join('');
    root.innerHTML=`<section id="dlmBusinessProfile" class="bp-page bp-landing patient-registration-page business-profile-page pharmacy-master-registration">
      <header class="rdc-header patient-page-header">
        <div class="rdc-header-title patient-page-title">
          <div class="patient-page-title-copy"><h1>Business Profile</h1></div>
        </div>
      </header>
      <div class="rdc-content bp-content">
        <main class="rdc-main bp-main">
          ${section(1,'Legal Identity',`<div class="rdc-grid bp-legal-grid">${legal}</div>`)}
          ${section(2,'Address Information',`<div class="rdc-grid bp-address-grid">${addressHtml}</div>`,true)}
        </main>
      </div>
      <footer class="rdc-actionbar patient-registration-actions">
        <span class="rdc-message success" data-bp-notice role="status" aria-live="polite"${successMessage?'':' hidden'}>${esc(successMessage)}</span>
        <div class="rdc-actions"><button type="button" class="primary patient-primary-action" data-bp-edit>Edit Business Profile</button></div>
      </footer>
    </section>`;
    root.querySelector('[data-bp-edit]').addEventListener('click',form);
  }
  function form(){
    setShell();
    mode='form';
    const sole=record.constitution==='SOLE_PROPRIETORSHIP'||!record.constitution;
    root.innerHTML=`<form id="dlmBusinessProfile" class="bp-page patient-registration-page business-profile-page pharmacy-master-registration" novalidate>
      <header class="rdc-header patient-page-header">
        <div class="rdc-header-title patient-page-title">
          <div class="patient-page-title-copy"><h1>Business Profile</h1></div>
        </div>
        <button type="button" class="secondary patient-secondary-action" data-bp-back>← Back to Business Profile</button>
      </header>
      <div class="rdc-content bp-content">
        <main class="rdc-main bp-main">
          ${section(1,'Legal Identity',`<div class="rdc-grid bp-legal-grid">
            ${select('constitution','Business Constitution',[
              ['SOLE_PROPRIETORSHIP','Sole Proprietorship'],['PARTNERSHIP','Partnership'],['LLP','LLP'],
              ['PRIVATE_LIMITED','Private Limited'],['PUBLIC_LIMITED','Public Limited'],['OTHER','Other']
            ],record.constitution||'SOLE_PROPRIETORSHIP')}
            ${field('legalName','Business Legal Name',value(record.legal_name,record.name),'text','',true)}
            ${field('tradeName','Trade Name',record.trade_name)}
            ${field('proprietorName','Proprietor Name',record.proprietor_name)}
            <div class="rdc-field patient-field"><label for="bp-pan" data-bp-pan-label>${sole?'Proprietor PAN':'Entity PAN'} <span class="req">*</span></label><input id="bp-pan" name="${sole?'proprietorPan':'entityPan'}" maxlength="10" pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" value="${esc(value(sole?record.proprietor_pan:record.entity_pan))}" required></div>
            ${field('businessPhone','Business Phone',record.phone,'tel')}
            ${field('businessEmail','Business Email',record.email,'email')}
            ${field('businessStartDate','Business Start Date',record.business_start_date,'date')}
            ${select('financialYearStartMonth','Financial Year Starts',[[4,'April'],[1,'January']],Number(record.financial_year_start_month)||4)}
          </div>`)}
          ${section(2,'Address Information',`<div class="rdc-grid bp-address-grid">
            ${field('address','Address',addressValue(),'text','',true,'bp-wide')}
            ${field('city','City',record.city,'text','',true)}
            ${field('state','State',record.state,'text','',true)}
            ${field('postalCode','PIN Code',record.postal_code,'text','',true)}
            ${field('country','Country',value(record.country,'India'),'text','',true)}
          </div>`,true)}
        </main>
      </div>
      <footer class="rdc-actionbar patient-registration-actions">
        <span class="rdc-message" data-bp-notice role="status" aria-live="polite" hidden></span>
        <div class="rdc-actions">
          <button type="button" class="secondary patient-secondary-action" data-bp-cancel>Cancel</button>
          <button type="button" class="secondary patient-secondary-action" data-bp-reset>Reset</button>
          <button type="submit" class="primary patient-primary-action">Save Business Profile</button>
        </div>
      </footer>
    </form>`;
    const currentForm=root.querySelector('#dlmBusinessProfile');
    currentForm.elements.constitution.value=record.constitution||'SOLE_PROPRIETORSHIP';
    currentForm.elements.financialYearStartMonth.value=String(record.financial_year_start_month||4);
    currentForm.querySelector('[data-bp-back]').addEventListener('click',landing);
    currentForm.querySelector('[data-bp-cancel]').addEventListener('click',landing);
    currentForm.querySelector('[data-bp-reset]').addEventListener('click',form);
    currentForm.elements.constitution.addEventListener('change',()=>{
      const isSole=currentForm.elements.constitution.value==='SOLE_PROPRIETORSHIP';
      const pan=currentForm.querySelector('#bp-pan');
      const nextName=isSole?'proprietorPan':'entityPan';
      if(pan.name!==nextName){pan.value='';pan.name=nextName;}
      currentForm.querySelector('[data-bp-pan-label]').innerHTML=`${isSole?'Proprietor PAN':'Entity PAN'} <span class="req">*</span>`;
    });
    currentForm.addEventListener('submit',async event=>{
      event.preventDefault();
      if(!currentForm.reportValidity())return;
      const payload=Object.fromEntries(new FormData(currentForm));
      payload.addressLine1=payload.address;
      payload.registeredAddress=[payload.address,payload.city,payload.state,payload.postalCode,payload.country].filter(Boolean).join('|');
      delete payload.address;
      const saveButton=currentForm.querySelector('[type="submit"]');
      saveButton.disabled=true;
      saveButton.textContent='Saving…';
      try{
        const saved=await request('PUT',payload);
        record={...record,...(saved&&typeof saved==='object'?saved:{})};
        successMessage='Business Profile saved successfully.';
        landing();
        notify(successMessage,false);
      }catch(error){
        notify(error.message||'Unable to save Business Profile.',true);
      }finally{
        if(saveButton.isConnected){saveButton.disabled=false;saveButton.textContent='Save Business Profile';}
      }
    });
  }
  async function open(){
    setShell();
    try{
      record=await request();
      successMessage='';
      landing();
    }catch(error){
      root.innerHTML=`<section id="dlmBusinessProfile" class="bp-page patient-registration-page business-profile-page pharmacy-master-registration">
        <header class="rdc-header patient-page-header">
          <div class="rdc-header-title patient-page-title"><div class="patient-page-title-copy"><h1>Business Profile</h1></div></div>
          <button type="button" class="secondary patient-secondary-action" data-bp-retry>Retry</button>
        </header>
        <div class="bp-error">${esc(error.message)}</div>
      </section>`;
      root.querySelector('[data-bp-retry]').addEventListener('click',open);
    }
  }
  window.DLMBusinessProfile={open,edit:form};
})();