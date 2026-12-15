(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const value = v => v == null || String(v).trim() === '' ? 'Not registered' : String(v);
  let profile = null;
  const csrfToken = () => {
    const entry = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith('XSRF-TOKEN='));
    if (!entry) return '';
    const raw = entry.slice('XSRF-TOKEN='.length);
    try { return decodeURIComponent(raw); } catch (_) { return raw; }
  };
  const api = async (url, options = {}) => {
    const method = String(options.method || 'GET').toUpperCase();
    const headers = {'Accept':'application/json', ...(options.headers||{})};
    if (!['GET','HEAD','OPTIONS','TRACE'].includes(method)) {
      const token = csrfToken();
      if (token) headers['X-XSRF-TOKEN'] = token;
    }
    const response = await fetch(url, { credentials:'same-origin', ...options, method, headers });
    const body = await response.json().catch(() => ({}));
    if (response.status === 401) { location.href='/login.html'; throw new Error('Please sign in again.'); }
    if (!response.ok) throw new Error(body.message || body.detail || ('Request failed (' + response.status + ').'));
    return body;
  };
  function syncHeader(data) {
    const name = data.username || 'Account';
    const role = data.roleLabel || (Array.isArray(data.roles) ? data.roles.join(', ') : 'User');
    const branch = data.activeBranch?.name || data.activeBranch?.code || 'No active branch';
    const initial = name.trim().charAt(0).toUpperCase() || 'U';
    [['userName',name],['userRole',role],['userAvatar',initial],['menuUserName',name],['menuUserRole',role],['menuAvatar',initial],['menuActiveBranch','Active Branch: ' + branch],['menuCurrentBranch','Current: ' + branch]].forEach(([id,text]) => { const el=document.getElementById(id); if(el)el.textContent=text; });
  }
  async function loadProfile() {
    profile = await api('/api/v1/auth/me');
    syncHeader(profile);
    return profile;
  }
  function field(label, content) { return '<div class="dlm-account-field"><span>'+esc(label)+'</span><strong>'+esc(value(content))+'</strong></div>'; }
  async function openAccount() {
    const menu=document.getElementById('accountMenu'), button=document.getElementById('accountButton');
    if(menu)menu.hidden=true; if(button)button.setAttribute('aria-expanded','false');
    let host=document.getElementById('dlmMyAccountHost');
    if(!host){host=document.createElement('div');host.id='dlmMyAccountHost';document.body.appendChild(host);}
    host.innerHTML='<div class="dlm-account-backdrop"><section class="dlm-account-dialog" role="dialog" aria-modal="true" aria-labelledby="dlmAccountTitle"><div class="dlm-account-heading"><span class="dlm-account-avatar" id="dlmModalAvatar">U</span><h2 id="dlmAccountTitle">My Account</h2><button type="button" class="dlm-account-close" aria-label="Close">×</button></div><div class="dlm-account-content"><p>Loading account details…</p></div><div class="dlm-account-actions"><button type="button" class="dlm-account-close secondary">Close</button></div></section></div>';
    const backdrop=host.querySelector('.dlm-account-backdrop'), close=()=>{host.innerHTML='';};
    host.querySelectorAll('.dlm-account-close').forEach(el=>el.addEventListener('click',close));
    backdrop.addEventListener('click',e=>{if(e.target===backdrop)close();});
    const onKey=e=>{if(e.key==='Escape'&&host.firstElementChild){close();document.removeEventListener('keydown',onKey);}};
    document.addEventListener('keydown',onKey);
    try {
      const data=await loadProfile(), branches=Array.isArray(data.authorizedBranches)?data.authorizedBranches:[];
      const active=data.activeBranch?.name||data.activeBranch?.code||'No active branch';
      const def=data.defaultBranch?.name||data.defaultBranch?.code||'Not set';
      const roles= data.roleLabel || (Array.isArray(data.roles)?data.roles.map(x=>String(x).replace(/^ROLE_/,'').replaceAll('_',' ')).join(', '):'User');
      host.querySelector('#dlmModalAvatar').textContent=(data.username||'U').trim().charAt(0).toUpperCase();
      host.querySelector('.dlm-account-content').innerHTML=
        '<section class="dlm-account-section"><h3>Account Information</h3><div class="dlm-account-grid">'+
        field('Username',data.username)+field('Registered Email',data.email)+field('Registered Mobile Number',data.mobile)+field('Role',roles)+field('Account Status',data.active===true&&String(data.accountStatus).toUpperCase()==='ACTIVE'?'Active':'Inactive')+
        '</div></section><section class="dlm-account-section"><h3>Branch Information</h3><div class="dlm-account-grid">'+
        field('Active Branch',active)+field('Default Branch',def)+field('Authorized Branches',branches.map(b=>b.name||b.code).join(', ')||'No authorized branches')+
        '</div></section><section class="dlm-account-section"><h3>Email Delivery</h3><p class="dlm-account-email-note">Send a real SMTP test message to this account’s registered email address.</p><div class="dlm-account-email-actions"><button type="button" id="dlmSendEmailTest" class="dlm-account-primary">Send test email</button><span id="dlmEmailTestStatus" role="status"></span></div></section>';
      host.querySelector('#dlmSendEmailTest').addEventListener('click',async e=>{
        const btn=e.currentTarget,status=host.querySelector('#dlmEmailTestStatus');btn.disabled=true;status.textContent='Sending…';status.className='';
        try{const result=await api('/api/v1/auth/email-delivery-test',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});status.textContent=result.message||'SMTP accepted the message. Check inbox and spam.';status.className='success';}
        catch(err){status.textContent=err.message;status.className='error';}
        finally{btn.disabled=false;}
      });
    } catch(error) { host.querySelector('.dlm-account-content').innerHTML='<p class="dlm-account-error">'+esc(error.message||'Unable to load account details.')+'</p>'; }
    host.querySelector('.dlm-account-close')?.focus();
  }
  async function switchBranch() {
    const menu=document.getElementById('accountMenu');if(menu)menu.hidden=true;
    try {
      const branches=await api('/api/v1/context/branches');
      if(!Array.isArray(branches)||!branches.length)throw new Error('No active authorized branches are available.');
      let host=document.getElementById('dlmBranchSwitchHost');if(!host){host=document.createElement('div');host.id='dlmBranchSwitchHost';document.body.appendChild(host);}
      host.innerHTML='<div class="dlm-account-backdrop"><section class="dlm-account-dialog dlm-branch-dialog" role="dialog" aria-modal="true"><div class="dlm-account-heading"><h2>Switch Active Branch</h2><button type="button" class="dlm-branch-close">×</button></div><div class="dlm-account-content"><p>Select a branch where you have authorized access.</p><div class="dlm-branch-options">'+branches.map(b=>'<label><input type="radio" name="dlmBranch" value="'+esc(b.id)+'" '+(Number(b.id)===Number(profile?.activeBranchId)?'checked':'')+'><span><b>'+esc(b.name||b.code)+'</b><small>'+esc(b.code||'')+' · '+(b.can_operate?'Operate':'View only')+'</small></span></label>').join('')+'</div><p id="dlmBranchError" role="alert"></p><button type="button" id="dlmConfirmBranch" class="dlm-account-primary">Set Active Branch</button></div></section></div>';
      const close=()=>host.innerHTML='';host.querySelector('.dlm-branch-close').onclick=close;host.querySelector('.dlm-account-backdrop').onclick=e=>{if(e.target===e.currentTarget)close();};
      host.querySelector('#dlmConfirmBranch').onclick=async e=>{const selected=host.querySelector('input[name="dlmBranch"]:checked');if(!selected){host.querySelector('#dlmBranchError').textContent='Select a branch first.';return;}e.currentTarget.disabled=true;try{await api('/api/v1/auth/active-branch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({branchId:Number(selected.value)})});sessionStorage.setItem('DLM_V2_ACTIVE_BRANCH_CONFIRMED','true');location.reload();}catch(err){host.querySelector('#dlmBranchError').textContent=err.message;e.currentTarget.disabled=false;}};
    } catch(error) { window.toast?.(error.message,true); }
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('myAccountBtn')?.addEventListener('click',openAccount);
    document.getElementById('switchBranchBtn')?.addEventListener('click',switchBranch);
    document.getElementById('authorizedBranchesBtn')?.addEventListener('click',openAccount);
    document.getElementById('accountSecurityBtn')?.addEventListener('click',()=>{location.href='/change-password.html';});
    document.getElementById('helpSupportBtn')?.addEventListener('click',()=>{document.getElementById('accountMenu').hidden=true;window.toast?.('For assistance, contact your DLM Pharmacy administrator.');});
    loadProfile().catch(error=>console.warn('Account header profile could not be loaded:',error.message));
    document.addEventListener('click',e=>{const block=document.querySelector('.dlm-account-block'),menu=document.getElementById('accountMenu'),button=document.getElementById('accountButton');if(block&&!block.contains(e.target)&&menu&&!menu.hidden){menu.hidden=true;button?.setAttribute('aria-expanded','false');}});
  });
  window.DLMMyAccount={open:openAccount,switchBranch:switchBranch};
})();