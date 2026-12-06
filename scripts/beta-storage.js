'use strict';
/* Installed before any application code. Preview data uses a separate namespace.
   Fail closed if a browser refuses to shadow native storage properties. */
(function(W){
  const prefix='unvrsl-ui-beta-v1:';
  function isolatedStorage(native) {
    const keys=()=>Array.from({length:native.length},(_,i)=>native.key(i)).filter(k=>typeof k==='string'&&k.startsWith(prefix)).map(k=>k.slice(prefix.length));
    const api={getItem:k=>native.getItem(prefix+String(k)),setItem:(k,v)=>native.setItem(prefix+String(k),String(v)),removeItem:k=>native.removeItem(prefix+String(k)),key:i=>keys()[i]??null,clear:()=>keys().forEach(k=>native.removeItem(prefix+k))};
    Object.defineProperty(api,'length',{get:()=>keys().length});
    return new Proxy(api,{get:(target,k)=>k in target?Reflect.get(target,k):typeof k==='string'?api.getItem(k):undefined,set:(target,k,v)=>{api.setItem(k,v);return true},deleteProperty:(target,k)=>{api.removeItem(k);return true}});
  }
  function install(name,value){
    Object.defineProperty(W,name,{value,configurable:false,writable:false});
    if(W[name]!==value)throw Error('Storage isolation failed: '+name);
  }
  try{
    install('localStorage',isolatedStorage(W.localStorage));
    install('sessionStorage',isolatedStorage(W.sessionStorage));
    const native=W.indexedDB;
    if(native){
      const db={open:(name,...args)=>native.open(prefix+String(name),...args),deleteDatabase:name=>native.deleteDatabase(prefix+String(name)),cmp:native.cmp.bind(native)};
      if(native.databases)db.databases=async()=> (await native.databases()).filter(x=>x.name?.startsWith(prefix)).map(x=>({...x,name:x.name.slice(prefix.length)}));
      install('indexedDB',db);
    }
    // A stable tab's storage events must not trigger preview recovery.
    W.addEventListener('storage',e=>{if(!e.key?.startsWith(prefix))e.stopImmediatePropagation()},true);
    W.__unvrslBetaStorageReady=true;
  }catch(e){W.__unvrslBetaStorageReady=false;console.error('Preview isolation unavailable',e)}
})(window);
