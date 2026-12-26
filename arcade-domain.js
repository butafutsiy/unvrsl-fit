'use strict';
// The Arcade is a read-only projection of the real plan/history. It never
// awards XP, writes sessions, changes prescribed weights or recommends loads.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLArcadeDomain=api})(typeof window==='undefined'?null:window,()=>{
 const text=v=>String(v??'');
 const int=v=>Number.isFinite(Number(v))?Math.trunc(Number(v)):0;
 const dayDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(text(v).slice(0,10))?text(v).slice(0,10):'';
 const addDays=(v,n)=>{const d=new Date(dayDate(v)+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return '';d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const byDate=(a,b)=>text(a.date).localeCompare(text(b.date))||Number(a.ended||0)-Number(b.ended||0);
 const unique=(list)=>[...new Map(list.filter(v=>v?.id).map(v=>[text(v.id),v])).values()];
 const countExercise=e=>Array.isArray(e.sets)?e.sets.length:(int(e.s)||1);
 function normalizeProgram(p,kind='program',routines=[]){
   if(!p||!p.id)return null;
   const source=kind==='program'?(p.weeks||[]).map((w,i)=>({n:i+1,name:w.focus||w.name||'',days:(w.days||[]).map((d,j)=>({id:text(d.id),name:d.name||'День '+(j+1),date:dayDate(d.date),index:j,ex:d.ex||[],conditioning:d.conditioning||[]}))})):
     [...new Set(routines.map(r=>int(r.w)||1))].sort((a,b)=>a-b).map(n=>({n,name:'',days:routines.map((r,j)=>({r,j})).filter(({r})=>(int(r.w)||1)===n).map(({r,j})=>({id:text(r.c),name:[r.c,r.t].filter(Boolean).join(' · ')||'Тренировка',date:dayDate(r.date),index:j,code:text(r.c),routineName:text(r.t),ex:r.e||[],conditioning:[]}))}));
   const weeks=source.map((w,i)=>({...w,index:i,days:w.days.filter(d=>d.id&&(d.ex.length||d.conditioning.length)).map(d=>({...d,plannedSets:d.ex.reduce((sum,e)=>sum+countExercise(e),0),count:d.ex.length+d.conditioning.length}))}));
   return {id:text(p.id),kind,name:p.name||p.title||'Программа',weeks,startDate:p.cycleOptions?.flexibleSchedule?dayDate(p.cycleOptions.startDate):'',created:dayDate(p.created)};
 }
 function identity(plan,week,day,session){
   if(int(session.w)!==week.n)return false;
   if(plan.kind==='program')return text(session.programId)===plan.id&&text(session.programDayId)===day.id;
   if(plan.kind==='remote')return text(session.planId)===plan.id&&text(session.c)===day.code;
   return !session.planId&&(!session.programId||text(session.programId)===plan.id)&&!session.isFreeWorkout&&text(session.c)===day.code&&(session.builtinCycle===true||text(session.name)===day.routineName);
 }
 function evaluateSession(session,domain,registry){
   let work=0,repKnown=0,repMet=0,effortKnown=0,effortMet=0;
   for(const e of session.ex||[])for(const set of e.set||[]){
     if(!domain?.complete(e,set,registry))continue;
     work++;
     // Only stored, independent targets qualify; never infer a target from
     // actual reps. Non-standard methods/time/distance are not comparable.
     if(domain.method(e,set)!=='STANDARD'||['time','distance'].includes(domain.loadType(e,registry)))continue;
     const numberTarget=v=>Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
     const lo=numberTarget(set.targetRepMin??set.rMin??e.repMin),hi=numberTarget(set.targetRepMax??set.rMax??e.repMax),planned=numberTarget(set.plannedReps),label=/^\d+(?:\s*[–—-]\s*\d+)?(?:\s+на\s+ногу)?$/i.test(String(set.targetRepLabel||'').trim());
     if(lo!=null||hi!=null||planned!=null||label){
       const range=label?domain.repRange(e,set):{lo:Math.min(lo??hi??planned,hi??lo??planned),hi:Math.max(lo??hi??planned,hi??lo??planned)},r=domain.performedReps(e,set);
       if(r!=null&&range?.lo!=null){repKnown++;if(r>=range.lo&&r<=range.hi)repMet++}
     }
     const actual=domain.effortRpe(set);
     if(actual!=null&&(set.targetRpeMin!=null||set.targetRirMin!=null||set.targetRpe!=null||e.targetRpeMin!=null||e.targetRirMin!=null||session.programWeekRpeMin!=null)){
       const target=domain.effortTarget(e,set,session);effortKnown++;if(actual>=target.lo&&actual<=target.hi)effortMet++;
     }
   }
   const conditioning=(session.conditioning||[]).some(b=>b.status==='completed'&&b.result);
   return {work,repKnown,repMet,effortKnown,effortMet,valid:work>0||conditioning};
 }
 function derive(plan,sessions,options={}){
   if(!plan?.weeks?.length)return null;
   const today=dayDate(options.today),owner=text(options.owner),domain=options.domain,registry=options.registry;
   const history=unique(sessions||[]).filter(s=>s.ended&&!s.pendingCompletion&&!s.cancelled&&!s.discarded&&(!s.userId||text(s.userId)===owner));
   // Calendar entries carry authoritative manual moves without altering the plan.
   const byDay=new Map(),ignoredDates=new Set();
   for(const [date,entry] of Object.entries(options.calendar||{})){
     if(entry?.removed){ignoredDates.add(date);continue}
     if(plan.kind==='program'&&entry?.kind==='program'&&text(entry.programId)===plan.id){
       const w=plan.weeks[int(entry.weekIndex)],d=w?.days.find(x=>x.index===int(entry.dayIndex));if(d)byDay.set(w.n+':'+d.id,date);
     }else if(plan.kind==='builtin'&&entry?.kind==='builtin')byDay.set(int(entry.week)+':'+text(entry.code),date);
   }
   const worlds=plan.weeks.map((week,i)=>{
     let days=week.days.map(day=>{
       const matches=history.filter(s=>identity(plan,week,day,s)).map(s=>({session:s,...evaluateSession(s,domain,registry)})).filter(s=>s.valid).sort((a,b)=>byDate(a.session,b.session));
       // One slot counts once even if repeated; the most recent saved attempt
       // represents this day's actual work (no stacking repeats).
       const result=matches.at(-1)||null;
       const date=dayDate(byDay.get(week.n+':'+day.id))||(!ignoredDates.has(day.date)?day.date:'');
       return {...day,date,result,done:!!result};
     });
     const dates=days.map(d=>d.date).filter(Boolean).sort(),completed=days.filter(d=>d.done).length;
     const start=dates[0]||(plan.startDate?addDays(plan.startDate,i*7):'');
     const work=days.reduce((a,d)=>a+(d.result?.work||0),0);
     const repKnown=days.reduce((a,d)=>a+(d.result?.repKnown||0),0),repMet=days.reduce((a,d)=>a+(d.result?.repMet||0),0);
     return {...week,days,start,completed,total:days.length,work,plannedSets:days.reduce((a,d)=>a+d.plannedSets,0),repKnown,repMet,complete:days.length>0&&completed===days.length};
   });
   const latest=worlds.reduce((last,w,i)=>w.completed>0?i:last,-1);
   const dated=worlds.reduce((last,w,i)=>w.start&&today&&w.start<=today?i:last,-1);
   const selected=Math.max(0,Math.min(worlds.length-1,int(options.selectedIndex)));
   const anchor=dayDate(options.anchorDate),anchorIndex=Math.max(0,int(options.anchorIndex));
   const elapsedWeeks=anchor&&today?Math.max(0,Math.floor((Date.parse(today)-Date.parse(anchor))/604800000)):0;
   let current=Math.min(worlds.length-1,Math.max(0,latest,dated,selected,anchor?anchorIndex+Math.min(1,elapsedWeeks):0));
   // A dated schedule takes precedence over a future week manually browsed in
   // the classic picker. Never let a user get stuck at a past week.
   if(worlds.some(w=>w.start)){
     const scheduled=Math.max(0,dated,latest);
     current=Math.max(scheduled,Math.min(current,scheduled));
   }else if(latest>=0&&current===latest){
     const first=worlds[latest].days.map(d=>dayDate(d.result?.session.date)).filter(Boolean).sort()[0];
     if(first&&today>=addDays(first,7)&&latest<worlds.length-1)current=latest+1;
   }
   const week=worlds[current],next=week.days.find(d=>!d.done)||null;
   const nextWeek=worlds[current+1]||null;
   const futureWeek=!!(week.start&&today<week.start);
   const futureDay=!!(next?.date&&today<next.date);
   const nextWeekOpen=!!nextWeek&&(nextWeek.start?today>=nextWeek.start:week.complete||!week.total);
   return {plan,weeks:worlds,week,current,next,completedWeeks:worlds.filter(w=>w.complete).length,futureWeek,futureDay,nextWeek,nextWeekOpen,finished:current===worlds.length-1&&week.complete};
 }
 // v827: Arcade completion is a device-local ledger. No ordinary
 // workout history, saved Classic week, calendar date or cloud snapshot
 // participates in game credit. A missed day never becomes completed.
 // Challenge evidence is written only at verified local Arcade completion.
 // Tempo means a prescribed tempo was present on a recorded set, not measured motion.
 function challengeEvidence(session,domain,registry){
   const methods=new Set();let prescribedTempo=false;
   for(const e of session.ex||[])for(const set of e.set||[]){
     if(!domain?.complete(e,set,registry))continue;
     const m=domain.method(e,set);
     if(['DS','SLDR','UNVRSL','FST-7','AMRAP','EMOM','AFAP','HIIT'].includes(m))methods.add(m);
     if(e.superGroup||e.method==='SUPERSET')methods.add('SUPERSET');
     if(!['time','distance'].includes(domain.loadType(e,registry))&&/^\s*\d+\s*[-–—]\s*\d+\s*[-–—]\s*\d+(?:\s*[-–—]\s*\d+)?\s*$/.test(String(set.tempo||e.tempo||'')))prescribedTempo=true;
   }
   const timers=(session.conditioning||[]).filter(b=>b.status==='completed'&&b.result).map(b=>text(b.config?.type||b.type||'TIMER')).filter(Boolean);
   return {methods:[...methods],prescribedTempo,timers:[...new Set(timers)]};
 }
 function completedArcadeRecord(ticket,session,{domain,registry,owner}={}){
   if(!ticket||!session?.id||!session.ended||session.pendingCompletion||session.cancelled||session.discarded||text(ticket.owner)!==text(owner)||text(ticket.sessionId)!==text(session.id)||session.userId&&text(session.userId)!==text(owner))return null;
   if(!identity({id:ticket.planId,kind:ticket.kind},{n:ticket.weekNumber},{id:ticket.dayId,code:ticket.code,routineName:ticket.routineName},session))return null;
   const result=evaluateSession(session,domain,registry);if(!result.valid)return null;
   return {weekNumber:ticket.weekNumber,dayId:ticket.dayId,sessionId:text(session.id),date:dayDate(session.date),completedAt:Number(session.ended)||0,work:result.work,repKnown:result.repKnown,repMet:result.repMet,effortKnown:result.effortKnown,effortMet:result.effortMet,...(validHero(ticket.hero)?{hero:ticket.hero,challengeEvidence:challengeEvidence(session,domain,registry)}:{})};
 }
 function deriveLocal(plan,track={},options={}){
   if(!plan?.weeks?.length)return null;
   const today=dayDate(options.today),records=Array.isArray(track.records)?track.records:[],closed=new Set(Array.isArray(track.closedWeeks)?track.closedWeeks.map(int):[]);
   const worlds=plan.weeks.map(week=>{
     const days=week.days.map(day=>{
       const record=records.filter(r=>int(r.weekNumber)===week.n&&text(r.dayId)===day.id&&r.sessionId).sort((a,b)=>Number(a.completedAt||0)-Number(b.completedAt||0)).at(-1);
       const result=record?{session:{id:text(record.sessionId),date:dayDate(record.date)},hero:validHero(record.hero)?record.hero:null,completedAt:Number(record.completedAt)||0,work:Math.max(0,int(record.work)),repKnown:Math.max(0,int(record.repKnown)),repMet:Math.max(0,int(record.repMet))}:null;
       return {...day,date:'',result,done:!!result};
     });
     const completed=days.filter(d=>d.done).length,total=days.length,first=days.map(d=>dayDate(d.result?.session.date)).filter(Boolean).sort()[0];
     return {...week,days,completed,total,complete:total>0&&completed===total,closed:closed.has(week.n),first,
       work:days.reduce((a,d)=>a+(d.result?.work||0),0),plannedSets:days.reduce((a,d)=>a+d.plannedSets,0),
       repKnown:days.reduce((a,d)=>a+(d.result?.repKnown||0),0),repMet:days.reduce((a,d)=>a+(d.result?.repMet||0),0)};
   });
   let current=0;while(current<worlds.length-1&&worlds[current].closed)current++;
   const week=worlds[current],next=week.days.find(d=>!d.done)||null,nextWeek=worlds[current+1]||null;
   const waited=!!(week.first&&today&&today>=addDays(week.first,7));
   const canAdvanceIncomplete=week.completed>0&&waited;
   return {plan,weeks:worlds,week,current,next,completedWeeks:worlds.filter(w=>w.complete).length,futureWeek:false,futureDay:false,nextWeek,
     nextWeekOpen:!!nextWeek&&(week.complete||!week.total||canAdvanceIncomplete),canAdvanceIncomplete,finished:current===worlds.length-1&&week.complete};
 }
 // Cosmetic progression is earned exclusively from the existing local ledger.
 const heroThresholds=[0,1,3,6,12,24,40,60];
 const heroes=['kettlebell','plate','shaker','sneaker'];
 function validHero(value){return heroes.includes(value)}
 // Legacy v827–840 records had no hero attribution. Retain all previously
 // open rewards as a common baseline, never invent historical ownership.
 // New credits are deduplicated and increase only the hero who started.
 const challenges=[
   {id:'first',name:'Первый шаг',goal:1,description:'Зачти тренировку из Аркады за этого героя.',reward:'Первый рейд'},
   {id:'steady',name:'Ритм команды',goal:3,description:'Зачти три разные плановые тренировки.',reward:'Ритм'},
   {id:'reps',name:'Точность повторений',goal:2,description:'В двух тренировках запиши хотя бы один рабочий подход в заданном диапазоне повторений. Не добивай повторения через боль или усталость.',reward:'Точность'},
   {id:'effort',name:'Контроль усилия',goal:2,description:'В двух тренировках запиши хотя бы один рабочий подход с RPE/RIR в заданном диапазоне.',reward:'Контроль'},
   {id:'tempo',name:'Темп по плану',goal:1,description:'Запиши выполненный рабочий подход с указанным тренером темпом. Приложение не измеряет само движение.',reward:'Метроном'},
   {id:'method',name:'Метод тренера',goal:1,description:'Выполни рабочий подход в уже назначенном специальном методе или связке. Не добавляй метод ради награды.',reward:'Метод'},
   {id:'timer',name:'Работа по часам',goal:1,description:'Заверши предусмотренный интервальный блок с сохранённым результатом.',reward:'Таймер'},
   {id:'final',name:'Финальный рубеж',goal:1,description:'Заверши финальную неделю Аркады за этого героя.',reward:'Победитель'},
   {id:'free',name:'Свободный вызов',goal:1,description:'По желанию собери дополнительную тренировку в обычном конструкторе. Сохрани реальный подход или таймер. Не требуется для кампании; при усталости пропусти.',reward:'Свободный атлет'}
 ];
 function challengeProgress(ledger={},who,personalFinals=0){
   if(!validHero(who))return [];
   const byId=new Map(),freeById=new Map();
   for(const track of Object.values(ledger.tracks||{}))for(const cycle of [track,...(Array.isArray(track.archive)?track.archive:[])])for(const r of Array.isArray(cycle.records)?cycle.records:[]){
     if(!r?.sessionId)continue;
     const id=text(r.sessionId),previous=byId.get(id);
     if(!previous||!validHero(previous.hero)&&validHero(r.hero))byId.set(id,r);
   }
   const records=[...byId.values()].filter(r=>r.hero===who);
   for(const r of Array.isArray(ledger.challengeRecords)?ledger.challengeRecords:[]){
     const id=text(r?.sessionId);if(!id||r.challengeId!=='free'||!validHero(r.hero)||byId.has(id)||freeById.has(id))continue;
     freeById.set(id,r);
   }
   const free=[...freeById.values()].filter(r=>r.hero===who);
   const values={first:records.length,steady:records.length,reps:records.filter(r=>r.repKnown>0&&r.repMet>0).length,
     effort:records.filter(r=>r.effortKnown>0&&r.effortMet>0).length,tempo:records.filter(r=>r.challengeEvidence?.prescribedTempo===true).length,
     method:records.filter(r=>Array.isArray(r.challengeEvidence?.methods)&&r.challengeEvidence.methods.length).length,
     timer:[...records,...free].filter(r=>Array.isArray(r.challengeEvidence?.timers)&&r.challengeEvidence.timers.length).length,
     final:personalFinals,free:new Set(free.map(r=>text(r.sessionId))).size};
   return challenges.map(c=>({...c,progress:Math.min(c.goal,values[c.id]||0),unlocked:(values[c.id]||0)>=c.goal}));
 }
 function presetAwards(ledger={},who){
   const main=new Set();for(const t of Object.values(ledger.tracks||{}))for(const cycle of [t,...(Array.isArray(t.archive)?t.archive:[])])for(const r of cycle.records||[])if(r?.sessionId)main.add(text(r.sessionId));
   const seen=new Set(),awards=new Set();
   for(const r of Array.isArray(ledger.challengeRecords)?ledger.challengeRecords:[]){
     const id=text(r?.sessionId);if(!id||seen.has(id)||main.has(id)||!validHero(r.hero))continue;
     seen.add(id);
     if(r.hero===who&&r.presetCompleted===true&&/^preset:[a-z0-9_-]+$/.test(text(r.challengeId)))awards.add(r.challengeId.slice(7));
   }
   return [...awards];
 }
 function characterProgress(ledger={},who){
   if(!validHero(who))who=heroes[0];
   const credits=new Map();let legacyFinals=0,personalFinals=0;
   for(const track of Object.values(ledger.tracks||{})){
     for(const [i,cycle] of [track,...(Array.isArray(track.archive)?track.archive:[])].entries()){
       for(const r of Array.isArray(cycle.records)?cycle.records:[]){
         if(!r?.sessionId)continue;
         const id=text(r.sessionId),hero=validHero(r.hero)?r.hero:null;
         if(!credits.has(id)||!credits.get(id)&&hero)credits.set(id,hero);
       }
       if(i>0||cycle.victory===true){
         if(!validHero(cycle.victoryHero))legacyFinals++;
         else if(cycle.victoryHero===who)personalFinals++;
       }
     }
   }
   let personal=0,legacy=0;
   for(const h of credits.values())if(h===who)personal++;else if(h===null)legacy++;
   const total=legacy+personal,level=heroThresholds.filter(n=>total>=n).length;
   return {credits:total,personal,legacy,personalFinals,legacyFinals,level,finals:legacyFinals+personalFinals,next:heroThresholds[level]??null,base:heroThresholds[level-1],challenges:challengeProgress(ledger,who,personalFinals),presetAwards:presetAwards(ledger,who)};
 }
 function weekWinner(week){
   if(!week?.complete)return null;
   // Final credit is attributed exactly to the last completed workout
   // of the week, not the current selection on the summary screen.
   const last=week.days.filter(d=>d.done).map(d=>d.result).sort((a,b)=>(a.completedAt||0)-(b.completedAt||0)).at(-1);
   return validHero(last?.hero)?last.hero:null;
 }

 function heroProgress(ledger={},activeModel=null){
   const ids=new Set();let finals=0;
   for(const track of Object.values(ledger.tracks||{})){
     for(const cycle of [track,...(Array.isArray(track.archive)?track.archive:[])])
       for(const r of Array.isArray(cycle.records)?cycle.records:[])if(r?.sessionId)ids.add(text(r.sessionId));
     // v829 archives only a finished final week; never count closedWeeks as a victory.
     finals+=(Array.isArray(track.archive)?track.archive.length:0)+(track.victory===true?1:0);
   }
   if(activeModel?.finished&&!ledger.tracks?.[encodeURIComponent(activeModel.entry?.key||activeModel.plan?.id)]?.victory)finals++;
   const credits=ids.size,level=heroThresholds.filter(n=>credits>=n).length;
   return {credits,level,finals,next:heroThresholds[level]??null,base:heroThresholds[level-1]};
 }
 function bossReport(model){
   if(!model?.weeks?.length)return null;
   const last=model.weeks.at(-1),first=model.weeks[0],completed=model.weeks.reduce((n,w)=>n+w.completed,0),total=model.weeks.reduce((n,w)=>n+w.total,0);
   return {first,last,completed,total,missed:Math.max(0,total-completed),victory:!!model.finished};
 }
 // No new currency, storage, XP or workout requirements: the room is a
 // projection of the same earned local credits, including archived campaigns.
 const gymStages=[
   {at:0,name:'Пустой зал',item:'Коврик'},
   {at:1,name:'Первый шаг',item:'Турник'},
   {at:3,name:'Своя база',item:'Скамья'},
   {at:6,name:'Рабочая зона',item:'Зеркало'},
   {at:12,name:'Железный штаб',item:'Стеллаж с весами'},
   {at:24,name:'Зал команды',item:'Зона восстановления'},
   {at:40,name:'Клуб легенд',item:'Витрина наград'},
   {at:60,name:'IRON CREW',item:'Фирменная вывеска'}
 ];
 function gymProgress(ledger={},activeModel=null){
   const h=heroProgress(ledger,activeModel),stages=gymStages.map(x=>({...x,unlocked:h.credits>=x.at}));
   const level=stages.filter(x=>x.unlocked).length,next=stages[level]||null;
   return {level,credits:h.credits,finals:h.finals,stages,current:stages[level-1],next};
 }
 const weeklyBosses=[
   {name:'Инерция',line:'Первый шаг важнее идеального старта.'},
   {name:'Отговорки',line:'Ещё один зачёт по плану — и меньше отговорок.'},
   {name:'Плато',line:'Планомерная работа, а не гонка за весом.'},
   {name:'Нетерпение',line:'Даже лёгкая неделя — часть маршрута.'},
   {name:'Монотонность',line:'Не меняй план ради красивой цифры.'},
   {name:'Сомнения',line:'Каждая сохранённая тренировка имеет значение.'},
   {name:'Последний рубеж',line:'Работай в рамках своего плана.'}
 ];
 function weeklyBoss(model){
   const w=model?.week;if(!w||!w.total)return null;
   const final=w.index===model.weeks.length-1,story=final?{name:'Финальный рубеж',line:'Закончи предусмотренные программой тренировки.'}:weeklyBosses[w.index%weeklyBosses.length];
   const total=Math.max(1,int(w.total)),completed=Math.min(total,Math.max(0,int(w.completed))),remaining=total-completed;
   return {...story,index:w.index,final,total,completed,remaining,defeated:remaining===0,closed:!!w.closed&&remaining>0};
 }
 return {normalizeProgram,derive,deriveLocal,completedArcadeRecord,evaluateSession,identity,dayDate,addDays,heroProgress,characterProgress,challengeProgress,challengeEvidence,presetAwards,weekWinner,validHero,bossReport,gymProgress,weeklyBoss};
});

