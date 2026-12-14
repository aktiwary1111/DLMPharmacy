/* DLM Pharmacy — shared registration-shell state helper. */
(function(){
  const CLEAN_ROUTES=new Set(['patientRegistration','businessProfile']);
  function setPage(route){
    const clean=CLEAN_ROUTES.has(route);
    document.body.dataset.dlmPageShell=clean?route:'';
    document.body.classList.toggle('dlm-clean-page-shell',clean);
    document.documentElement.classList.toggle('dlm-clean-page-shell',clean);
  }
  function mount(route,renderer){
    setPage(route);
    const app=document.getElementById('app');
    if(app) app.dataset.dlmPageOwner=route;
    return renderer();
  }
  function clear(){
    delete document.body.dataset.dlmPageShell;
    document.body.classList.remove('dlm-clean-page-shell');
    document.documentElement.classList.remove('dlm-clean-page-shell');
    const app=document.getElementById('app');
    if(app) delete app.dataset.dlmPageOwner;
  }
  window.DLMPageShell={setPage,mount,clear,CLEAN_ROUTES};
})();
