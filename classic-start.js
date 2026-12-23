'use strict';
// Classic is the ordinary free-choice training launcher. Unlike Arcade it
// never locks weeks or days. It uses exactly the existing program preview,
// readiness and free-workout builder, not a second start/load pipeline.
(()=>{
 const W=window,D=document,A=W.UNVRSLArcadeDomain;if(W.UNVRSLClassicStart)return;
 const S=()=>W.st||{},owner=()=>String(W.cloud?.user?.id||S().accountOwnerId||'local');
 const trainer=()=>!!W.unvrslTrainerMode?.(),client=()=>!!W.cloud?.user&&!trainer();
 const safeAccount=()=>!!W.cloud?.user&&(!S().accountOwnerId||String(S().accountOwnerId)===owner());
 const es=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const NUM=v=>v==null||v===''?null:Number.isFinite(Number(String(v).replace(',','.')))?Number(String(v).replace(',','.')):null;
 const fmt=v=>String(Math.round(v*10)/10).replace('.',',');
 const range=(a,b)=>{if(a==null&&b==null)return '';a=a??b;b=b??a;const lo=Math.min(a,b),hi=Math.max(a,b);return lo===hi?fmt(lo):fmt(lo)+'–'+fmt(hi)};
 const countLabel=n=>n+' '+(n%100>=11&&n%100<=14?'упражнений':n%10===1?'упражнение':n%10>=2&&n%10<=4?'упражнения':'упражнений');
 const BUILTIN='__builtin_cycle__';
 const routines=()=>{try{return typeof ROUTINES!=='undefined'?ROUTINES:W.UNVRSL_ROUTINES||[]}catch(_){return W.UNVRSL_ROUTINES||[]}};
 const memory=new Map(),storageKey=()=> 'unvrsl-classic-start-v1:'+encodeURIComponent(owner());
 function read(){try{return JSON.parse(localStorage.getItem(storageKey())||'null')||memory.get(storageKey())||{weeks:{}}}catch(_){return memory.get(storageKey())||{weeks:{}}}}
 function write(pref,requireDurable=false){try{localStorage.setItem(storageKey(),JSON.stringify(pref));memory.set(storageKey(),pref);return true}catch(_){if(!requireDurable)memory.set(storageKey(),pref);return false}}
 function valid(p){return p&&p.id&&!p.archived&&!W.unvrslIsDeletedProgram?.(p)&&!p.isFreeWorkout&&!p.isClientFreeWorkout&&p.intakeDraft?.status!=='review'}
 function available(){
   if(!safeAccount())return [];
   if(client()){
     if(W.__unvrslClientRuntimeUserIdV519!==owner())return [];
     return (W.unvrslArcadeClientPrograms?.()||[]).filter(x=>valid(x.p)).map(x=>({...x,id:String(x.id),kind:x.kind==='remote'?'remote':'program',primary:x.key===S().clientPrimaryProgramKey})).filter(x=>x.weeks>0);
   }
   if(!trainer())return [];
   const ps=(S().programs||[]).filter(p=>valid(p)&&Array.isArray(p.weeks)&&p.weeks.length)
     .map(p=>({id:String(p.id),key:String(p.id),name:p.name||'Программа',p,kind:'program',weeks:p.weeks.length,primary:String(p.id)===String(S().primaryProgramId)}));
   if(!S().builtinProgramHidden&&routines().length)ps.unshift({id:BUILTIN,key:BUILTIN,name:W.unvrslBuiltInProgramName?.()||S().builtinProgramName||'Встроенный цикл · 8 недель',kind:'builtin',weeks:Math.max(...routines().map(r=>Number(r.w)||1)),primary:S().primaryProgramId===BUILTIN});
   return ps;
 }
 function selected(){
   const ps=available(),pref=read();
   const known=client()?S().clientLastProgramKey:S().startProgramId;
   return ps.find(x=>x.key===pref.program)||ps.find(x=>x.key===String(known||''))||ps.find(x=>x.primary)||ps[0]||null;
 }
 function savedWeek(p){
   const pref=read(),legacy=client()?S().clientProgramWeeks?.[p.key]:(S().startProgramWeeks?.[p.id]||S().primaryProgramWeeks?.[p.id]||(p.kind==='builtin'?S().week:1));
   const n=NUM(pref.weeks?.[p.key]??legacy)||1;return Math.max(1,Math.min(p.weeks,Math.trunc(n)));
 }
 function profile(p,index){
   if(p.kind==='program')return p.p.weeks[index]||{};
   if(p.kind==='builtin')return W.WorkoutDomain?.weekProfiles?.[index+1]||{};
   return {};
 }
 function weekNo(p,index){return p.kind==='remote'?p.weekNumbers?.[index]||index+1:index+1}
 function profileLabels(p,index){
   const w=profile(p,index),v=w.weeklyLoadProfile||w;
   let lo=NUM(w.intensityMin??w.weekIntensityMin??w.intensity?.min??v.pct?.[0]),hi=NUM(w.intensityMax??w.weekIntensityMax??w.intensity?.max??v.pct?.[1]);
   if(!(lo>0))lo=null;if(!(hi>0))hi=null;if(lo!=null&&lo<=1)lo*=100;if(hi!=null&&hi<=1)hi*=100;
   const pct=range(lo,hi),rpe=range(NUM(w.rpeMin??w.weekRpeMin??v.rpe?.[0]),NUM(w.rpeMax??w.weekRpeMax??v.rpe?.[1]));
   return {pct:pct?pct+'%':'',rpe:rpe?'RPE '+rpe:'',focus:w.focus||w.name||''};
 }
 function days(p,index){
   if(p.kind==='program')return (p.p.weeks[index]?.days||[]).map((d,j)=>({id:String(d.id||''),index:j,name:d.name||'День '+(j+1),count:(d.ex||[]).length+(d.conditioning||[]).length,effort:W.unvrslDayEffortV545?.summary(p.p.weeks[index],d)||'RPE по упражнениям'}));
   const rows=p.kind==='builtin'?routines():p.p?.snapshot?.routines||[];
   return rows.map((r,j)=>({r,j})).filter(({r})=>(Number(r.w)||1)===Number(weekNo(p,index))).map(({r,j})=>({id:String(r.c||''),index:j,code:String(r.c||''),routineName:String(r.t||''),name:[r.c,r.t].filter(Boolean).join(' · ')||'Тренировка',count:(r.e||[]).length,effort:W.unvrslDayEffortV545?.summary(profile(p,index),{e:r.e||[]})||'RPE по упражнениям'}));
 }
 const cycleFor=p=>read().cycles?.[p.key]||{number:1,startedAt:0};
 const timestamp=v=>Number.isFinite(Number(v))&&Number(v)>0?Number(v):Date.parse(v)||0;
 // Marks refer only to this run. The workout store stays intact, so the load
 // engine still sees all completed sets and test results from prior cycles.
 function lastSession(p,index,d){
   const since=Number(cycleFor(p).startedAt)||0;
   const sessions=(S().sessions||[]).filter(s=>(!since||timestamp(s.started||s.ended)>=since)&&s.ended&&!s.pendingCompletion&&!s.cancelled&&(!s.userId||String(s.userId)===owner())&&Number(s.w)===Number(weekNo(p,index)));
   const matches=sessions.filter(s=>p.kind==='program'?d.id&&String(s.programId||'')===p.id&&String(s.programDayId||'')===d.id:p.kind==='remote'?String(s.planId||'')===p.id&&String(s.c||'')===d.code:!s.planId&&(!s.programId||s.programId===BUILTIN)&&String(s.c||'')===d.code&&(s.builtinCycle===true||String(s.name||'')===d.routineName));
   const current=matches.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||Number(b.ended||0)-Number(a.ended||0))[0];
   if(!current?.date)return '';const date=String(current.date).slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(date)?date.slice(8,10)+'.'+date.slice(5,7):'';
 }
 function canRestart(p){
   if(!p||S().current||savedWeek(p)!==p.weeks)return false;
   const final=days(p,p.weeks-1).filter(d=>d.count>0);
   return final.length>0&&final.every(d=>lastSession(p,p.weeks-1,d));
 }
 function restart(p){
   const fresh=available().find(x=>x.key===p?.key);if(!fresh||!canRestart(fresh))return;
   if(!W.confirm('Начать новый цикл с первой недели? Старые тренировки и результаты проходки останутся в истории. Автовес учтёт их; заданные веса изменяются только вручную.'))return;
   const old=read(),cycle=cycleFor(fresh);
   const next={...old,program:fresh.key,weeks:{...(old.weeks||{}),[fresh.key]:1},cycles:{...(old.cycles||{}),[fresh.key]:{number:(Number(cycle.number)||1)+1,startedAt:Date.now()}}};
   if(!write(next,true))return W.toast?.('Не удалось сохранить новый цикл на этом устройстве');
   rerender();W.requestAnimationFrame?.(()=>{try{(W.unvrslScrollTo||W.scrollTo)(0,0)}catch(_){}});
 }
 const act=(action,label,cls='btn',attrs='')=>'<button type="button" class="'+cls+'" data-classic-action="'+action+'" '+attrs+'>'+label+'</button>';
 function render(root,tabs){
   if(!root||!safeAccount())return false;
   const p=selected(),loading=client()&&W.__unvrslClientRuntimeUserIdV519!==owner();
   const free=act('free','＋ Свободная тренировка','btn full classic-free');
   if(!p){
     root.innerHTML=tabs+'<section class="classic-card"><h2>'+(loading?'Загружаем программу':'Нет доступных программ')+'</h2><p class="muted">'+(loading?'Подождите, пока появится назначенный план.':'Выберите или добавьте программу в разделе «План».')+'</p>'+act('plan','Мой план','btn primary full')+'</section>'+free;return true
   }
   const w=savedWeek(p),index=w-1,week=profileLabels(p,index),cycle=cycleFor(p);
   const currentDays=days(p,index),doneCount=currentDays.filter(d=>lastSession(p,index,d)).length;
   const weeks=p.weeks<=12?'<div class="classic-weeks" role="group" aria-label="Недели программы">'+Array.from({length:p.weeks},(_,i)=>{
     const x=profileLabels(p,i),weekDays=days(p,i),done=weekDays.filter(d=>lastSession(p,i,d)).length;
     return act('week','<b class="classic-week-title">W'+weekNo(p,i)+(done>0?'<span class="classic-week-count" aria-label="Выполнено '+done+' из '+weekDays.length+'">'+(done===weekDays.length?'✓':done+'/'+weekDays.length)+'</span>':'')+'</b>'+(x.pct?'<span>'+es(x.pct)+'</span>':'')+(x.rpe?'<small>'+es(x.rpe)+'</small>':''),'classic-week'+(i===index?' on':''),'data-week="'+(i+1)+'" aria-pressed="'+(i===index)+'"')
   }).join('')+'</div>':'<label class="classic-week-select">Неделя <select data-classic-week-select aria-label="Неделя программы">'+Array.from({length:p.weeks},(_,i)=>'<option value="'+(i+1)+'" '+(i===index?'selected':'')+'>W'+weekNo(p,i)+'</option>').join('')+'</select></label>';
   const rows=currentDays.map(d=>{
     const last=lastSession(p,index,d);
     return '<div class="classic-day'+(last?' completed':'')+'"><div><b>'+es(d.name)+'</b><small>'+es(d.effort)+' · '+countLabel(d.count)+'</small>'+(last?'<span class="classic-history">✓ Выполнено · '+es(last)+'</span>':'')+'</div>'+act('day','Старт','btn primary classic-start-btn','data-day-index="'+d.index+'"'+(!d.count?' disabled':''))+'</div>'
   }).join('');
   const label=p.primary?'ОСНОВНАЯ ПРОГРАММА':p.kind==='builtin'?'ВСТРОЕННАЯ ПРОГРАММА':client()?'НАЗНАЧЕННАЯ ПРОГРАММА':'ВЫБРАННАЯ ПРОГРАММА';
   root.innerHTML=tabs+'<section class="classic-card classic-program"><div><small>'+label+'</small><h2>'+es(p.name)+'</h2><p>'+p.weeks+' нед. · W'+weekNo(p,index)+(cycle.number>1?' · Цикл '+cycle.number:'')+'</p></div>'+act('program','Сменить <span aria-hidden="true">⌄</span>','btn classic-change')+'</section>'+
    '<section class="classic-card"><header class="classic-heading"><b>Неделя '+weekNo(p,index)+' из '+p.weeks+'</b><small>Свободный выбор</small></header>'+weeks+(p.weeks>12&&(week.pct||week.rpe)?'<p class="muted">'+es([week.pct,week.rpe].filter(Boolean).join(' · '))+'</p>':'')+(week.focus&&week.focus!==p.name?'<p class="classic-focus">'+es(week.focus)+'</p>':'')+'</section>'+
    '<section class="classic-card classic-days"><header class="classic-heading"><b>Выбрать тренировку</b><small class="classic-week-status">'+doneCount+' из '+currentDays.length+' выполнено</small></header>'+(rows||'<p class="muted">В этой неделе нет тренировок. Выберите другую неделю.</p>')+'</section>'+(canRestart(p)?'<section class="classic-card classic-new-cycle"><b>Финальная неделя завершена</b><p>Начни новый цикл с W1. Автовес учтёт результаты проходки и актуальную историю.</p>'+act('restart-cycle','Начать новый цикл','btn primary full')+'</section>':'')+free;
   return true
 }
 function remember(p,w){
   const old=read(),weeks={...(old.weeks||{}),[p.key]:w};write({...old,program:p.key,weeks});
 }
 function rerender(){if(!S().current&&W.UNVRSLArcade?.mode()==='classic'&&D.getElementById('start')?.classList.contains('active')){W.UNVRSLArcade.install?.();W.startPage?.()}}
 function programSheet(){
   const list=available(),p=selected();
   const sorted=[...list].sort((a,b)=>Number(b.key===p?.key)-Number(a.key===p?.key)||Number(b.primary)-Number(a.primary));
   W.modal?.('<div class="sheet-grabber"></div><div class="row between"><h2>Выбрать программу</h2><button class="btn tiny" onclick="closeModal()" aria-label="Закрыть">✕</button></div>'+
     (list.length>5?'<input type="search" class="classic-search" placeholder="Поиск программы" aria-label="Поиск программы">':'')+
     '<div class="classic-program-list">'+sorted.map(x=>act('choose-program','<span><b>'+es(x.name)+'</b><small>'+x.weeks+' нед.'+(x.primary?' · Основная':'')+'</small></span><i>'+(x.key===p?.key?'✓':'›')+'</i>','classic-program-option'+(x.key===p?.key?' on':''),'data-program-key="'+es(x.key)+'"'+ ' aria-pressed="'+(x.key===p?.key)+'"')).join('')+'</div>')
 }
 function start(p,idx){
   if(S().current)return W.nav?.('start');
   const fresh=available().find(x=>x.key===p.key);if(!fresh)return W.toast?.('Программа больше недоступна');
   const w=savedWeek(fresh),d=days(fresh,w-1).find(x=>x.index===idx);if(!d||!d.count)return;
   remember(fresh,w);
   // Synchronize legacy picker selection only on deliberate start; the saved
   // workout is still created by the original preparation/authorization path.
   if(client()){
     S().clientLastProgramKey=fresh.key;S().clientProgramWeeks={...(S().clientProgramWeeks||{}),[fresh.key]:w};
     try{W.save?.()}catch(_){}
   }else{
     S().startProgramId=fresh.id;S().startProgramWeeks={...(S().startProgramWeeks||{}),[fresh.id]:w};
     if(fresh.kind==='builtin')S().week=w;
     try{W.save?.()}catch(_){}
   }
   if(fresh.kind==='remote')return W.beginRemotePlan?.(fresh.id,d.index);
   if(fresh.kind==='builtin')return W.preview?.(weekNo(fresh,w-1),d.code);
   if(typeof W.previewPrimaryProgramDay==='function')return W.previewPrimaryProgramDay(fresh.id,w-1,d.index);
   return W.beginProgramDay?.(fresh.id,w-1,d.index)
 }
 D.addEventListener('click',event=>{
   const b=event.target.closest?.('[data-classic-action]');if(!b||b.disabled||(!b.closest('#start')&&!b.closest('#sheet')))return;
   if(!safeAccount()||W.UNVRSLArcade?.mode()!=='classic')return;
   event.preventDefault();if(S().current){W.closeModal?.();return W.nav?.('start')}
   const action=b.dataset.classicAction,p=selected();
   if(action==='plan')return W.nav?.('plan');
   if(action==='free'){if(typeof W.clientFreeWorkoutOpenV334==='function')return W.clientFreeWorkoutOpenV334();return W.nav?.('plan')}
   if(action==='program')return programSheet();
   if(action==='choose-program'){
     const choice=available().find(x=>x.key===b.dataset.programKey);if(!choice)return W.toast?.('Программа больше недоступна');
     remember(choice,savedWeek(choice));W.closeModal?.();rerender();return
   }
   if(!p)return;
   if(action==='week'){
     const w=Number(b.dataset.week);if(!Number.isInteger(w)||w<1||w>p.weeks)return;
     remember(p,w);rerender();return
   }
   if(action==='restart-cycle')return restart(p);
   if(action==='day')return start(p,Number(b.dataset.dayIndex));
 });
 D.addEventListener('change',e=>{if(!e.target.matches?.('[data-classic-week-select]'))return;const p=selected(),w=Number(e.target.value);if(!S().current&&p&&w>=1&&w<=p.weeks){remember(p,w);rerender()}});
 D.addEventListener('input',e=>{if(!e.target.matches?.('.classic-search'))return;const q=String(e.target.value||'').toLocaleLowerCase('ru').trim();e.target.closest('#sheet')?.querySelectorAll('.classic-program-option').forEach(b=>b.hidden=!b.textContent.toLocaleLowerCase('ru').includes(q))});
 W.UNVRSLClassicStart={render,available,selected,savedWeek,days,profileLabels};
})();
