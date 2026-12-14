'use strict';
const form=document.getElementById('setup-form');
const message=document.getElementById('setup-message');
const submit=document.getElementById('setup-submit');
const show=(text,kind='error')=>{message.textContent=text;message.className=`message ${kind}`;message.hidden=false};
(async()=>{
  try{
    const response=await fetch('/api/v1/setup/status',{credentials:'same-origin'});
    if(!response.ok)throw new Error('Unable to verify setup status. Please restart the backend and retry.');
    const state=await response.json();
    if(state.configured){form.hidden=true;show('Initial setup has already been completed. Please sign in.','success');return;}
  }catch(error){form.hidden=true;show(error.message||'Unable to verify setup status.');}
})();
form.addEventListener('submit',async event=>{
  event.preventDefault();message.hidden=true;submit.disabled=true;
  const data=Object.fromEntries(new FormData(form));
  try{
    const response=await fetch('/api/v1/setup/first-admin',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.message||result.detail||'Setup could not be completed.');
    form.hidden=true;show('Setup completed successfully. Sign in with the Platform Super Admin username and password you just created.','success');
    const link=document.createElement('a');link.href='/login.html';link.className='success-link';link.textContent='Go to sign in';message.appendChild(document.createTextNode(' '));message.appendChild(link);
  }catch(error){show(error.message||'Setup could not be completed.');}
  finally{submit.disabled=false;}
});
