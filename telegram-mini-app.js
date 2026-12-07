'use strict';
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else factory(root,root.document);
})(typeof window==='undefined'?null:window,function(W,D){
 const hash=String(W.location.hash||''),query=String(W.location.search||'');
 const requested=/(?:^|[?&])telegram=1(?:&|$)/.test(query)||/(?:^|[#?&])tgWebApp(?:Data|Version)=/.test(hash)||/(?:^|[?&])tgWebAppData=/.test(query);
 if(!requested)return null;
 const root=D.documentElement;
 const invoke=(app,method,...args)=>{try{return app[method]?.(...args)}catch(_){return undefined}};
 let initialized=false;
 function connect(){
  const app=W.Telegram?.WebApp;
  // The URL marker only requests the SDK; it never authenticates anyone.
  if(!app||!app.initData||initialized)return false;
  initialized=true;root.dataset.telegramMiniApp='true';
  const theme=()=>{
   const color=root.dataset.theme==='dark'?'#050505':'#f4f5f8';
   invoke(app,'setHeaderColor',color);invoke(app,'setBackgroundColor',color);invoke(app,'setBottomBarColor',color);
  };
  const measure=()=>{
   const inset=app.contentSafeAreaInset||{},safe=app.safeAreaInset||{};
   const top=app.isFullscreen?Math.max(0,Number(safe.top)||0)+Math.max(0,Number(inset.top)||0):Math.max(0,Number(inset.top)||0);
   root.style.setProperty('--unvrsl-tg-top',Math.round(top)+'px');
   root.style.setProperty('--unvrsl-tg-extra-bottom',Math.round(Math.max(0,Number(inset.bottom)||0))+'px');
   W.UNVRSLViewport?.refresh?.();
  };
  const ready=()=>{theme();measure();invoke(app,'expand');invoke(app,'ready')};
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
  if(typeof W.MutationObserver==='function')new W.MutationObserver(theme).observe(root,{attributes:true,attributeFilter:['data-theme']});
  for(const event of ['safeAreaChanged','contentSafeAreaChanged','viewportChanged','fullscreenChanged'])invoke(app,'onEvent',event,measure);
  W.addEventListener?.('unvrsl:app-ready',()=>{theme();measure()});
  return true;
 }
 if(!connect()){
  const sdk=D.createElement('script');sdk.src='https://telegram.org/js/telegram-web-app.js?65';sdk.async=true;
  sdk.onload=connect;D.head.appendChild(sdk);
 }
 return {connect};
});
