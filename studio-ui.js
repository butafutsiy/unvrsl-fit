'use strict';
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return}
 if(root&&!root.__unvrslStudioMounted){root.__unvrslStudioMounted=true;api.mount(root);}
})(typeof window==='object'?window:null,()=>{
 const groups=[['back','Спина'],['chest','Грудь'],['arms','Руки'],['shoulders','Плечи'],['legs','Ноги'],['waist','Корпус']];
 const groupFor=bp=>['upper arms','lower arms'].includes(bp)?'arms':['upper legs','lower legs'].includes(bp)?'legs':bp;
 function summary(session,resolve,warmup){
  const counts=Object.fromEntries(groups.map(([id])=>[id,0]));let total=0,done=0,exercises=0,unknown=0;
  for(const ex of session?.ex||[]){
   const catalog=resolve(ex)||{},bp=groupFor(catalog.bp||ex.bp);
   if(bp==='cardio'||ex.kind==='cardio'||ex.workMode==='timer'||['time','distance'].includes(ex.loadType||catalog.loadType))continue;
   const sets=(ex.set||[]).filter(s=>!s.skipped&&!s.testOmitted&&!warmup(s)&&!['test_preparation'].includes(s.setRole||s.role));
   if(!sets.length)continue;exercises++;total+=sets.length;done+=sets.filter(s=>s.ok).length;
   if(Object.hasOwn(counts,bp))counts[bp]+=sets.length;else unknown+=sets.length;
  }
  return {counts,total,done,exercises,unknown};
 }
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function chart(model){
  const max=Math.max(1,...Object.values(model.counts)),cx=80,cy=80;
  const arc=(r,a,b)=>{const p=t=>[cx+r*Math.cos(t*Math.PI/180),cy+r*Math.sin(t*Math.PI/180)].map(v=>v.toFixed(2)).join(' ');return 'M '+p(a)+' A '+r+' '+r+' 0 0 1 '+p(b)};
  const paths=groups.map(([id],i)=>[27,39,51,63].map((r,j)=>{
   const start=-117+i*60,end=start+54,fraction=model.counts[id]/max*4,level=Math.max(0,Math.min(1,fraction-j));
   const track='<path d="'+arc(r,start,end)+'" stroke="var(--beta-ring-track)"/>';
   return track+(level>0?'<path d="'+arc(r,start,start+54*level)+'" stroke="var(--accent)" opacity="'+(.43+j*.19).toFixed(2)+'"/>':'');
  }).join('')).join('');
  return '<svg class="ub-ring" viewBox="0 0 160 160" aria-hidden="true"><g fill="none" stroke-width="8" stroke-linecap="round">'+paths+'</g><text x="80" y="79" class="ub-ring-number" text-anchor="middle">'+model.total+'</text><text x="80" y="92" class="ub-ring-label" text-anchor="middle">подходов</text></svg>';
 }
 function distributionHtml(model){
  const rows=groups.map(([id,label])=>'<div class="ub-ring-row"><span>'+label+'</span><b>'+model.counts[id]+'</b></div>').join('');
  return '<div class="ub-ring-layout">'+chart(model)+'<div class="ub-ring-legend">'+rows+'</div></div><p class="ub-caption">Рабочие подходы по основной группе мышц, без разминки и пропущенных сетов. '+(model.unknown?'Без категории: '+model.unknown+'.':'')+'</p>';
 }
 const barbell='<svg viewBox="0 0 160 112" aria-hidden="true" fill="none"><g transform="rotate(-18 80 56)" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M22 56h116" stroke-width="6"/><rect x="34" y="25" width="17" height="62" rx="8" fill="currentColor" stroke-width="2"/><rect x="18" y="35" width="12" height="42" rx="6" stroke-width="4"/><rect x="109" y="25" width="17" height="62" rx="8" fill="currentColor" stroke-width="2"/><rect x="130" y="35" width="12" height="42" rx="6" stroke-width="4"/></g><circle cx="119" cy="12" r="3" fill="currentColor" opacity=".5"/><path d="M14 92h15m-7.5-7.5v15" stroke="currentColor" stroke-width="2" opacity=".4"/></svg>';
 function mount(W){
  const D=W.document,home=D.getElementById('home'),start=D.getElementById('start');let queued=false;const folds=new Map();
  const go=()=>D.querySelector('.nav button[data-p="start"]')?.click();
  const modelFor=s=>summary(s,e=>W.workoutRegistry?.resolve?.(e)||((typeof workoutRegistry!=='undefined')?workoutRegistry.resolve(e):null),s=>W.WorkoutDomain?.warmup?.(s)||s.warmup===true);
  function update(){
   queued=false;
   const s=W.st?.current,active=s&&!s.ended&&!s.pendingCompletion;
   if(home?.classList.contains('active')){
    let hero=home.querySelector('[data-ub-hero]');
    // The existing calendar and plan actions remain available, with no fake statistics.
    const today=home.querySelector('.today-card');
    const existing=home.querySelector('.next-workout-card');
    if(today)today.classList.add('ub-today');
    if(existing)existing.classList.add('ub-today');
    if(active||(!today&&!existing)){
     if(!hero){hero=D.createElement('section');hero.dataset.ubHero='1';hero.className='ub-hero';home.prepend(hero)}
     const m=active?modelFor(s):null,pct=m?.total?Math.round(m.done/m.total*100):0;
     const name=active?[s.c,s.name].filter(Boolean).join(' · ')||'Текущая тренировка':'Твоя тренировка';
     const sig=JSON.stringify([active,name,m?.total,m?.done,m?.exercises]);
     if(hero.dataset.signature!==sig){hero.dataset.signature=sig;
      hero.innerHTML='<div class="ub-hero-art">'+barbell+'</div><div class="ub-hero-kicker"><span class="ub-status-dot"></span>'+(active?'ТРЕНИРОВКА В ПРОЦЕССЕ':'ТРЕНИРОВОЧНЫЙ ДЕНЬ')+'</div><h2>'+esc(name)+'</h2><p>'+(active?m.done+' / '+m.total+' рабочих подходов · '+m.exercises+' упр.':'Выбери программу или начни свободную тренировку')+'</p>'+(active?'<div class="ub-hero-progress"><i style="width:'+pct+'%"></i></div>':'')+'<button type="button" class="btn primary ub-hero-action">'+(active?'Продолжить':'К тренировке')+' <span aria-hidden="true">→</span></button>';
      hero.querySelector('button').addEventListener('click',go);
     }
    }else hero?.remove();
    let quick=home.querySelector('[data-bt-quick]');if(!quick){quick=D.createElement('div');quick.dataset.btQuick='1';quick.className='bt-home-quick';quick.innerHTML='<button type="button" data-bt-go="free"><span>＋</span><b>Свободная</b><small>Собрать тренировку</small></button><button type="button" data-bt-go="stats"><span>↗</span><b>Прогресс</b><small>Твои результаты</small></button>';quick.onclick=e=>{const b=e.target.closest('[data-bt-go]');if(!b)return;if(b.dataset.btGo==='free'){if(W.clientFreeWorkoutOpenV334)W.clientFreeWorkoutOpenV334();else W.toast?.('Конструктор загружается')}else D.querySelector('.nav button[data-p="stats"]')?.click()};const anchor=hero||today?.closest('.calendar-card')||existing;anchor?anchor.after(quick):home.prepend(quick)}
   }
   if(start?.classList.contains('active')){
    const head=start.querySelector('.workout-head');let box=start.querySelector('[data-ub-volume]');
    if(active&&head){
     const m=modelFor(s),sig=JSON.stringify(m);
     if(!box){box=D.createElement('details');box.className='ub-volume';box.dataset.ubVolume='1';head.after(box)}
     if(box.dataset.signature!==sig){box.dataset.signature=sig;box.innerHTML='<summary><span>Распределение объёма<small>'+m.done+' из '+m.total+' рабочих подходов</small></span><span class="ub-chevron" aria-hidden="true">⌄</span></summary>'+distributionHtml(m)}
    }else box?.remove();
    if(active)for(const card of start.querySelectorAll('.exercise')){const rows=[...card.querySelectorAll('.setrow')],checks=rows.map(r=>r.querySelector('.check'));if(!checks.length||checks.some(x=>!x?.classList.contains('done'))){card.classList.remove('bt-folded');card.querySelector('.bt-fold')?.remove();continue}const k=s.id+':'+(checks[0].getAttribute('onclick')||card.querySelector('.exname')?.textContent||'');let b=card.querySelector('.bt-fold');if(!b){b=D.createElement('button');b.type='button';b.className='bt-fold';const before=card.querySelector('.sethead')||rows[0];before.before(b);b.onclick=()=>{folds.set(k,!card.classList.contains('bt-folded'));apply()}}const apply=()=>{const folded=folds.get(k)??true;card.classList.toggle('bt-folded',folded);b.textContent=(folded?'Показать':'Свернуть')+' · '+checks.length+' выполнено '+(folded?'⌄':'⌃');b.setAttribute('aria-expanded',String(!folded))};apply()}
   }
  }
  function schedule(){if(!queued){queued=true;W.requestAnimationFrame(update)}}
  // Only watch direct page replacements; never observe the entire document or
  // inputs, and never run a timer/interval.
  for(const el of [home,start])if(el)new W.MutationObserver(records=>{const own=n=>n.nodeType===1&&n.matches('[data-ub-hero],[data-ub-volume],[data-bt-quick]');if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>!own(n))))schedule()}).observe(el,{childList:true,attributes:true,attributeFilter:['class']});
  for(const name of ['unvrsl:app-ready','unvrsl:modules-ready','unvrsl:workout-rendered','unvrsl:workout-set-changed','unvrsl:home-progress-rendered'])W.addEventListener(name,schedule);
  schedule();
 }
 return {summary,chart,distributionHtml,mount};
});
