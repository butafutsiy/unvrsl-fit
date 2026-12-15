'use strict';
(()=>{
  if(window.__unvrslTrainerShellV252)return;
  window.__unvrslTrainerShellV252=true;

  const MASTER='butafutsiy@mail.ru';
  const ORDER=['home','plan','programs','start','stats','exercises','clients'];
  const DEF={
    programs:{label:'Программы',icon:'▤'},
    clients:{label:'Клиенты',icon:'◉'}
  };
  let syncing=false,queued=false;

  function isTrainer(){
    const c=window.cloud,email=String(c?.user?.email||'').trim().toLowerCase();
    if(email===MASTER||c?.profile?.role==='trainer')return true;
    try{return typeof window.unvrslTrainerMode==='function'&&window.unvrslTrainerMode()}catch(e){return false}
  }
  window.trainerIsTrainer=isTrainer;
  try{trainerIsTrainer=isTrainer}catch(e){}

  function ensurePage(id){
    let page=document.getElementById(id);
    if(!page){page=document.createElement('section');page.id=id;page.className='page';document.querySelector('main')?.appendChild(page)}
    return page
  }
  function ensureButton(nav,id){
    let btn=nav.querySelector(`button[data-p="${id}"]`);
    if(!btn){
      const d=DEF[id],icon=window.unvrslNavIconV385?.(id)||d.icon;btn=document.createElement('button');btn.dataset.p=id;btn.innerHTML=`<span class="ico">${icon}</span>${d.label}`;
      btn.addEventListener('click',()=>{if(typeof window.nav==='function')window.nav(id)});nav.appendChild(btn)
    }
    btn.setAttribute('aria-label',DEF[id].label);
    return btn
  }
  function renderTrainerPage(id){
    if(id==='programs'&&typeof window.trainerProgramsPage==='function')window.trainerProgramsPage();
    if(id==='clients'){
      const page=ensurePage(id);
      // A trainer can tap this tab while its cloud module is still loading.
      // Show a local loading state; do not invoke an obsolete client renderer.
      if(!window.__unvrslTrainerClientsCanonicalV391||typeof window.clientsPage!=='function'){
        if(!page.querySelector('[data-clients-loading]'))page.innerHTML='<header class="clients-header"><h1>Клиенты</h1></header><div class="card muted" data-clients-loading role="status"></div>';
        const status=page.querySelector('[data-clients-loading]');
        const message=window.__unvrslCloudModulesSettledV260?'Не удалось загрузить раздел. Проверь подключение.':'Загружаем раздел…';
        if(status&&status.textContent!==message)status.textContent=message;
        return;
      }
      Promise.resolve(window.clientsPage()).catch(e=>console.warn('trainer clients',e));
    }
  }
  function syncShell(renderActive=false){
    if(syncing)return;syncing=true;
    try{
      const navEl=document.querySelector('.nav');if(!navEl)return;
      const trainer=isTrainer();
      ensurePage('programs');ensurePage('clients');
      for(const id of ['programs','clients']){
        const btn=trainer?ensureButton(navEl,id):navEl.querySelector(`button[data-p="${id}"]`);
        if(btn)btn.style.display=trainer?'block':'none';
      }
      const wanted=ORDER.filter(id=>navEl.querySelector(`button[data-p="${id}"]`));
      const current=[...navEl.querySelectorAll(':scope > button[data-p]')].map(btn=>btn.dataset.p);
      if(current.join('|')!==wanted.join('|'))wanted.forEach(id=>navEl.appendChild(navEl.querySelector(`button[data-p="${id}"]`)));
      const count=trainer?7:5;
      navEl.style.setProperty('--nav-cols',String(count));
      navEl.style.gridTemplateColumns=`repeat(${count},minmax(0,1fr))`;
      if(!trainer){
        const active=document.querySelector('.page.active');
        if(active&&(active.id==='programs'||active.id==='clients')&&typeof window.nav==='function')window.nav('home');
      }else if(renderActive){
        const id=document.querySelector('.page.active')?.id;renderTrainerPage(id)
      }
      window.unvrslNavApplyIconsV385?.();
      window.dispatchEvent?.(new CustomEvent('unvrsl:trainer-shell-ready'));
    }finally{syncing=false}
  }
  window.unvrslTrainerShellSyncV260=syncShell;
  let needsRender=false;
  function schedule(renderActive=false){
    needsRender ||= renderActive;
    if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;const draw=needsRender;needsRender=false;syncShell(draw)})
  }

  const baseRefresh=window.refreshTrainerNav;
  if(typeof baseRefresh==='function'&&!baseRefresh.__trainerShellV252){
    const wrapped=function(){const out=baseRefresh.apply(this,arguments);schedule(true);return out};
    wrapped.__trainerShellV252=true;window.refreshTrainerNav=wrapped;try{refreshTrainerNav=wrapped}catch(e){}
  }
  const baseNav=window.nav;
  if(typeof baseNav==='function'&&!baseNav.__trainerShellV252){
    const wrapped=function(p){if(p==="programs"||p==="clients"){syncShell(false);if(!isTrainer())return}const out=baseNav.apply(this,arguments);if(isTrainer())renderTrainerPage(p);schedule(false);return out};
    wrapped.__trainerShellV252=true;window.nav=wrapped;try{nav=wrapped}catch(e){}
  }

  const navEl=document.querySelector('.nav');
  if(navEl&&!navEl.__trainerShellV252Observer){
    const observer=new MutationObserver(()=>schedule(false));observer.observe(navEl,{childList:true});navEl.__trainerShellV252Observer=observer;
  }
  syncShell(false);
  window.addEventListener('unvrsl:trainer-clients-ready',()=>{if(isTrainer()&&document.querySelector('.page.active')?.id==='clients')renderTrainerPage('clients')},{passive:true});
  for(const event of ['unvrsl:modules-ready','unvrsl:cloud-ready','unvrsl:cloud-modules-settled'])window.addEventListener(event,()=>syncShell(true),{passive:true});
  window.addEventListener('pageshow',()=>syncShell(true),{passive:true});
  window.addEventListener('focus',()=>syncShell(true),{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncShell(true)},{passive:true});
})();

