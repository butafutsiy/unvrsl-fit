'use strict';
(()=>{
 const W=window,D=document,app=D.querySelector('body>.app');
 if(!app||W.UNVRSLViewport)return;
 const root=D.documentElement,nav=D.querySelector('body>.nav'),timer=D.getElementById('timer');
 root.classList.add('unvrsl-floating-viewport');
 const scrollRoot=()=>D.scrollingElement||root;
 W.unvrslScrollTop=()=>W.scrollY||scrollRoot().scrollTop||0;
 W.unvrslScrollTo=(...args)=>W.scrollTo(...args);
 W.unvrslScrollBy=(...args)=>W.scrollBy(...args);
 let queued=false,focusSettling=false,focusTimer=0,lastClearance=null;
 function visible(element){
  if(!element)return false;
  const css=W.getComputedStyle(element),r=element.getBoundingClientRect();
  return css.display!=='none'&&css.visibility!=='hidden'&&Number(css.opacity)!==0&&r.width>0&&r.height>0;
 }
 function measure(){
  queued=false;
  const height=W.innerHeight;
  // A modal owns its own scroll pane; keep the underlying page stationary.
  if(D.getElementById('modal')?.classList.contains('show'))return;
  // Hiding navigation for the keyboard must not shrink the page's scroll
  // range and clamp its position while Safari is revealing a focused field.
  if(focusSettling||D.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]'))return;
  const navVisible=visible(nav),controls=[...(navVisible?[nav]:[]),...(visible(timer)?[timer]:[])];
  if(navVisible)controls.push(...[...nav.querySelectorAll('.ico')].filter(visible));
  const edge=controls.reduce((top,el)=>Math.min(top,el.getBoundingClientRect().top),height);
  const clearance=Math.max(0,Math.ceil(height-edge)+(controls.length?12:0))+'px';
  if(clearance!==lastClearance){lastClearance=clearance;root.style.setProperty('--app-controls-clearance',clearance)}
 }
 function refresh(){if(!queued){queued=true;W.requestAnimationFrame(measure)}}
 W.UNVRSLViewport={scrollRoot,refresh};
 W.addEventListener('resize',refresh,{passive:true});
 W.visualViewport?.addEventListener('resize',refresh,{passive:true});
 D.addEventListener('focusin',event=>{if(event.target?.matches?.('input,textarea,select,[contenteditable="true"]')){clearTimeout(focusTimer);focusSettling=true;}});
 D.addEventListener('focusout',()=>{clearTimeout(focusTimer);focusTimer=setTimeout(()=>{focusSettling=false;refresh()},350);});
 for(const event of ['unvrsl:app-ready','unvrsl:modules-ready','unvrsl:cloud-modules-settled','unvrsl:deferred-modules-ready'])W.addEventListener(event,refresh);
 const observer=new MutationObserver(refresh);
 for(const element of [nav,timer,D.getElementById('modal')])if(element)observer.observe(element,{attributes:true,attributeFilter:['class','style'],childList:true,subtree:element===nav});
 observer.observe(D.body,{attributes:true,attributeFilter:['class']});
 if(typeof ResizeObserver==='function'){
  const sizes=new ResizeObserver(refresh);
  for(const element of [nav,timer,nav?.querySelector('.start .ico')])if(element)sizes.observe(element);
 }
 measure();
})();
