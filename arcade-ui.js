'use strict';
(()=>{
 const W=window,D=document,A=W.UNVRSLArcadeDomain;
 if(!A||W.UNVRSLArcade)return;
 const S=()=>W.st||{}, user=()=>String(W.cloud?.user?.id||S().accountOwnerId||'local');
 const trainer=()=>!!W.unvrslTrainerMode?.();
 const isClient=()=>!!W.cloud?.user&&!trainer();
 const safeAccount=()=>!W.cloud?.user||!S().accountOwnerId||String(S().accountOwnerId)===String(W.cloud.user.id);
 const key=()=> 'unvrsl-arcade-ui-v1:'+encodeURIComponent(user());
 const memory=new Map();
 const read=()=>{try{return JSON.parse(localStorage.getItem(key())||'null')||memory.get(key())||{mode:'classic',programs:{}}}catch(_){return memory.get(key())||{mode:'classic',programs:{}}}};
 function write(next){memory.set(key(),next);try{localStorage.setItem(key(),JSON.stringify(next))}catch(_){}}
 const mode=()=>read().mode==='arcade'?'arcade':'classic';
 const es=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const routines=()=>{try{return typeof ROUTINES!=='undefined'?ROUTINES:W.UNVRSL_ROUTINES||[]}catch(_){return W.UNVRSL_ROUTINES||[]}};
 const today=()=>typeof W.iso==='function'?W.iso():new Date().toLocaleDateString('sv-SE');
 const reg=()=>{try{return typeof workoutRegistry!=='undefined'?workoutRegistry:W.WorkoutDomain.registry(W.UNVRSL_EXERCISES||[])}catch(_){return undefined}};
 const eligible=p=>p&&p.id&&!p.archived&&!p.isFreeWorkout&&!p.isClientFreeWorkout&&!W.unvrslIsDeletedProgram?.(p)&&p.intakeDraft?.status!=='review';
 const BUILTIN='__builtin_cycle__';
 const ui={owner:null,view:'week',viewWeek:null,summary:null};
 function refreshOwner(){if(ui.owner!==user()){ui.owner=user();ui.view='week';ui.viewWeek=null;ui.summary=null}}
 function programs(){
   if(!safeAccount()||!W.cloud?.user)return [];
   if(isClient()){
     // Reuse the exact current authenticated assignment picker. Never inspect
     // stale remote assignments, client history belonging to another account,
     // or show trainer-local programs to a client.
     if(W.__unvrslClientRuntimeUserIdV519!==user())return [];
     return (W.unvrslArcadeClientPrograms?.()||[]).filter(x=>eligible(x.p)).map(x=>({
       key:x.key,p:x.p,kind:x.kind==='remote'?'remote':'program',
       plan:A.normalizeProgram(x.p,x.kind==='remote'?'remote':'program',x.p?.snapshot?.routines||[])
     })).filter(x=>x.plan?.weeks.length);
   }
   if(!trainer())return [];
   const ps=(S().programs||[]).filter(p=>eligible(p)&&!p.assignedUserId&&!p.clientId&&(!p.ownerUserId||String(p.ownerUserId)===user())&&Array.isArray(p.weeks)&&p.weeks.length)
     .map(p=>({key:String(p.id),p,kind:'program',plan:A.normalizeProgram(p)}));
   if(!S().builtinProgramHidden&&routines().length){
     const p={id:BUILTIN,name:W.unvrslBuiltInProgramName?.()||S().builtinProgramName||'Встроенный цикл'};
     ps.unshift({key:BUILTIN,p,kind:'builtin',plan:A.normalizeProgram(p,'builtin',routines())})
   }
   return ps.filter(x=>x.plan?.weeks.length);
 }
 function selected(){
   const ps=programs(),selectedKey=isClient()?S().clientPrimaryProgramKey:S().primaryProgramId;
   return ps.find(x=>x.key===String(selectedKey||''))||ps[0]||null
 }
 function model(){
   refreshOwner();const p=selected();if(!p)return null;
   const pref=read();let stored=pref.programs?.[p.key];
   let defaultWeek=isClient()?S().clientProgramWeeks?.[p.key]:(p.kind==='builtin'?S().week:S().primaryProgramWeeks?.[p.key]||S().startProgramWeeks?.[p.key]);
   const selectedIndex=Number.isInteger(stored)?stored:Number.isInteger(stored?.selectedIndex)?stored.selectedIndex:Math.max(0,Number(defaultWeek||1)-1);
   // Undated programs use a local calendar anchor; a completely missed week can
   // still pass after seven days. No separate program data is saved or synced.
   if(mode()==='arcade'&&!stored?.anchorDate){
     const initial=A.derive(p.plan,S().sessions||[],{owner:user(),today:today(),selectedIndex,domain:W.WorkoutDomain,registry:reg(),calendar:S().calendarPlans});
     if(initial){stored={selectedIndex,anchorIndex:initial.current,anchorDate:today()};write({...pref,programs:{...(pref.programs||{}),[p.key]:stored}})}
   }
   const result=A.derive(p.plan,S().sessions||[],{owner:user(),today:today(),selectedIndex,anchorDate:stored?.anchorDate,anchorIndex:stored?.anchorIndex,domain:W.WorkoutDomain,registry:reg(),calendar:S().calendarPlans});
   if(result){result.entry=p;return result}return null;
 }
 const glyph={check:'M5 12l4 4L19 6',play:'M8 5l12 7-12 7z',lock:'M6 11h12v10H6z M8 11V7a4 4 0 018 0v4',trophy:'M6 3h12v8q0 6-6 6t-6-6z M6 5H2v4q0 4 4 4 M18 5h4v4q0 4-4 4 M12 17v4 M7 21h10',arrow:'M4 12h16 M14 6l6 6-6 6',back:'M20 12H4 M10 6l-6 6 6 6'};
 const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[k]+'"/></svg>';
 // Four transparent PNG atlases (14 poses per character). Each tile has
 // the same 320px canvas; CSS only changes background position, no network fetch
 // or animation work during a pose change.
 const poses=Object.freeze({"kettlebell":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","lift","squat","coach","stretch","medal","encourage"],"plate":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","roll","spotter","cheer","balance","record","highfive"],"shaker":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","water","protein","meal","sleep","checklist","refill"],"sneaker":["normal","ready","celebrate","focus","surprise","tired","recovery","trophy","sprint","jump","warmup","finish","cooldown","laces"]});
 const rotation=(week,choices,salt=0)=>choices[(Number(week||0)+Number(String(today()).slice(-2)||0)+salt)%choices.length];
 function mascot(who,state,cls=''){
   const states=poses[who];if(!states)return '';
   const i=Math.max(0,states.indexOf(state)),x=(i%4)*100/3,y=Math.floor(i/4)*100/3;
   return '<span class="arcade-mascot '+cls+'" aria-hidden="true" style="background-image:url(assets/arcade/'+who+'.png?v=825);background-position:'+x+'% '+y+'%"></span>';
 }

 const act=(action,label,cls='btn',attrs='')=>'<button type="button" class="'+cls+'" data-arcade-action="'+action+'" '+attrs+'>'+label+'</button>';
 function tabs(){return '<div class="arcade-tabs" role="group" aria-label="Режим тренировок">'+act('classic','Классика','arcade-tab'+(mode()==='classic'?' current':''),'aria-pressed="'+(mode()==='classic')+'"')+act('arcade','Аркада','arcade-tab'+(mode()==='arcade'?' current':''),'aria-pressed="'+(mode()==='arcade')+'"')+'</div>'}
 function progress(n,total){return '<div class="arcade-progress" role="progressbar" aria-valuenow="'+n+'" aria-valuemax="'+Math.max(1,total)+'" aria-label="Выполнено"><i style="width:'+Math.min(100,total?n/total*100:0)+'%"></i></div>'}
 const countLabel=n=>n+' '+(n%100>=11&&n%100<=14?'упражнений':n%10===1?'упражнение':n%10>=2&&n%10<=4?'упражнения':'упражнений');
 function dateLabel(date){if(!date)return '';try{return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short'}).format(new Date(date+'T12:00:00'))}catch(_){return date}}
 function route(m){
   const w=m.week;
   const rows=w.days.map((d,i)=>{
     const active=!m.futureWeek&&!m.futureDay&&m.next?.id===d.id;
     const later=!!(d.date&&d.date>today());
     const label=d.done?(d.result.work<d.plannedSets?'Записано · часть подходов':'Выполнено'):later?'Запланировано · '+dateLabel(d.date):active?'Следующая · '+countLabel(d.count):countLabel(d.count);
     const kind=d.done?'check':active?'play':later?'lock':'play';
     return '<li class="arcade-stop '+(d.done?'done':active?'next':'')+'">'+act('day','<span class="arcade-node">'+icon(kind)+'</span><span class="arcade-stop-label"><b>'+es(d.name)+'</b><small>'+es(label)+'</small></span>','arcade-stop-button','data-day-index="'+i+'"'+(!d.done&&(later||m.futureWeek)?' disabled':''))+(active?mascot('sneaker',rotation(w.n,['sprint','warmup','laces','jump'],i),'arcade-friend'):'')+'</li>'
   }).join('');
   const complete=w.complete||!w.total;
   return '<div class="arcade-week-header"><b>Маршрут недели</b>'+act('map','Все недели ›','arcade-link')+'</div>'+
     '<ol class="arcade-route">'+rows+'<li class="arcade-stop '+(complete?'done':'')+'">'+act('summary','<span class="arcade-node">'+icon('trophy')+'</span><span class="arcade-stop-label"><b>Итог недели</b><small>'+(complete?'Посмотреть результат':w.completed?'Текущий результат':'После тренировки')+'</small></span>','arcade-stop-button','')+'</li></ol>';
 }
 function weekMarkup(m){
   const w=m.week,complete=w.complete,rest=m.futureWeek||m.futureDay;
   const state=complete?rotation(w.n,['medal','celebrate','trophy']):rest?rotation(w.n,['sleep','water','refill','meal','protein','checklist']):w.completed?rotation(w.n,['coach','encourage','stretch','lift','squat']):rotation(w.n,['coach','lift','squat','ready','focus']);
   const label=m.finished?'Кампания завершена':complete?'Неделя завершена':rest?'Следующая '+dateLabel(m.next?.date||w.start):'Следующая тренировка';
   return '<section class="arcade-hero"><div><small>ТВОЯ КАМПАНИЯ</small><h2>Неделя '+w.n+' из '+m.weeks.length+'</h2><p>'+es(m.plan.name)+'</p>'+progress(w.completed,w.total)+'<strong>'+w.completed+' из '+w.total+' тренировок</strong></div><div class="arcade-picture">'+mascot(rest?'shaker':'kettlebell',state)+'</div></section>'+route(m)+
     '<section class="arcade-card arcade-bottom"><small>'+es(label)+'</small>'+
      (complete||!w.total?act('summary','Посмотреть итоги '+icon('arrow'),'btn primary full'):rest?act('map','Карта кампании','btn full'):act('next','Начать тренировку '+icon('arrow'),'btn primary full'))+'</section>';
 }
 function mapMarkup(m){
   const rows=m.weeks.map((w,i)=>{
     const active=i===m.current,unlocked=i<=m.current||(w.start?w.start<=today():i===m.current+1&&m.nextWeekOpen);
     const status=w.complete?'Пройдена':active?'Текущая':unlocked?'Доступна':dateLabel(w.start)||'По плану';
     return '<li class="arcade-map-row '+(active?'active':'')+'">'+act('view-week','<span class="arcade-node">'+icon(w.complete?'check':active||unlocked?'play':'lock')+'</span><span><b>Неделя '+w.n+'</b><small>'+es(status)+' · '+w.completed+'/'+w.total+'</small></span>','arcade-map-btn','data-week-index="'+i+'"'+(!unlocked?' disabled':''))+'</li>'
   }).join('');
   return '<div class="arcade-week-header">'+act('back',icon('back')+' Аркада','arcade-link')+'<b>Карта кампании</b></div><section class="arcade-card"><h2>Твой маршрут</h2><p>'+es(m.plan.name)+'</p><strong>'+m.completedWeeks+' из '+m.weeks.length+' недель завершено</strong>'+progress(m.completedWeeks,m.weeks.length)+'</section><ol class="arcade-map">'+rows+'</ol><div class="arcade-note">Новые недели открываются по плану. Один пропуск не прерывает кампанию.</div>';
 }
 function summaryMarkup(m){
   const w=m.week,full=w.complete,known=w.repKnown>0;
   const status=full?'Неделя пройдена!':'Итоги недели';
   return '<section class="arcade-card arcade-celebrate"><small>'+ (full?'НЕДЕЛЯ '+w.n+' ЗАВЕРШЕНА':'НЕДЕЛЯ '+w.n+' · ПРОГРЕСС')+'</small>'+mascot(full?'kettlebell':'plate',full?rotation(w.n,['trophy','medal','celebrate']):rotation(w.n,['cheer','highfive','balance','record','spotter','roll']))+'<h2>'+status+'</h2><p>'+(full?'Результаты сохранены.':'Все записанные тренировки учтены.')+'</p></section>'+
     '<section class="arcade-card arcade-metrics"><div><span>Тренировки</span><b>'+w.completed+' / '+w.total+'</b></div><div><span>Рабочие подходы</span><b>'+w.work+' / '+w.plannedSets+'</b></div><div><span>Цели по повторениям</span><b>'+(known?w.repMet+' / '+w.repKnown:'—')+'</b></div></section>'+
     '<div class="arcade-note arcade-feedback">'+mascot('plate',full?rotation(w.n,['record','highfive','cheer']):rotation(w.n,['balance','spotter','roll','normal']))+'<div><b>Прогресс сохранён</b><p>Автовес и прописанные тренером веса работают как обычно. Невыполненные цели не блокируют следующую неделю.</p></div></div>'+
     '<section class="arcade-card">'+(m.nextWeek?'<b>Дальше · Неделя '+m.nextWeek.n+'</b><p>'+es(m.nextWeekOpen?'Следующую неделю можно открыть.':(m.nextWeek.start?'По плану: '+dateLabel(m.nextWeek.start):'Откроется после завершения или новой недели.'))+'</p>':full?'<b>Кампания завершена</b>':'<b>Последняя неделя</b>')+
       (m.nextWeek&&m.nextWeekOpen?act('advance','К следующей неделе '+icon('arrow'),'btn primary full'):act('back','К маршруту','btn full'))+'</section>';
 }
 function noPlan(){
   return '<section class="arcade-card arcade-empty">'+mascot('shaker','checklist')+'<h2>Пока нет программы</h2><p>'+(isClient()?'Выбери назначенную тренером программу. Свободные тренировки остаются в Классике.':'Выбери основную программу, чтобы увидеть маршрут.')+'</p>'+act('pick','Выбрать тренировку','btn primary full')+act('plan','Мой план','btn full')+'</section>';
 }
 function renderArcade(root){
   const m=model();let html='';
   if(!m)html=noPlan();
   else {
     const viewIndex=ui.viewWeek!=null?Math.max(0,Math.min(m.weeks.length-1,ui.viewWeek)):m.current;
     const viewWeek=m.weeks[viewIndex],viewModel=viewIndex===m.current?m:{...m,week:viewWeek,current:viewIndex,next:viewWeek.days.find(d=>!d.done)||null,futureWeek:!!(viewWeek.start&&viewWeek.start>today()),futureDay:false,nextWeek:m.weeks[viewIndex+1]||null,nextWeekOpen:!!m.weeks[viewIndex+1]&&(viewIndex<m.current||m.weeks[viewIndex+1].start&&m.weeks[viewIndex+1].start<=today()||viewWeek.complete||!viewWeek.total),finished:viewIndex===m.weeks.length-1&&viewWeek.complete};
     html=ui.view==='map'?mapMarkup(m):ui.view==='summary'?summaryMarkup(viewModel):weekMarkup(viewModel);
   }
   root.innerHTML=tabs()+'<div class="arcade-content">'+html+'</div>';
 }
 function openStart(){refreshOwner();install();if(!S().current){ui.view='week';ui.viewWeek=null}return W.nav?.('start')}
 function classic(root){
   // For clients the classic page previously opened the picker directly.
   // Preserve the actual authenticated picker, not an alternate workout start.
   if(isClient()&&!root.querySelector('[data-arcade-action="pick"]')){
     const card=root.querySelector('.card');if(card)card.insertAdjacentHTML('beforeend',act('pick','Выбрать тренировку','btn primary full'));
   }
   if(!root.querySelector('.arcade-tabs'))root.insertAdjacentHTML('afterbegin',tabs());
 }
 function install(){
   const base=W.startPage;if(typeof base!=='function'||base.__arcadeWrapper)return;
   const wrapped=function(){
     refreshOwner();
     // The existing active-workout entry point owns the DOM, input nodes,
     // timers, pending completion and every training recommendation.
     if(S().current||!W.cloud?.user||!safeAccount())return base.apply(this,arguments);
     const root=D.getElementById('start');if(!root)return base.apply(this,arguments);
     if(mode()==='arcade'){renderArcade(root);return}
     if(W.UNVRSLClassicStart?.render(root,tabs()))return;
     const result=base.apply(this,arguments);classic(root);return result
   };
   Object.assign(wrapped,base);wrapped.__arcadeWrapper=true;W.startPage=wrapped;try{startPage=wrapped}catch(_){}
 }
 function rerender(){if(!S().current&&D.getElementById('start')?.classList.contains('active')){install();W.startPage?.()}}
 function startDay(m,idx){
   if(S().current)return W.nav?.('start');
   const d=m.week.days[idx];if(!d)return;
   if(d.done){if(d.result?.session?.id)W.openWorkoutSummaryV596?.(d.result.session.id);return}
   if(m.futureWeek||d.date&&d.date>today())return W.toast?.('Эта тренировка запланирована позже');
   // Revalidate the chosen source immediately before dispatch.
   if(!programs().some(p=>p.key===m.entry.key))return W.toast?.('Программа больше недоступна');
   const p=m.entry;
   if(p.kind==='program'){
     if(typeof W.previewPrimaryProgramDay==='function')return W.previewPrimaryProgramDay(p.plan.id,m.week.index,d.index);
     return W.beginProgramDay?.(p.plan.id,m.week.index,d.index);
   }
   if(p.kind==='remote')return W.beginRemotePlan?.(p.plan.id,d.index);
   if(p.kind==='builtin')return typeof W.startPickedBuiltin==='function'?W.startPickedBuiltin(m.week.n,encodeURIComponent(d.code)):W.preview?.(m.week.n,d.code);
 }
 function viewModel(m){
   if(ui.viewWeek==null||ui.viewWeek===m.current)return m;
   const w=m.weeks[ui.viewWeek];if(!w)return m;
   return {...m,week:w,current:ui.viewWeek,next:w.days.find(d=>!d.done)||null,futureWeek:!!(w.start&&w.start>today()),nextWeek:m.weeks[ui.viewWeek+1]||null,nextWeekOpen:!!m.weeks[ui.viewWeek+1]&&(ui.viewWeek<m.current||m.weeks[ui.viewWeek+1].start&&m.weeks[ui.viewWeek+1].start<=today()||w.complete||!w.total)};
 }
 D.addEventListener('click',event=>{
   const b=event.target.closest?.('[data-arcade-action]');if(!b||b.disabled)return;
   const action=b.dataset.arcadeAction;if(!b.closest('#start')&&!b.closest('#sheet'))return;
   event.preventDefault();
   refreshOwner();
   if(action==='classic'||action==='arcade'){
     if(S().current)return W.nav?.('start');
     write({...read(),mode:action});ui.view='week';ui.viewWeek=null;rerender();return
   }
   if(action==='pick')return isClient()?W.unvrslClientStartV519?.():W.quick?.();
   if(action==='plan')return W.nav?.('plan');
   if(S().current)return W.nav?.('start');
   const m=model();if(!m){rerender();return}
   if(action==='map'){ui.view='map';ui.viewWeek=null;rerender();return}
   if(action==='back'){ui.view='week';ui.viewWeek=null;W.closeModal?.();rerender();return}
   if(action==='view-week'){
     const idx=Number(b.dataset.weekIndex),w=m.weeks[idx];if(!w||idx>m.current&&!(w.start?w.start<=today():idx===m.current+1&&m.nextWeekOpen))return;
     ui.viewWeek=idx;ui.view='week';rerender();return;
   }
   if(action==='summary'){ui.view='summary';W.closeModal?.();rerender();return}
   const v=viewModel(m);
   if(action==='day')return startDay(v,Number(b.dataset.dayIndex));
   if(action==='next'){const idx=v.week.days.indexOf(v.next);if(idx>=0)return startDay(v,idx)}
   if(action==='advance'&&v.nextWeekOpen&&v.nextWeek){
     const pref=read(),previous=pref.programs?.[v.entry.key]||{},programs={...(pref.programs||{}),[v.entry.key]:{...previous,selectedIndex:v.nextWeek.index,anchorIndex:v.nextWeek.index,anchorDate:today()}};
     write({...pref,programs});ui.view='week';ui.viewWeek=v.nextWeek.index;rerender()
   }
 });
 // The summary modal is never replaced. Offer a single explicit return to the
 // campaign only after a real matching session was durably saved.
 W.addEventListener('unvrsl:workout-completed',e=>{
   if(mode()!=='arcade'||S().current)return;
   const m=model(),id=String(e.detail?.sessionId||'');
   const wi=m?.weeks.findIndex(w=>w.days.some(d=>String(d.result?.session.id||'')===id));
   if(wi==null||wi<0)return;
   ui.viewWeek=wi;ui.view=m.weeks[wi].complete?'summary':'week';
   rerender();
   const sheet=D.getElementById('sheet');
   if(sheet&&D.getElementById('modal')?.classList.contains('show')&&!sheet.querySelector('[data-arcade-action="summary"]')){
     const holder=D.createElement('div');holder.className='arcade-summary-return';
     holder.innerHTML=act(m.weeks[wi].complete?'summary':'back',m.weeks[wi].complete?'Итоги недели · Аркада':'Вернуться в Аркаду','btn primary full');
     sheet.append(holder)
   }
 });
 for(const n of ['unvrsl:app-ready','unvrsl:client-ready','unvrsl:storage-hydrated','unvrsl:auth-changed','unvrsl:cloud-modules-settled']){
   W.addEventListener(n,()=>{install();refreshOwner();if(!S().current)rerender()})
 }
 W.addEventListener('click',e=>{if(!S().current&&e.target?.closest?.('.nav button[data-p="start"]'))install()},true);
 W.UNVRSLArcade={openStart,mode,model,install};
 install();
})();
