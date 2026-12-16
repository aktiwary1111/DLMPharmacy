(()=>{'use strict';
  const nativeFetch=window.fetch.bind(window);
  const unsafe=new Set(['POST','PUT','PATCH','DELETE']);
  const readCookie=name=>document.cookie.split('; ').find(item=>item.startsWith(name+'='))?.slice(name.length+1)||'';
  let csrfPromise=null;

  function isSameOrigin(input){
    try{
      const target=input instanceof Request?input.url:String(input);
      return new URL(target,window.location.href).origin===window.location.origin;
    }catch(_){
      return false;
    }
  }

  async function csrfToken(){
    const cookie=readCookie('XSRF-TOKEN');
    if(cookie){
      try{return decodeURIComponent(cookie);}catch(_){return cookie;}
    }
    if(!csrfPromise){
      csrfPromise=nativeFetch('/api/v1/auth/csrf',{method:'GET',credentials:'same-origin',cache:'no-store'})
        .then(async response=>{
          if(!response.ok)throw new Error('Unable to initialize request security token');
          const data=await response.json();
          if(!data||typeof data.token!=='string'||!data.token)throw new Error('The server did not provide a request security token');
          return data.token;
        })
        .finally(()=>{csrfPromise=null;});
    }
    return csrfPromise;
  }

  window.fetch=async(input,init={})=>{
    const request=input instanceof Request?input:null;
    const method=String(init.method||request?.method||'GET').toUpperCase();
    if(!unsafe.has(method)||!isSameOrigin(input))return nativeFetch(input,init);

    const token=await csrfToken();
    const headers=new Headers(request?.headers||{});
    new Headers(init.headers||{}).forEach((value,key)=>headers.set(key,value));
    headers.set('X-XSRF-TOKEN',token);
    return nativeFetch(input,{...init,method,headers,credentials:init.credentials||'same-origin'});
  };
})();