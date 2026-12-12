'use strict';
(()=>{
  if(window.__unvrslClientNavHotfix)return;window.__unvrslClientNavHotfix=true;

  const style=document.createElement('style');
  style.id='client-nav-hotfix-style';
  style.textContent=`
    .nav button[data-p="start"] .ico{font-size:0!important}
    .nav button[data-p="start"] .ico>*{display:none!important}
    .nav button[data-p="start"] .ico::before{content:"";display:block;width:0;height:0;border-top:9px solid transparent;border-bottom:9px solid transparent;border-left:15px solid currentColor;margin-left:3px}
    #trainerInlineDetail{overflow:hidden}
    #trainerInlineDetail .trainer-direct-section-head{display:block!important;margin:18px 8px 10px!important}
    #trainerInlineDetail .trainer-direct-section-head .section{margin:0 0 10px!important}
    #trainerInlineDetail .trainer-direct-assign,#trainerInlineDetail .trainer-assign-inline{display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;width:100%!important;max-width:100%!important;min-height:52px!important;margin:0!important;white-space:normal!important;text-align:center!important}
  `;
  document.head.appendChild(style);

  function isClient(){
    if(!window.cloud?.user)return false;
    if(typeof window.unvrslTrainerMode==='function')return !window.unvrslTrainerMode();
    return window.cloud?.profile?.role!=='trainer';
  }

  function dedupeCheckins(){
    const root=document.getElementById('clients');if(!root)return;
    const cards=[...root.querySelectorAll('.checkin-overview')];
    cards.slice(1).forEach(x=>x.remove());
  }

  let checkinBusy=false;
  function patchCheckin(){
    const current=window.trainerCheckinOverview;
    if(typeof current==='function'&&!current.__dedupeHotfix){
      const base=current;
      const wrapped=async function(){
        dedupeCheckins();
        const root=document.getElementById('clients');
        if(checkinBusy||root?.querySelector('.checkin-overview'))return;
        checkinBusy=true;
        try{const r=await base.apply(this,arguments);dedupeCheckins();return r}
        finally{checkinBusy=false;dedupeCheckins()}
      };
      wrapped.__dedupeHotfix=true;window.trainerCheckinOverview=wrapped;
      try{trainerCheckinOverview=wrapped}catch(e){}
    }

    const checkin=window.openWeeklyCheckin;
    if(typeof checkin==='function'&&!checkin.__emptyClientWeight){
      const base=checkin;
      const wrapped=async function(){
        const r=await base.apply(this,arguments);
        if(isClient()){
          try{
            const prev=typeof window.loadMyCheckin==='function'?await window.loadMyCheckin(false):(typeof loadMyCheckin==='function'?await loadMyCheckin(false):null);
            const today=typeof window.checkinToday==='function'?window.checkinToday():(typeof checkinToday==='function'?checkinToday():new Date().toISOString().slice(0,10));
            if(prev?.checkin_date!==today){const input=document.getElementById('ciWeight');if(input)input.value=''}
          }catch(e){const input=document.getElementById('ciWeight');if(input)input.value=''}
        }
        return r
      };
      wrapped.__emptyClientWeight=true;window.openWeeklyCheckin=wrapped;
      try{openWeeklyCheckin=wrapped}catch(e){}
    }
  }

  let ownState={uid:null,at:0,hasWeight:false,hasGoal:false};
  async function clientOwnState(force=false){
    if(!isClient()||!window.cloud?.client||!window.cloud?.user)return null;
    const uid=window.cloud.user.id;
    if(!force&&ownState.uid===uid&&Date.now()-ownState.at<30000)return ownState;
    if(weightFlight?.uid===uid)return weightFlight.task;
    const flight={uid};
    weightFlight=flight;
    flight.task=(async()=>{
      try{
        const [bw,pr]=await Promise.all([
          window.cloud.client.from('bodyweights').select('measure_date').eq('user_id',uid).limit(1),
          window.cloud.client.from('profiles').select('target_weight_kg').eq('id',uid).maybeSingle()
        ]);
        if(weightFlight!==flight||window.cloud?.user?.id!==uid||bw.error||pr.error)return null;
        ownState={uid,at:Date.now(),hasWeight:(bw.data||[]).length>0,hasGoal:Number(pr.data?.target_weight_kg)>0};
        return ownState;
      }catch(e){return null}
      finally{if(weightFlight===flight)weightFlight=null}
    })();
    return flight.task;
  }
  let weightFlight=null;

  function scrubInheritedWeight(state){
    if(!isClient()||!state||state.uid!==window.cloud?.user?.id)return;
    const cards=[...document.querySelectorAll('#home .home-stats-v254 .sd2-card')];
    const card=cards.find(x=>x.querySelector('.sd2-weight-label'));if(!card)return;
    if(!state.hasWeight){
      const cur=card.querySelector('.sd2-current');if(cur)cur.innerHTML='— <small>кг</small>';
      const date=card.querySelector('.sd2-last-date');if(date)date.textContent='';
      const chart=card.querySelector('.sd2-chart');if(chart)chart.outerHTML='<div class="sd2-empty">Запиши первый вес — здесь появится график.</div>';
    }
    if(!state.hasGoal){
      const goal=card.querySelector('.sd2-goal-link');if(goal)goal.textContent='◎ Цель';
      card.querySelector('.sd2-goal-copy')?.remove();
      card.querySelectorAll('svg [stroke="#ffd60a"],svg [fill="#ffd60a"]').forEach(x=>x.remove());
    }
  }

  async function cleanClientWeight(force=false){
    if(!isClient())return;
    const state=await clientOwnState(force);scrubInheritedWeight(state)
  }

  window.addEventListener('unvrsl:auth-changed',()=>{weightFlight=null;ownState.at=0});
  function patchHomeProgress(){
    const hp=window.homeProgressRefresh;
    if(typeof hp==='function'&&!hp.__clientWeightHotfix){
      const base=hp;
      const wrapped=async function(){const r=await base.apply(this,arguments);await cleanClientWeight(false);return r};
      wrapped.__clientWeightHotfix=true;window.homeProgressRefresh=wrapped;
    }
  }

  function ensureAssignButton(clientId){
    const host=document.getElementById('trainerInlineDetail');if(!host)return;
    const section=[...host.querySelectorAll('.section')].find(x=>/ПРОГРАММЫ/i.test(x.textContent||''));
    if(!section)return;

    let btn=host.querySelector('[data-assign-client]');
    const legacy=[...host.querySelectorAll('.trainer-assign-inline')];
    if(btn){
      legacy.forEach(x=>{if(x!==btn)x.remove()});
      btn.classList.add('trainer-assign-inline');
      btn.innerHTML='<span class="plus-mark">＋</span><span>Назначить программу</span>';
      btn.dataset.assignClient=clientId;
      return;
    }

    btn=legacy[0]||document.createElement('button');
    legacy.slice(1).forEach(x=>x.remove());
    btn.type='button';btn.className='btn primary trainer-assign-inline';btn.textContent='＋ Назначить программу';
    btn.onclick=()=>{if(typeof window.trainerAssignProgramSheet==='function')window.trainerAssignProgramSheet(clientId)};
    section.after(btn)
  }

  function patchClientDetail(){
    const cur=window.trainerClientDetail;
    if(typeof cur==='function'&&!cur.__assignHotfix){
      const base=cur;
      const wrapped=async function(id){
        const r=await base.apply(this,arguments);
        [0,60,220].forEach(t=>setTimeout(()=>ensureAssignButton(id),t));
        return r
      };
      wrapped.__assignHotfix=true;window.trainerClientDetail=wrapped;
      try{trainerClientDetail=wrapped}catch(e){}
    }
  }

  function install(){patchCheckin();patchHomeProgress();patchClientDetail();dedupeCheckins();cleanClientWeight(false)}
  [0,120,400,900,1800,3200].forEach(t=>setTimeout(install,t));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){ownState.at=0;setTimeout(install,50)}});
  setInterval(()=>{if(document.hidden)return;dedupeCheckins();if(document.getElementById('home')?.classList.contains('active'))cleanClientWeight(false)},4000);
})();
