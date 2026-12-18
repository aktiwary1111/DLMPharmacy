(()=>{'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function toast(message,isError=false){
    const host=document.getElementById('toast');if(!host)return;
    host.replaceChildren();
    const notice=document.createElement('div');
    notice.className='toast'+(isError?' bad':'');
    notice.setAttribute('role',isError?'alert':'status');
    const text=document.createElement('span');text.className='toast-message';text.textContent=String(message??'');
    const close=document.createElement('button');close.type='button';close.className='toast-close';close.setAttribute('aria-label','Dismiss notification');close.textContent='×';
    const dismiss=()=>{clearTimeout(host._dlmToastTimer);notice.classList.add('toast-leave');setTimeout(()=>{if(notice.parentNode===host)host.replaceChildren();host.classList.remove('show')},160)};
    close.addEventListener('click',dismiss);
    notice.append(text,close);host.appendChild(notice);host.classList.add('show');
    clearTimeout(host._dlmToastTimer);
    host._dlmToastTimer=setTimeout(dismiss,5000);
  }
  function toggleAccountMenu(){const menu=document.getElementById('accountMenu'),button=document.getElementById('accountButton');if(!menu||!button)return;menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));}
  async function logout(){
    const button=document.getElementById('logoutBtn');if(button)button.disabled=true;
    try{await fetch('/api/v1/auth/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'}});}
    catch(error){console.warn('Server logout request failed; clearing local session and redirecting.',error);}
    finally{
      try{sessionStorage.removeItem('DLM_V2_AUTHENTICATED');sessionStorage.removeItem('DLM_V2_ACTIVE_BRANCH_CONFIRMED');}catch(_){}
      try{localStorage.removeItem('DLM_V2_AUTHENTICATED');}catch(_){}
      location.replace('/login.html');
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{document.getElementById('logoutBtn')?.addEventListener('click',logout);});
  window.esc=esc;window.toast=toast;window.toggleAccountMenu=toggleAccountMenu;window.DLMLogout=logout;
})();
