const esc=s=>(s??'').toString().replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const list=document.getElementById('activeBranchList');
const errorBox=document.getElementById('activeBranchError');
const continueBtn=document.getElementById('activeBranchContinue');
let selectedBranchId=null;

function showError(message){errorBox.textContent=message||'Unable to establish Active Branch.';errorBox.hidden=false;}
function clearError(){errorBox.hidden=true;errorBox.textContent='';}

async function loadBranches(){
  clearError();
  try{
    const response=await fetch('/api/v1/context/branches',{credentials:'include',headers:{'Accept':'application/json'}});
    const data=await response.json().catch(()=>({}));
    if(response.status===401){location.href='/login.html';return;}
    if(!response.ok)throw new Error(data.message||'Unable to load authorized branches.');
    const branches=Array.isArray(data)?data:[];
    if(branches.length===0){showError('No active branch is authorized for this user. Please contact your clinic administrator.');return;}
    if(branches.length===1){
      selectedBranchId=branches[0].id;
      render(branches);
      continueBtn.disabled=false;
      return;
    }
    render(branches);
  }catch(e){showError(e.message||'Unable to load authorized branches.');}
}

function render(branches){
  list.innerHTML=branches.map((b,i)=>{
    const id=String(b.id);
    const checked=Boolean(b.is_default)&&selectedBranchId===null;
    if(checked)selectedBranchId=b.id;
    return `<label class="active-branch-option ${checked?'selected':''}">
      <input type="radio" name="activeBranch" value="${esc(id)}" ${checked?'checked':''}>
      <span class="active-branch-radio"></span>
      <span class="active-branch-copy"><strong>${esc(b.name||b.code||('Branch '+id))}</strong><small>${esc(b.code||'')} ${b.can_operate?'• Operational access':'• View only'}</small></span>
      ${b.is_default?'<span class="active-branch-default">Default</span>':''}
    </label>`;
  }).join('');
  list.querySelectorAll('input[name="activeBranch"]').forEach(input=>input.addEventListener('change',()=>{
    selectedBranchId=input.value;
    list.querySelectorAll('.active-branch-option').forEach(x=>x.classList.remove('selected'));
    input.closest('.active-branch-option')?.classList.add('selected');
    continueBtn.disabled=false;
  }));
  continueBtn.disabled=selectedBranchId===null;
}

document.getElementById('activeBranchForm').addEventListener('submit',async e=>{
  e.preventDefault();clearError();
  if(!selectedBranchId){showError('Please select an Active Branch.');return;}
  continueBtn.disabled=true;continueBtn.textContent='Setting context…';
  try{
    const response=await fetch('/api/v1/auth/active-branch',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({branchId:Number(selectedBranchId)})});
    const data=await response.json().catch(()=>({}));
    if(response.status===401){location.href='/login.html';return;}
    if(!response.ok)throw new Error(data.message||'The selected branch is not authorized.');
    sessionStorage.setItem('DLM_V2_ACTIVE_BRANCH_CONFIRMED','true');
    location.href='index.html';
  }catch(err){
    showError(err.message||'Unable to establish Active Branch.');
    continueBtn.disabled=false;continueBtn.textContent='Continue →';
  }
});

document.getElementById('activeBranchLogout').addEventListener('click',async()=>{
  try{await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'});}finally{sessionStorage.removeItem('DLM_V2_AUTHENTICATED');sessionStorage.removeItem('DLM_V2_ACTIVE_BRANCH_CONFIRMED');location.href='/login.html';}
});

loadBranches();
