'use strict';
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return}
 if(root){root.UNVRSLStudio=api;if(!root.__unvrslStudioMounted){root.__unvrslStudioMounted=true;api.mount(root);}}
})(typeof window==='object'?window:null,()=>{
 const groups=[['back','Спина'],['chest','Грудь'],['arms','Руки'],['shoulders','Плечи'],['legs','Ноги'],['waist','Корпус']];
 const groupFor=bp=>['upper arms','lower arms'].includes(bp)?'arms':['upper legs','lower legs'].includes(bp)?'legs':bp;
 function summary(session,resolve,warmup,completedOnly=false,completed=(ex,s)=>!!s.ok){
  const counts=Object.fromEntries(groups.map(([id])=>[id,0]));let total=0,done=0,exercises=0,unknown=0;
  for(const ex of session?.ex||[]){
   const catalog=resolve(ex)||{},bp=groupFor(catalog.bp||ex.bp);
   if(bp==='cardio'||ex.kind==='cardio'||ex.mode==='cardio'||ex.workMode==='timer'||['time','distance'].includes(ex.loadType||catalog.loadType))continue;
   const sets=(ex.set||[]).filter(s=>!s.skipped&&!s.testOmitted&&!warmup(s)&&!['test_preparation'].includes(s.setRole||s.role)&&(!completedOnly||completed(ex,s)));
   if(!sets.length)continue;exercises++;total+=sets.length;done+=sets.filter(s=>completed(ex,s)).length;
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
 const dumbbell='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="4" height="14" rx="1.5"/><rect x="16" y="5" width="4" height="14" rx="1.5"/><path d="M8 10h8M8 14h8M4 8H2v8h2M20 8h2v8h-2"/></svg>';
 /* Lucide biceps-flexed, ISC license:
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
 const biceps='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"> <path d="M12.409 13.017A5 5 0 0 1 22 15c0 3.866-4 7-9 7-4.077 0-8.153-.82-10.371-2.462-.426-.316-.631-.832-.62-1.362C2.118 12.723 2.627 2 10 2a3 3 0 0 1 3 3 2 2 0 0 1-2 2c-1.105 0-1.64-.444-2-1" /> <path d="M15 14a5 5 0 0 0-7.584 2" /> <path d="M9.964 6.825C8.019 7.977 9.5 13 8 15" /> </svg>';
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
    if(today){
     today.classList.add('ub-today');
     const plus=today.querySelector('.plus');
     if(plus){
      if(!plus.hasAttribute('aria-label'))plus.setAttribute('aria-label','Тренировка на сегодня');

     }
    }
    today?.querySelector('[data-ub-today-art]')?.remove();
    const activityHead=home.querySelector('.sd2-activity-card .sd2-activity-head');
    if(activityHead&&!activityHead.querySelector('[data-ub-activity-art]')){
     const art=D.createElement('span');art.className='ub-activity-art';art.dataset.ubActivityArt='1';art.setAttribute('aria-hidden','true');art.innerHTML=biceps;activityHead.appendChild(art);
    }
    if(existing)existing.classList.add('ub-today');
    if(active||(!s&&!today&&!existing)){
     if(!hero){hero=D.createElement('section');hero.dataset.ubHero='1';hero.className='ub-hero';home.prepend(hero)}
     const m=active?modelFor(s):null,pct=m?.total?Math.round(m.done/m.total*100):0;
     const name=active?s.c||s.name||'Текущая тренировка':'Твоя тренировка';
     const program=active&&s.name&&s.name!==name?s.name:'';
     const sig=JSON.stringify([active,name,program,m?.total,m?.done,m?.exercises]);
     if(hero.dataset.signature!==sig){hero.dataset.signature=sig;
      hero.innerHTML='<div class="ub-hero-top"><div class="ub-hero-kicker"><span class="ub-status-dot"></span>'+(active?'ТРЕНИРОВКА В ПРОЦЕССЕ':'ТРЕНИРОВОЧНЫЙ ДЕНЬ')+'</div><div class="ub-hero-art">'+dumbbell+'</div></div><h2>'+esc(name)+'</h2>'+(program?'<p class="ub-hero-program">'+esc(program)+'</p>':'')+'<p>'+(active?m.done+' / '+m.total+' рабочих подходов · '+m.exercises+' упр.':'Выбери программу или начни свободную тренировку')+'</p>'+(active?'<div class="ub-hero-progress"><i style="width:'+pct+'%"></i></div>':'')+'<div class="ub-hero-actions"><button type="button" class="btn primary ub-hero-action" data-ub-resume>'+ (active?'Продолжить':'К тренировке')+' <span aria-hidden="true">→</span></button>'+(active?'<details class="ub-hero-menu"><summary aria-label="Действия с тренировкой"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></summary><div class="ub-hero-menu-items"><button type="button" data-ub-inspect><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg><span>Посмотреть тренировку</span></button><button type="button" data-ub-cancel><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/></svg><span>Удалить черновик</span></button></div></details>':'')+'</div>';
      hero.querySelector('[data-ub-resume]').addEventListener('click',()=>active&&typeof W.resumeWorkoutDraft==='function'?W.resumeWorkoutDraft():go());
      hero.querySelector('[data-ub-inspect]')?.addEventListener('click',()=>{hero.querySelector('.ub-hero-menu').open=false;W.inspectWorkoutDraft?.()});
      hero.querySelector('[data-ub-cancel]')?.addEventListener('click',()=>{hero.querySelector('.ub-hero-menu').open=false;W.cancelWorkout?.()});
     }
     if(active)home.querySelectorAll('[data-workout-draft]').forEach(x=>x.remove());
    }else hero?.remove();
    home.querySelector('[data-bt-quick]')?.remove();
   }
   if(start?.classList.contains('active')){
    start.querySelector('[data-ub-volume]')?.remove();
    if(active)for(const card of start.querySelectorAll('.exercise')){const rows=[...card.querySelectorAll('.setrow')],checks=rows.map(r=>r.querySelector('.check'));if(!checks.length||checks.some(x=>!x?.classList.contains('done'))){card.classList.remove('bt-folded');card.querySelector('.bt-fold')?.remove();continue}const k=s.id+':'+(checks[0].getAttribute('onclick')||card.querySelector('.exname')?.textContent||'');let b=card.querySelector('.bt-fold');if(!b){b=D.createElement('button');b.type='button';b.className='bt-fold';rows[rows.length-1].after(b);b.onclick=()=>{folds.set(k,!card.classList.contains('bt-folded'));apply()}}const apply=()=>{const folded=folds.get(k)??false;card.classList.toggle('bt-folded',folded);b.textContent=(folded?'Показать':'Свернуть')+' · '+checks.length+' выполнено '+(folded?'⌄':'⌃');b.setAttribute('aria-expanded',String(!folded))};apply()}
   }
  }
  D.addEventListener('pointerdown',event=>{const menu=home?.querySelector('.ub-hero-menu[open]');if(menu&&!menu.contains(event.target))menu.open=false});
  D.addEventListener('keydown',event=>{if(event.key==='Escape'){const menu=home?.querySelector('.ub-hero-menu[open]');if(menu){menu.open=false;menu.querySelector('summary')?.focus()}}});
  function schedule(){if(!queued){queued=true;W.requestAnimationFrame(update)}}
  // Only watch direct page replacements; never observe the entire document or
  // inputs, and never run a timer/interval.
  for(const el of [home,start])if(el)new W.MutationObserver(records=>{const own=n=>n.nodeType===1&&n.matches('[data-ub-hero],[data-ub-volume],[data-bt-quick]');if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>!own(n))))schedule()}).observe(el,{childList:true,attributes:true,attributeFilter:['class']});
  for(const name of ['unvrsl:app-ready','unvrsl:modules-ready','unvrsl:workout-rendered','unvrsl:workout-set-changed','unvrsl:home-progress-rendered'])W.addEventListener(name,schedule);
  schedule();
 }
 return {summary,chart,distributionHtml,mount};
});
