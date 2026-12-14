(()=>{'use strict';
  const nativeFetch=window.fetch.bind(window);
  const unsafe=new Set(['POST','PUT','PATCH','DELETE']);
  const readCookie=name=>document.cookie.split('; ').find(item=>item.startsWith(name+'='))?.slice(name.length+1)||'';
  let csrfPromise=null;
  async function csrfToken(){
    let token=readCookie('XSRF-TOKEN');
    if(token)return decodeURIComponent(token);
    if(!csrfPromise)csrfPromise=nativeFetch('/api/v1/auth/csrf',{method:'GET',credentials:'same-origin'})
      .then(async response=>{if(!response.ok)throw new Error('Unable to initialize request security token');const data=await response.json();return data.token;})
      .finally(()=>{csrfPromise=null;});
    return csrfPromise;
  }
  window.fetch=async(input,init={})=>{
    const request=input instanceof Request?input:null;
    const method=String(init.method||request?.method||'GET').toUpperCase();
    if(!unsafe.has(method))return nativeFetch(input,init);
    const token=await csrfToken();
    const headers=new Headers(request?.headers||{});
    new Headers(init.headers||{}).forEach((value,key)=>headers.set(key,value));
    headers.set('X-XSRF-TOKEN',token);
    return nativeFetch(input,{...init,method,headers,credentials:init.credentials||'same-origin'});
  };
})();