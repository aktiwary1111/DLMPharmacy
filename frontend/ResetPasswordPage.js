(()=>{'use strict';
 const form=document.getElementById('resetPasswordForm'),message=document.getElementById('resetMessage'),button=document.getElementById('resetBtn');
 form.addEventListener('submit',async event=>{
  event.preventDefault();message.textContent='';
  const data=new FormData(form),token=String(data.get('token')||'').trim(),password=String(data.get('newPassword')||''),confirm=String(data.get('confirmPassword')||'');
  if(password!==confirm){message.textContent='The new passwords do not match.';return;}
  if(password.length<12||password.length>128){message.textContent='Use a password between 12 and 128 characters.';return;}
  button.disabled=true;
  try{
   const response=await fetch('/api/v1/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,newPassword:password})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.message||'Password reset failed. Request a new reset token.');
   message.textContent='Password reset successfully. You can now sign in.';
   form.reset();
  }catch(error){message.textContent=error.message||'Password reset failed.';}
  finally{button.disabled=false;}
 });
})();