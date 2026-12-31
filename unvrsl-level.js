'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.UNVRSLLevel=api;if(root.document?.getElementById('home'))api.install(root,root.document);else if(root.document)api.styles(root.document)}})(typeof window==='undefined'?null:window,function factory(){
 const levels=[[0,"ROOKIE"],[100,"ATHLETE"],[300,"WARRIOR"],[600,"MACHINE"],[1000,"BEAST"],[1500,"ELITE"],[2100,"VANGUARD"],[2800,"TITAN"],[3600,"IRON"],[4500,"CHAMPION"],[5500,"GLADIATOR"],[6600,"LEGEND"],[7800,"COLOSSUS"],[9100,"APEX"],[10500,"VETERAN"],[12000,"MASTER"],[13600,"GRANDMASTER"],[15300,"PHANTOM"],[17100,"IMMORTAL"],[19000,"UNSTOPPABLE"],[21000,"OVERLORD"],[23200,"OMEGA"],[25600,"NEXUS"],[28200,"ASCENDANT"],[31000,"MYTHIC"],[34000,"ETERNAL"],[37300,"INFINITY"],[40900,"TRANSCENDENT"],[44800,"SINGULARITY"],[49000,"UNVRSL"]];
 const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const shift=(d,n)=>{const a=new Date(d);a.setDate(a.getDate()+n);return a};
 const monday=d=>shift(d,-((d.getDay()+6)%7));
 const valid=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k);
 function rankOf(xp){let i=0;while(i+1<levels.length&&levels[i+1][0]<=xp)i++;return i}
 function rankScore(completed,today){
 const days=new Map(),seen=new Set();
 const positive=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
 for(const x of completed){
  const date=typeof x==='string'?x:x?.date;if(!valid(date)||date>today)continue;
  const id=typeof x==='object'&&x?.id!=null?'id:'+String(x.id):'date:'+date;
  if(seen.has(id))continue;seen.add(id);
  const a=days.get(date)||{sets:0,reps:0,conditioning:0,hasDetail:false,legacy:false};
  const w=x?.workload;
  if(w&&typeof w==='object'){a.hasDetail=true;a.sets+=positive(w.sets);a.reps+=positive(w.reps);a.conditioning+=positive(w.conditioning)}else a.legacy=true;
  days.set(date,a);
 }
 const entries=[...days].sort((a,b)=>a[0].localeCompare(b[0]));
 let xp=0,lifetimeXP=0,lostXP=0,rankLosses=0,last=null,lastAward=0;
 const gap=(a,b)=>Math.max(0,Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000));
 const decay=days=>{
  let periods=Math.max(0,Math.floor((days-7)/7));
  while(periods-->0&&xp>0){
   const rank=rankOf(xp),old=xp;
   if(rank===0){xp=0}else{
    const low=levels[rank][0],high=levels[rank+1]?.[0]??low;
    const frac=high>low?Math.max(0,Math.min(.999,(xp-low)/(high-low))):0;
    const prev=levels[rank-1][0];
    xp=prev+Math.floor(frac*(low-prev));rankLosses++;
   }
   lostXP+=old-xp;
  }
 };
 for(const [date,w] of entries){
  if(last)decay(gap(last,date));
  // One base award per date. Rep credits are capped at 20 per recorded working set.
  const detailed=50+Math.min(25,w.sets)*5+Math.floor(Math.min(500,w.reps,w.sets*20)/5)+Math.min(5,w.conditioning)*10;
  const award=Math.min(200,w.hasDetail?Math.max(detailed,w.legacy?100:0):100);
  lifetimeXP+=award;xp=Math.min(levels.at(-1)[0],xp+award);last=date;lastAward=award;
 }
 const daysInactive=last?gap(last,today):null;
 if(last)decay(daysInactive);
 const nextDecayIn=daysInactive==null||xp===0?null:daysInactive<14?14-daysInactive:7-((daysInactive-14)%7);
 return {xp,lifetimeXP,lostXP,rankLosses,daysInactive,nextDecayIn,lastAward,trainingDays:days.size};
}
 function derive({completed=[],planned=[],today=key(new Date()),historyKnown=true,owner='local'}={}){
  if(!valid(today))throw Error('Invalid date');
  const start=monday(new Date(today+'T12:00:00')),done=new Set(completed.map(x=>typeof x==='string'?x:x?.date).filter(k=>valid(k)&&k<=today)),plan=new Set(planned.map(x=>typeof x==='string'?x:x?.date).filter(valid));
  const week=d=>Array.from({length:7},(_,i)=>{const date=key(shift(d,i));return{date,done:done.has(date),planned:plan.has(date),future:date>today}});
  const current=week(start),target=current.filter(d=>d.planned).length,finished=current.filter(d=>d.planned&&d.done).length;
  let streak=0,activityWeeks=0;for(let i=0;i<520;i++){const days=week(shift(start,-7*i)),p=days.filter(d=>d.planned),active=days.some(d=>d.done);const qualifies=p.length?p.every(d=>d.done):active;if(qualifies){streak++;if(!p.length)activityWeeks++;continue}if(i===0)continue;break}
  const score=rankScore(completed,today),xp=score.xp,i=rankOf(xp);
  const next=levels[i+1];
  const profile=character(completed,{target,done:finished},today);
  profile.missions=weeklyMissions(completed,planned,today,owner);
  return {profile,...score,streak,historyKnown,activityWeeks,activeDays:current.filter(d=>d.done).length,target,done:finished,xp,level:i+1,name:levels[i][1],next:next?.[1]||null,nextXP:next?.[0]||null,remaining:next?next[0]-xp:0,percent:next?Math.round(100*xp/next[0]):100,days:current.map(d=>({...d,status:d.done?'done':!d.planned?'rest':d.future||d.date===today?'planned':'missed'}))};
 }
 const flame='<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4.4 0 7-3.1 7-7 0-3.5-2.2-6.1-4-7.5.2 2.2-.8 3.8-2 4.5.5-4-1.6-7.1-4-10 .2 3.5-1.2 5.2-2.6 7.3C5 11.4 5 13.3 5 15c0 3.9 2.6 7 7 7Z"/></svg>';
 const dumbbell='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 12h6M3 9v6m18-6v6M6 6h3v12H6zM15 6h3v12h-3z"/></svg>';
 const num=n=>Number(n).toLocaleString('ru-RU');
 const weeks=n=>{const a=n%100,b=n%10;return n+' '+(a>=11&&a<=14?'недель':b===1?'неделя':b>=2&&b<=4?'недели':'недель')};
 function character(completed=[],model,today){
 const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'));
 const dayNumber=v=>Math.floor(Date.parse(v+'T12:00:00Z')/86400000);
 const count=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
 const seen=new Set(),days=new Set(),weeks=new Set(),recent=[],readiness=[];
 let sets=0,reps=0,conditioning=0,detailDays=0,comeback=0,best=0,run=0,prev=null;
 for(const row of completed){
  const date=typeof row==='string'?row:row?.date;
  if(!validDate(date)||date>today)continue;
  const id=typeof row==='object'&&row?.id!=null?'id:'+row.id:'date:'+date;
  if(seen.has(id))continue;seen.add(id);const day=dayNumber(date);days.add(day);weeks.add(day-((day+3)%7+7)%7);
  const w=row?.workload;
  if(w&&typeof w==='object'){detailDays++;sets+=count(w.sets);reps+=count(w.reps);conditioning+=count(w.conditioning);}
  if(dayNumber(today)-day<28){
   recent.push({day,sets:count(w?.sets),reps:count(w?.reps),conditioning:count(w?.conditioning)});
   const r=row?.session?.readiness;
   if(row?.session?.trainingReadinessDone&&!r?.skipped&&typeof r?.score==='number'&&Number.isFinite(r.score)&&r.score>=0&&r.score<=100)readiness.push(r.score);
  }
 }
 const sorted=[...days].sort((a,b)=>a-b);
 for(let i=1;i<sorted.length;i++)if(sorted[i]-sorted[i-1]>=14)comeback++;
 for(const week of [...weeks].sort((a,b)=>a-b)){run=prev!==null&&week-prev===7?run+1:1;best=Math.max(best,run);prev=week}
 const total=(key)=>recent.reduce((n,r)=>n+r[key],0);
 const recentDays=new Set(recent.map(r=>r.day)).size,rs=total('sets'),rc=total('conditioning');
 const type=rs&&rc?'HYBRID':rs?'STRENGTH':rc?'CONDITIONING':'UNCLASSIFIED';
 const awards=[
  ['first','Первый шаг','Тренировочных дней',days.size,1,'I'],
  ['ten','В ритме','Тренировочных дней',days.size,10,'I'],
  ['fifty','Железная привычка','Тренировочных дней',days.size,50,'II'],
  ['hundred','Сотня','Тренировочных дней',days.size,100,'III'],
  ['fivehundred','Ветеран','Тренировочных дней',days.size,500,'IV'],
  ['weeks4','Стабильность','Недель с активностью подряд',best,4,'I'],
  ['weeks12','Дисциплина','Недель с активностью подряд',best,12,'II'],
  ['weeks26','Полгода в строю','Недель с активностью подряд',best,26,'III'],
  ['weeks52','Год в строю','Недель с активностью подряд',best,52,'IV'],
  ['sets100','Рабочий режим','Записанных рабочих подходов',sets,100,'I'],
  ['sets1000','Мастер подходов','Записанных рабочих подходов',sets,1000,'II'],
  ['sets5000','Машина','Записанных рабочих подходов',sets,5000,'III'],
  ['conditioning10','Темп','Завершённых кондиционных блоков',conditioning,10,'I'],
  ['conditioning100','Двигатель','Завершённых кондиционных блоков',conditioning,100,'III'],
  ['return','Возвращение','Возвращений после паузы от 14 дней',comeback,1,'II']
 ].map(([id,title,label,value,target,tier])=>({id,title,label,value,target,tier,earned:value>=target}));
 return {type,recentDays,sets:rs,reps:total('reps'),conditioning:rc,readiness:readiness.length?Math.round(readiness.reduce((a,b)=>a+b,0)/readiness.length):null,readinessCount:readiness.length,detailDays,best,lifetimeDays:days.size,awards,earned:awards.filter(a=>a.earned).length,quest:model.target?{done:model.done,target:model.target}:null};
}
 function missionCatalog(){
 const groups=[
 ['attendance','Ритм недели','Завершить запланированные тренировочные дни','Выполнить тренировку по своему плану'],
 ['readiness','Контакт с собой','Записать чек-ин готовности перед тренировкой','Отметить самочувствие перед занятием'],
 ['effort','Контроль усилия','Зафиксировать RPE или RIR хотя бы в одном рабочем подходе','Записать субъективную сложность рабочего подхода'],
 ['reps','Точный счёт','Записать фактические повторы в рабочем подходе','Внести повторы после выполненного подхода'],
 ['load','Вес под контролем','Записать вес рабочего подхода','Сохранить использованную нагрузку'],
 ['warmup','Подготовка','Отметить выполненный разминочный подход','Записать разминку, если она предусмотрена планом'],
 ['conditioning','Работа над темпом','Отметить завершённый кондиционный блок','Записать кондиционную работу из своего плана'],
 ['duration','Хронометрист','Сохранить длительность завершённого занятия','Записать время тренировки'],
 ['exercise','Дневник движений','Сохранить название выполненного упражнения','Записать упражнение в журнал'],
 ['complete','Чистый журнал','Записать вес, повторы и усилие в одном рабочем подходе','Сохранить все три показателя подхода']
 ];
 return groups.flatMap(([kind,name,description,single])=>Array.from({length:10},(_,i)=>({id:kind+'-'+(i+1),kind,name,description,single,fraction:(i+1)/10})));
}
 function weeklyMissions(completed=[],planned=[],today,owner='local'){
 const dateNum=d=>Date.parse(d+'T12:00:00Z')/86400000|0;
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'));
 const dt=new Date(today+'T12:00:00Z');dt.setUTCDate(dt.getUTCDate()-(dt.getUTCDay()+6)%7);
 const start=dt.toISOString().slice(0,10),startNum=dateNum(start),endNum=startNum+6;
 const dateOf=r=>typeof r==='string'?r:r?.date;
 const validN=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x));
 const done=x=>!x?.skipped&&(x?.ok===true||x?.completed===true||x?.done===true||x?.isCompleted===true||x?.status==='completed');
 const warm=x=>x?.warmup===true||x?.isWarmup===true||x?.warm===true||/warmup|warm-up|размин/i.test(String(x?.type||x?.kind||x?.setRole||x?.role||''));
 const effort=x=>[x?.actualRpe,x?.rpe,x?.actualRir,x?.rir].some(validN);
 const reps=x=>validN(x?.actualReps??x?.r??x?.reps)&&Number(x?.actualReps??x?.r??x?.reps)>0;
 const load=x=>validN(x?.w??x?.weight??x?.actualWeight);
 const flags=r=>{
  const s=r?.session||{},ex=s.ex||s.exercises||[],all=ex.flatMap(e=>e.set||e.sets||[]),work=all.filter(x=>done(x)&&!warm(x));
  const checked=s.trainingReadinessDone&&!s.readiness?.skipped&&typeof s.readiness?.score==='number'&&Number.isFinite(s.readiness.score);
  return {attendance:true,readiness:checked,effort:work.some(effort),reps:work.some(reps),load:work.some(load),warmup:all.some(x=>done(x)&&warm(x))||ex.some(e=>Array.isArray(e.warmup)&&e.warmup.some(done)),conditioning:Number(r?.workload?.conditioning)>0,duration:Number(r?.duration)>0,exercise:ex.some(e=>String(e.n||e.name||'').trim()&&(e.set||e.sets||[]).some(x=>done(x)&&!warm(x))),complete:work.some(x=>reps(x)&&load(x)&&effort(x))};
 };
 const plan=[...new Set(planned.map(dateOf).filter(d=>validDate(d)&&dateNum(d)>=startNum&&dateNum(d)<=endNum))];
 const catalog=missionCatalog(),history=new Set(),current=new Map(),seen=new Set();
 for(const r of completed){
  const d=dateOf(r);if(!validDate(d)||d>today)continue;
  const id=typeof r==='object'&&r?.id!=null?'id:'+r.id:'date:'+d;if(seen.has(id))continue;seen.add(id);
  const day=dateNum(d),fl=flags(r);
  if(day<startNum&&day>=startNum-28)for(const [k,v] of Object.entries(fl))if(v)history.add(k);
  if(day>=startNum&&day<=endNum&&(!plan.length||plan.includes(d)))for(const [k,v] of Object.entries(fl))if(v){if(!current.has(k))current.set(k,new Set());current.get(k).add(d)}
 }
 // Keep categories independent of current progress. Optional modalities are only
 // offered when seen before the week; never request additional sets or intensity.
 const eligible=new Set(['attendance','exercise','duration']);
 for(const kind of history)eligible.add(kind);
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
 const seed=String(owner||'local')+'|'+start;
 const ordered=[...eligible].sort((a,b)=>hash(seed+'|group|'+a)-hash(seed+'|group|'+b)||a.localeCompare(b));
 const selected=ordered.slice(0,3).map(kind=>{
  // A 10-week permutation of distinct variants for this category/account.
  const weekIndex=Math.floor(startNum/7),offset=hash(String(owner)+'|'+kind)%10;
  const fractionIndex=((weekIndex+offset)%10+10)%10;
  const q=catalog.find(x=>x.kind===kind&&x.fraction===(fractionIndex+1)/10);
  const target=plan.length?Math.max(1,Math.ceil(plan.length*q.fraction)):1;
  const value=current.get(kind)?.size||0;
  return {...q,target,value,done:value>=target,description:plan.length?q.description:q.single};
 });
 return {start,planned:plan.length,total:catalog.length,items:selected};
}
 function missionsHtml(m){
 if(!m)return '';
 const progress=m.items.filter(q=>q.done).length;
 return '<details class="ul765-section ul766-quests ul767-tile" data-panel="missions"><summary><span class="ul767-tile-label">Миссии недели</span><b>'+progress+' / '+m.items.length+'</b></summary><p class="ul718-muted">Новые задания каждый понедельник. '+(m.planned?'Только в рамках расписания.':'Если тренируешься по своему плану, задания зачтутся после записи занятия.')+'</p>'+m.items.map(q=>'<div class="ul765-award '+(q.done?'earned':'locked')+'"><div class="ul765-medal" aria-hidden="true">'+(q.done?'✓':'◇')+'</div><div><strong>'+q.name+'</strong><small>'+q.description+'</small><small>'+Math.min(q.value,q.target)+' / '+q.target+' тренировочных дней</small><div class="ul765-track"><div style="width:'+Math.min(100,Math.round(q.value/q.target*100))+'%"></div></div></div></div>').join('')+'<p class="ul718-muted">Не нужно добавлять подходы, увеличивать веса или тренироваться в дни отдыха ради миссий.</p></details>';
}
 function recapButton(){return '<button type="button" class="uwr-home-button" onclick="UNVRSLWeeklyRecap.open()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 19v-5m7 5V9m7 10V4"/></svg><span>Итоги недели</span></button>'}
 function characterHtml(c){
 if(!c)return '';
 const n=v=>Number(v).toLocaleString('ru-RU'),types={HYBRID:'Силовая и кондиционная работа',STRENGTH:'Силовая практика',CONDITIONING:'Кондиционная практика',UNCLASSIFIED:'Недостаточно данных'};
 const stats=[['ACT','Тренировочные дни',n(c.recentDays)],['SET','Рабочие подходы',c.detailDays?n(c.sets):'—'],['REP','Учтённые повторы',c.detailDays?n(c.reps):'—'],['END','Кондиционные блоки',c.detailDays?n(c.conditioning):'—'],['REC','Средняя готовность',c.readiness===null?'—':c.readiness+'/100']];
 const awards=c.awards.map(a=>'<div class="ul765-award '+(a.earned?'earned':'locked')+'"><div class="ul765-medal" aria-hidden="true">'+(a.earned?'✓':a.tier)+'</div><div><strong>'+a.title+'</strong><small>'+a.label+' · '+n(Math.min(a.value,a.target))+' / '+n(a.target)+'</small><div class="ul765-track"><div style="width:'+Math.min(100,Math.floor(a.value/a.target*100))+'%"></div></div></div></div>').join('');
 return '<details class="ul765-section ul767-tile ul767-achievements" data-panel="achievements"><summary><span class="ul767-tile-label">Достижения</span><b>'+c.earned+' / '+c.awards.length+'</b></summary><p class="ul718-muted">История достижений не зависит от снижения текущего ранга. Удаление или исправление тренировок пересчитывает коллекцию.</p><div class="ul765-awards">'+awards+'</div></details>'+'<details class="ul765-section ul767-tile ul767-profile" data-panel="profile"><summary><span class="ul767-tile-label">Профиль атлета</span><b>'+c.type.replace('UNCLASSIFIED','—')+'</b></summary><p class="ul718-muted">'+types[c.type]+' по записанным тренировкам, не оценка физических способностей.</p><div class="ul765-stats">'+stats.map(([code,label,value])=>'<div><small>'+code+'</small><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div><p class="ul718-muted">Повторы учитываются до 20 за рабочий подход, как в XP. Готовность – субъективные чек-ины ('+c.readinessCount+').</p></details>';
}

 const hudIcons={
 achievements:'<path d="M8 3h8v6a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8m-7-3h6"/>',
 profile:'<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6zM9 12l2 2 4-4"/>',
 missions:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
 };
 const hudIcon=k=>'<svg class="ul777-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+hudIcons[k]+'</svg>';
 function hud(m,markup){
  const count=m.target?m.done+' / '+m.target:String(m.activeDays);
  const streak='<div class="ul718-head ul777-stats"><div class="ul777-series">'+flame+'<div><strong class="ul718-streak">'+weeks(m.streak)+'</strong><span>Ударный режим</span></div></div><div class="ul777-activity"><strong>'+count+'</strong><span>'+(m.target?'Выполнено по плану':'Тренировочных дней')+'</span></div></div>';
  markup=markup.replace(/<div class="ul718-head">[\s\S]*?(?=<div class="ul718-divider">)/,streak);
  const badge='<div class="ul718-level ul777-rank"><div class="ul777-emblem"><small>LVL</small><strong>'+m.level+'</strong></div><div class="ul777-rank-text"><strong>'+m.name+'</strong><span>'+(m.next?'До '+m.next+': '+num(m.remaining)+' XP':'Максимальный уровень')+'</span></div><button type="button" class="ul777-level-open" data-ul777-open="levels">Уровни <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button></div>';
  markup=markup.replace(/<div class="ul718-level">[\s\S]*?(?=<div class="ul718-track")/,badge);
  markup=markup.replace(/(<details class="ul720-details" data-panel="levels">)/,'<div class="ul777-xp"><span>'+num(m.xp)+(m.nextXP?' / '+num(m.nextXP):'')+' XP</span><span>'+m.percent+'%</span></div>$1');
  for(const [k,label] of [['achievements','Достижения'],['profile','Профиль'],['missions','Миссии']]){
   const token='data-panel="'+k+'"><summary><span class="ul767-tile-label">';
   const i=markup.indexOf(token);if(i<0)continue;
   const a=i+token.length,b=markup.indexOf('</span>',a);
   markup=markup.slice(0,a)+label+markup.slice(b);
   const p=markup.indexOf('<summary>',i)+9;
   markup=markup.slice(0,p)+hudIcon(k)+markup.slice(p);
  }
  return markup.replace('class="ul718-card"','class="ul718-card ul777-hud"');
 }
 function weekRange(days){
  if(!days?.length)return '';
  const a=new Date(days[0].date+'T12:00:00'),b=new Date(days[days.length-1].date+'T12:00:00');
  const month=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  if(a.getFullYear()!==b.getFullYear())return month(a)+' '+a.getFullYear()+' – '+month(b)+' '+b.getFullYear();
  return a.getMonth()===b.getMonth()?a.getDate()+'–'+month(b):month(a)+' – '+month(b);
 }
 function sheetContent(detail,k){
  const titles={levels:'Уровни',achievements:'Достижения',profile:'Профиль атлета',missions:'Миссии'};
  if(!detail||!titles[k])return '';
  const body=Array.from(detail.children).filter(el=>el.tagName!=='SUMMARY').map(el=>el.outerHTML).join('');
  return '<div class="sheet-grabber"></div><div class="ul777-sheet-head"><h2>'+titles[k]+'</h2><button type="button" class="btn tiny" onclick="closeModal()" aria-label="Закрыть">×</button></div><div class="ul777-sheet-body">'+body+'</div>';
 }
 function html(m,combined=false){
  if(!m)return '';
  const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],labels={done:'Выполнено',rest:'День отдыха / нет плана',planned:'Запланировано',missed:'Нет отметки о завершении'},glyph={done:'✓',rest:'–',planned:dumbbell,missed:'·'};
  const markup='<section class="ul718-card" aria-label="Серия тренировок и уровень"><div class="ul718-head">'+flame+'<div><div class="ul718-muted">Текущая серия</div><strong class="ul718-streak">'+weeks(m.streak)+'</strong><div class="ul718-muted">'+(m.target?('Выполнение плана: '+m.done+' / '+m.target):('Тренировочных дней на неделе: '+m.activeDays))+'</div></div></div>'+(combined?'':'<div class="ul718-week">'+m.days.map((d,i)=>'<div><span>'+days[i]+'</span><div class="ul718-day '+d.status+'" title="'+labels[d.status]+'" aria-label="'+days[i]+': '+labels[d.status]+'">'+glyph[d.status]+'</div></div>').join('')+'</div>')+'<div class="ul718-divider"></div><div class="ul718-level"><strong>LVL '+m.level+' · '+m.name+'</strong><span>'+num(m.xp)+(m.nextXP?' / '+num(m.nextXP):'')+' XP</span></div><div class="ul718-track" role="progressbar" aria-label="Опыт до следующего уровня" aria-valuenow="'+m.percent+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+m.percent+'%"></div></div><details class="ul720-details" data-panel="levels"><summary><span class="ul769-next">'+(m.next?'До '+m.next+': '+num(m.remaining)+' XP':'Максимальный уровень')+'</span><span class="ul769-level-link">Уровни <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></span></summary><div class="ul720-meta"><span>Всего заработано</span><strong>'+num(m.lifetimeXP)+' XP</strong><span>Потеряно за перерывы</span><strong>'+num(m.lostXP)+' XP</strong><span>Последний тренировочный день</span><strong>'+num(m.lastAward)+' XP</strong></div>'+(m.nextDecayIn!=null?'<p class="ul718-muted">До снижения уровня без тренировок: '+m.nextDecayIn+' дн.</p>':'')+'<p class="ul718-muted">50 XP за тренировочный день, 5 за рабочий подход, 1 за каждые 5 повторов (до 20 на подход), 10 за завершённый блок кондиционной работы. До 200 XP в день. Если подробностей нет, 100 XP за подтверждённый день. Через 14 дней без занятий теряется уровень, затем ещё один каждые 7 дней.</p><div class="ul720-ranks">'+levels.map(([xp,name],i)=>'<div class="'+(i+1===m.level?'current':'')+'"><span>LVL '+(i+1)+' · '+name+'</span><span>'+num(xp)+' XP</span></div>').join('')+'</div></details>'+recapButton()+characterHtml(m.profile)+missionsHtml(m.profile?.missions)+'</section>';
  return combined?hud(m,markup):markup;
 }
 function styles(doc){
  if(doc.getElementById('ul718-css'))return;
  const s=doc.createElement('style');s.id='ul718-css';s.textContent=`
  .ul718-card{box-sizing:border-box;background:var(--panel,#1d1d1f);color:var(--text,#f5f5f7);border:1px solid var(--line,#343438);border-radius:22px;padding:18px;margin:12px 0;min-width:0}
  .ul718-head{display:flex;align-items:center;gap:14px}.ul718-head>svg{flex:0 0 36px}.ul718-head>div{min-width:0}
  .ul718-muted,.ul718-level span,.ul718-week span{font-size:13px;color:var(--muted,#8e8e93);line-height:1.35}
  .ul718-streak{display:block;font-size:clamp(23px,7vw,34px);line-height:1.2;margin:3px 0;font-weight:800;letter-spacing:-.4px}
  .ul718-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin:18px 0 22px;text-align:center}.ul718-week>div{min-width:0}
  .ul718-day{display:grid;place-items:center;min-height:42px;border-radius:12px;margin-top:8px;background:var(--panel2,#27272a);font-size:19px;color:var(--muted,#8e8e93)}
  .ul718-day.done{color:var(--text,#f5f5f7);font-weight:750}.ul718-day.missed{outline:1px dashed var(--muted,#8e8e93);outline-offset:-1px}
  .ul718-divider{height:1px;background:var(--line,#343438);margin:0 0 18px}.ul718-level{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-variant-numeric:tabular-nums}
  .ul718-level strong{font-size:17px;font-weight:800}.ul718-level span{white-space:nowrap}.ul718-track{height:9px;border-radius:99px;background:var(--panel2,#27272a);overflow:hidden;margin:13px 0}.ul718-track>div{height:100%;border-radius:inherit;background:var(--text,#f5f5f7);opacity:.66}
  .ul720-details{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}.ul720-details summary{cursor:pointer;color:var(--text);font-size:13px;font-weight:650}.ul720-meta{display:grid;grid-template-columns:1fr auto;gap:8px;margin:12px 0;font-size:13px}.ul720-meta span{color:var(--muted)}.ul720-ranks{max-height:240px;overflow:auto;display:grid;gap:3px}.ul720-ranks>div{display:flex;justify-content:space-between;gap:10px;padding:8px;font-size:12px;border-radius:8px;color:var(--muted)}.ul720-ranks>.current{background:var(--panel2);color:var(--text);font-weight:750}
  .ul765-section{border-top:1px solid var(--line);margin-top:12px;padding-top:12px}.ul765-section summary{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;list-style:none;font-size:14px;font-weight:700;min-height:44px}.ul765-section summary::-webkit-details-marker{display:none}.ul765-section summary:after{content:'+';color:var(--muted);font-size:18px}.ul765-section[open] summary:after{content:'−'}.ul765-section summary span{flex:1;min-width:0}.ul765-section summary small{display:block;color:var(--muted);font-size:10px;font-weight:500;letter-spacing:.06em;margin-top:3px}.ul765-section summary b{font-size:12px;white-space:nowrap}.ul765-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.ul765-stats>div{background:var(--panel2);border-radius:12px;padding:10px;display:grid;gap:3px}.ul765-stats small,.ul765-award small{font-size:11px;color:var(--muted)}.ul765-stats span{font-size:12px}.ul765-stats strong{font-size:21px;font-variant-numeric:tabular-nums}.ul765-awards{display:grid;gap:6px;max-height:370px;overflow:auto}.ul765-award{display:grid;grid-template-columns:34px minmax(0,1fr);align-items:center;gap:9px;padding:8px;border:1px solid var(--line);border-radius:10px}.ul765-medal{display:grid;place-items:center;aspect-ratio:1;border:1px solid var(--line);border-radius:9px;color:var(--muted);font-size:12px;font-weight:800}.ul765-award.earned .ul765-medal{background:var(--text);color:var(--panel)}.ul765-award strong,.ul765-award small{display:block}.ul765-award strong{font-size:13px}.ul765-track{height:4px;background:var(--panel2);border-radius:99px;overflow:hidden;margin-top:6px}.ul765-track>div{background:var(--text);opacity:.65;height:100%;border-radius:99px}
  .ul766-quests .ul765-award{margin-top:7px}

  /* Compact home overview: two equal-width actions, two equal-width profile tiles.
     Open panels span the card; no cramped half-width detail content. */
  .ul718-card{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:14px;align-items:start}
  .ul718-card>*{grid-column:1/-1;min-width:0}
  .ul718-card>.ul718-head{gap:10px}.ul718-card>.ul718-head>svg{width:30px;height:30px;flex-basis:30px}
  .ul718-card .ul718-streak{font-size:clamp(21px,6.1vw,30px);margin:0;line-height:1.13}
  .ul718-card>.ul718-week{margin:4px 0;gap:4px}.ul718-card .ul718-day{min-height:34px;margin-top:4px;border-radius:9px;font-size:16px}
  .ul718-card>.ul718-divider{margin:0}
  .ul718-card>.ul718-level{margin-top:3px;gap:4px}.ul718-card>.ul718-level strong{font-size:16px}.ul718-card>.ul718-level span{font-size:12px}
  .ul718-card>.ul718-track{height:6px;margin:0}
  .ul718-card>.ul718-muted{font-size:12px}
  .ul718-card>.ul720-details{margin:0;padding:0;border-top:0}.ul718-card>.ul720-details>summary{font-size:12px;font-weight:500;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--muted);list-style:none;text-align:left}.ul718-card>.ul720-details>summary::-webkit-details-marker{display:none}.ul718-card>.ul720-details>summary:before{content:none}.ul769-next{min-width:0;overflow-wrap:anywhere;line-height:1.3}.ul769-level-link{display:inline-flex;align-items:center;gap:5px;flex-shrink:0;white-space:nowrap;line-height:1.3}.ul720-details[open] .ul769-level-link svg{transform:rotate(180deg)}.ul718-card>.ul720-details[open]>summary{border-bottom:1px solid var(--line)}.ul718-card>.ul720-details>summary:focus-visible{outline:2px solid var(--text);outline-offset:2px;border-radius:4px}
  .ul718-card>.ul767-tile{grid-column:auto;min-width:0;align-self:stretch}
  .ul718-card[aria-label]>.uwr-home-button{grid-column:1/-1;width:100%;height:auto;min-height:48px;margin:0 0 3px;padding:12px 10px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:9px;border-radius:15px;font-size:15px;line-height:1.2}
  .ul718-card[aria-label]>.uwr-home-button>svg{width:18px;height:18px}
  .ul718-card>.uwr-home-button>span{text-align:center}
  .ul718-card>.ul767-tile{margin:0;padding:0;border:1px solid var(--line);border-radius:14px;background:var(--panel2);overflow:hidden}
  .ul718-card>.ul767-tile>summary{box-sizing:border-box;min-height:70px;padding:9px 5px;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto;gap:3px;align-content:center;justify-items:center;text-align:center;line-height:1.15}
  .ul718-card>.ul767-tile>summary .ul767-tile-label{grid-column:1;grid-row:2;font-size:11px;font-weight:650;overflow-wrap:normal;max-width:100%}
  .ul718-card>.ul767-tile>summary b{grid-column:1;grid-row:1;font-size:16px;font-weight:800;letter-spacing:-.25px;white-space:normal;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  .ul718-card>.ul767-tile>summary:after{grid-column:1;grid-row:3;align-self:center;justify-self:center;content:'⌄';font-size:13px;font-weight:500;line-height:1}
  .ul718-card>.ul767-profile>summary b{font-size:clamp(10px,3.1vw,13px)}
  .ul718-card>.ul767-tile[open]{grid-column:1/-1;padding:0 10px 10px}
  .ul718-card>.ul767-tile[open]>summary{padding-left:0;padding-right:0}
  .ul718-card>.ul767-tile[open]>summary:after{content:'⌃'}
  .ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open]){grid-column:1/-1}
  .ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open])>summary{min-height:44px;grid-template-columns:minmax(0,1fr) auto auto;grid-template-rows:auto;justify-items:start;text-align:left;padding:8px 10px}.ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open])>summary .ul767-tile-label{grid-column:1;grid-row:1}.ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open])>summary b{grid-column:2;grid-row:1}.ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open])>summary:after{grid-column:3;grid-row:1}
  .ul718-card>.ul767-tile .ul765-stats>div{background:var(--panel)}
  .ul718-card>.ul767-tile .ul765-track{background:var(--line)}
  @media(max-width:340px){.ul718-card{padding:10px;gap:6px}.ul718-card>.ul767-tile>summary{padding:7px 3px;gap:3px}.ul718-card>.ul767-tile>summary b{font-size:14px}.ul718-card>.ul767-profile>summary b{font-size:10px}.ul718-card>.uwr-home-button{font-size:12px}}

  @media(max-width:360px){.ul718-card{padding:12px}.ul718-week{gap:3px}.ul718-day{min-height:34px}.ul718-level strong{font-size:15px}}
  /* v772 compact hierarchy, retain full-width recap and accessible tap targets. */
  #home>.ul718-card{row-gap:5px;column-gap:7px;padding:12px}
  #home>.ul718-card>.ul718-week{margin:2px 0 3px}
  #home>.ul718-card>.ul718-divider{margin:1px 0}
  #home>.ul718-card>.ul718-level{margin-top:2px}
  #home>.ul718-card>.ul720-details>summary{min-height:44px;padding:0;margin:0;font-size:12px;line-height:1.2}
  #home>.ul718-card[aria-label]>.uwr-home-button{margin:0 0 2px;min-height:44px;padding:9px 10px;border-radius:13px;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 2px 0 rgba(0,0,0,.18),0 3px 6px rgba(0,0,0,.13)}
  #home>.ul718-card>.ul767-tile:not([open])>summary{min-height:60px;padding:7px 4px;grid-template-rows:19px minmax(24px,auto) 10px;gap:1px}
  #home>.ul718-card>.ul767-tile:not([open])>summary .ul767-tile-label{display:flex;align-items:center;justify-content:center;line-height:1.15;font-size:11px}
  #home>.ul718-card>.ul767-tile:not([open])>summary b{align-self:center;line-height:1.15}
  #home>.ul718-card>.ul767-profile:not([open])>summary b{font-size:clamp(10px,3vw,13px)}
  #home>.ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open])>summary{grid-template-rows:auto;min-height:44px;padding:7px 10px}

  /* v776: one calendar and rank card. Keep the original calendar's controls and node identity. */
  html:root body .app #home>.calendar-card.ul776-combined>.ul718-card{box-sizing:border-box;padding:12px 0 0!important;margin:12px 0 0!important;border:0;border-top:1px solid var(--line);border-radius:0!important;background:transparent!important;box-shadow:none!important;row-gap:5px;column-gap:7px;min-width:0}
  html:root body #home>.ul776-combined .dates{gap:4px}
  html:root body #home>.ul776-combined .datecell{box-sizing:border-box;min-width:0;width:100%;height:auto;min-height:50px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:3px;padding:5px 1px!important;border-radius:12px!important;background:var(--panel2)}
  html:root body #home>.ul776-combined .datecell:not(.today){background:var(--panel2)!important;color:var(--text)!important}
  html:root body #home>.ul776-combined .datecell.today{background:var(--action)!important;color:var(--action-text)!important}
  html:root body #home>.ul776-combined .datecell .num{position:static!important;line-height:1.15;font-size:15px;min-height:0}
  html:root body #home>.ul776-combined .datecell[data-ul776-status]>.dot{display:none!important}
  #home>.ul776-combined .ul776-mark{font-size:13px;font-weight:650;line-height:1;display:grid;place-items:center;min-height:12px;color:var(--muted)}
  #home>.ul776-combined .datecell[data-ul776-status=done] .ul776-mark{color:inherit}
  #home>.ul776-combined .datecell[data-ul776-status=planned] .ul776-mark{color:#d8aa20}
  #home>.ul776-combined .datecell[data-ul776-status=missed] .ul776-mark{color:#bc625c}
  #home>.ul776-combined .datecell.today .ul776-mark{color:var(--action-text)}
  #home>.ul776-combined .datecell.today[data-ul776-status=planned] .ul776-mark{color:#ffd447}
  #home>.ul776-combined>.ul718-card>.ul718-head{gap:10px}
  #home>.ul776-combined>.ul718-card>.ul720-details>summary{min-height:44px;padding:0;margin:0}
  #home>.ul776-combined>.ul718-card>.uwr-home-button{margin:0 0 2px;min-height:44px;padding:9px 10px;border-radius:13px}
  #home>.ul776-combined>.ul718-card>.ul767-tile:not([open])>summary{min-height:60px;padding:7px 4px;grid-template-rows:19px minmax(24px,auto) 10px;gap:1px}
  #home>.ul776-combined>.ul718-card:has(>.ul767-tile[open])>.ul767-tile:not([open])>summary{grid-template-rows:auto;min-height:44px;padding:7px 10px}

  /* v777 compact HUD: single visual hierarchy, theme-aware controls and native sheets. */
  #home .ul777-hud{row-gap:7px;column-gap:6px}
  #home .ul777-hud>.ul777-stats{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:2px 0 6px}
  #home .ul777-series{display:flex;align-items:center;gap:8px;min-width:0}
  #home .ul777-series>svg{width:26px;height:26px;flex:0 0 26px;color:var(--text);opacity:.75}
  #home .ul777-series>div,.ul777-activity{display:grid;gap:2px;min-width:0}
  #home .ul777-series strong,#home .ul777-activity strong{font-size:21px;line-height:1.15;font-weight:750;font-variant-numeric:tabular-nums}
  #home .ul777-series span,#home .ul777-activity span{font-size:11px;color:var(--muted);line-height:1.25}
  #home .ul777-activity{border-left:1px solid var(--line);padding-left:12px;text-align:center}
  #home .ul777-hud>.ul777-rank{display:flex;align-items:center;gap:10px;margin:4px 0 0}
  #home .ul777-emblem{display:grid;place-items:center;align-content:center;gap:1px;background:var(--panel2);border-radius:11px;width:46px;height:46px;flex:0 0 46px;line-height:1}
  #home .ul777-emblem small{font-size:10px;color:var(--muted);letter-spacing:.08em}
  #home .ul777-emblem strong{font-size:23px}
  #home .ul777-rank-text{flex:1;min-width:0;display:grid;gap:3px}
  #home .ul777-rank-text strong{font-size:clamp(15px,4.7vw,19px);font-weight:780;line-height:1.15;overflow-wrap:anywhere}
  #home .ul777-rank-text span{font-size:11px;line-height:1.25;color:var(--muted)}
  #home .ul777-level-open{border:0;background:transparent;color:var(--muted);font:inherit;font-size:12px;min-height:44px;display:inline-flex;align-items:center;gap:4px;flex-shrink:0;padding:0 2px;cursor:pointer}
  #home .ul777-hud>.ul720-details{display:none}
  #home .ul777-xp{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums;margin:0 0 2px}
  /* v778: recap belongs to the same neutral card family as the three RPG tiles. */
  html:root body #home .ul777-hud>.uwr-home-button{box-sizing:border-box;grid-column:1/-1;width:100%;min-height:46px;margin:0 0 3px;padding:10px 12px;border:1px solid transparent;border-radius:12px;background:var(--panel2)!important;color:var(--text)!important;box-shadow:none!important;font-size:13px;font-weight:650;gap:8px;display:flex;align-items:center;justify-content:center;transition:opacity .15s ease,transform .15s ease}
  html:root body #home .ul777-hud>.uwr-home-button>svg{width:18px;height:18px;stroke-width:1.6;color:var(--muted);flex:none}
  html:root body #home .ul777-hud>.uwr-home-button>span{color:inherit;text-align:center}
  html:root body #home .ul777-hud>.uwr-home-button:active{opacity:.78;transform:scale(.99);box-shadow:none!important}
  html:root body #home .ul777-hud>.uwr-home-button:focus-visible{outline:2px solid var(--text);outline-offset:2px}
  @media(prefers-reduced-motion:reduce){html:root body #home .ul777-hud>.uwr-home-button{transition:none}html:root body #home .ul777-hud>.uwr-home-button:active{transform:none}}
  #home .ul777-hud>.ul767-tile{background:var(--panel2);border-color:transparent;border-radius:12px}
  #home .ul777-hud>.ul767-tile>summary{min-height:74px;padding:8px 3px;grid-template-columns:1fr;grid-template-rows:19px 17px 15px;justify-items:center;gap:3px}
  #home .ul777-hud>.ul767-tile>summary:after{display:none}
  #home .ul777-hud>.ul767-tile>summary .ul777-icon{width:18px;height:18px;color:var(--muted);grid-row:1;grid-column:1}
  #home .ul777-hud>.ul767-tile>summary b{grid-row:2;grid-column:1;font-size:14px;align-self:center;white-space:nowrap;line-height:1.1}
  #home .ul777-hud>.ul767-profile>summary b{font-size:clamp(9px,2.9vw,12px)}
  #home .ul777-hud>.ul767-tile>summary .ul767-tile-label{grid-row:3;grid-column:1;font-size:10.5px;line-height:1.2;color:var(--muted);font-weight:600}
  #home>.ul776-combined .calendar-head>b{font-size:16px;line-height:1.2;text-align:center}
  #home>.ul776-combined .today-main .ul777-today-sub{display:block;color:var(--muted);font-size:11px;margin-top:3px}
  html:root body #home>.ul776-combined .today-card[data-ul777-done] button.plus{background:transparent!important;color:var(--text)!important;box-shadow:none!important;border:0!important}
  html:root body #home>.ul776-combined .today-card[data-ul777-done] button.plus:before{content:''!important;width:9px!important;height:9px!important;border-right:2px solid currentColor!important;border-top:2px solid currentColor!important;border-radius:0!important;background:transparent!important;transform:translate(-65%,-50%) rotate(45deg)!important}
  html:root body #home>.ul776-combined .today-card[data-ul777-done] button.plus:after{display:none!important}
  .ul777-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.ul777-sheet-head h2{margin:0}.ul777-sheet-head button{min-width:44px;min-height:44px}
  .ul777-sheet-body{display:grid;gap:10px}.ul777-sheet-body .ul765-awards,.ul777-sheet-body .ul720-ranks{max-height:none;overflow:visible}.ul777-sheet-body .ul718-muted{margin:0;line-height:1.45}
  .ul777-sheet-body .ul720-meta{display:grid;grid-template-columns:1fr auto;gap:8px}.ul777-sheet-body .ul765-award{margin:0}
  @media(max-width:340px){#home>.ul718-card{padding:10px;column-gap:5px}#home>.ul718-card>.ul767-tile:not([open])>summary .ul767-tile-label{font-size:10px}}

  `;doc.head.appendChild(s);
 }
 function arrangeHome(root){
 const children=Array.from(root.children),find=cls=>children.find(n=>n.classList.contains(cls));
 const calendar=find('calendar-card'),card=find('ul718-card'),checkin=find('weekly-checkin-card'),stats=find('home-stats-v254');
 const draft=find('ub-hero-active')||children.find(n=>n.dataset?.workoutDraft);
 // Active drafts always precede the calendar/HUD and statistics, even when
 // the check-in arrives asynchronously or the dashboard is rebuilt.
 if(!calendar&&!draft){if(checkin&&card&&checkin.nextElementSibling!==card)checkin.after(card);return}
 const ordered=[checkin,draft,card,calendar].filter(Boolean);
 if(root.firstElementChild!==ordered[0])root.prepend(ordered[0]);
 for(let i=1;i<ordered.length;i++)if(ordered[i-1].nextElementSibling!==ordered[i])ordered[i-1].after(ordered[i]);
 if(calendar&&stats&&!find('client-plan-card-v255')&&calendar.nextElementSibling!==stats)calendar.after(stats);
}
 function calendarDays(completed,shown,today,resolve){
 const active=new Set(completed.map(r=>typeof r==='string'?r:r?.date).filter(d=>d&&d<=today));
 const start=monday(new Date(shown+'T12:00:00'));
 return Array.from({length:7},(_,i)=>{const d=shift(start,i),date=key(d);let planned=false,known=typeof resolve==='function';if(known)try{planned=!!resolve(d,date)}catch(_){known=false}return {date,status:active.has(date)?'done':!known?'unknown':planned?(date<today?'missed':'planned'):'rest'}});
}
 function decorateCombinedCalendar(root,card,days,today){
 if(!root||!card)return;
 if(card.parentElement!==root)root.append(card);
 root.classList.add('ul776-combined');
 const header=root.querySelector('.calendar-head>b'),range=weekRange(days);if(header&&range&&header.textContent!==range)header.textContent=range;
 const labels={done:'Выполнено',planned:'Запланировано',missed:'Нет отметки о завершении',rest:'Нет запланированной тренировки',unknown:'Расписание загружается'},glyph={done:'✓',planned:'•',missed:'×',rest:'–',unknown:'…'};
 Array.from(root.querySelectorAll('.datecell')).slice(0,7).forEach((cell,i)=>{
  const d=days[i];if(!d)return;
  // A calendar redraw can change the displayed week before the async decorator.
  if(cell.dataset.calendarDate&&cell.dataset.calendarDate!==d.date)return;
  let mark=cell.querySelector('.ul776-mark');if(!mark){mark=cell.ownerDocument.createElement('span');mark.className='ul776-mark';mark.setAttribute('aria-hidden','true');cell.append(mark)}
  if(mark.textContent!==glyph[d.status])mark.textContent=glyph[d.status];
  cell.dataset.ul776Status=d.status;cell.dataset.ul776Date=d.date;
  const old=cell.getAttribute('aria-label')||d.date;const base=old.split(' · Статус: ')[0];const label=base+' · Статус: '+labels[d.status];if(old!==label)cell.setAttribute('aria-label',label);
  cell.title=labels[d.status];
 });
 const title=root.querySelector('.today-card .today-main b'),icon=root.querySelector('.today-card .today-icon');
 const done=days.some(d=>d.date===today&&d.status==='done');
 // Today's card is always about today, even when browsing another week.
 // Caller passes an independently derived current-day completion flag below.
 return {title,icon,done};
}

 function syncTodayCard(calendar,done,W,records=[]){
 const card=calendar.querySelector('.today-card'),title=card?.querySelector('.today-main b'),icon=card?.querySelector('.today-icon'),button=card?.querySelector('.plus');
 if(!card||!title)return;
 if(done){
  if(!title.dataset.ul776Original)title.dataset.ul776Original=title.textContent;
  if(title.textContent!=='Тренировка выполнена')title.textContent='Тренировка выполнена';
  if(icon&&!icon.dataset.ul776Original){icon.dataset.ul776Original=icon.textContent;icon.textContent='✓'}
  card.dataset.ul777Done='true';
  let sub=card.querySelector('.ul777-today-sub');if(!sub){sub=card.ownerDocument.createElement('small');sub.className='ul777-today-sub';sub.textContent='Посмотреть результаты';title.after(sub)}
  const open=()=>{const ids=[...new Set(records.map(r=>r.id).filter(Boolean))];if(ids.length===1&&typeof W.openSession==='function')W.openSession(ids[0]);else W.calendarPlannerOpenDayV234?.(encodeURIComponent(key(new Date())))};
  if(button){button.removeAttribute('onclick');button.setAttribute('aria-label','Посмотреть результаты');button.onclick=e=>{e.stopPropagation();open()}}
  card.onclick=e=>{if(!e.target.closest('.plus'))open()};
 }else{
  if(title.dataset.ul776Original){title.textContent=title.dataset.ul776Original;delete title.dataset.ul776Original}
  if(icon?.dataset.ul776Original){icon.textContent=icon.dataset.ul776Original;delete icon.dataset.ul776Original}
  if(card.dataset.ul777Done){delete card.dataset.ul777Done;card.querySelector('.ul777-today-sub')?.remove();button?.removeAttribute('aria-label');W.calendarPlannerDecorateV234?.()}
 }
 }
 function install(W,D){
  styles(D);let queued=false,snapshot=null;
  // Share the same model the Home HUD actually displays, not a second streak calculation.
  W.unvrslHomeLevelSnapshot=()=>{
   let current;try{current=typeof cloud!=='undefined'?cloud:W.cloud}catch(_){}
   return snapshot?.date===key(new Date())&&snapshot.owner===(String(current?.user?.id||'')||null)?{...snapshot.progress}:null;
  };
  D.addEventListener('click',e=>{const trigger=e.target.closest?.('.ul777-hud [data-ul777-open],.ul777-hud .ul767-tile>summary');if(!trigger||typeof W.modal!=='function')return;const card=trigger.closest('.ul777-hud'),k=trigger.dataset.ul777Open||trigger.parentElement.dataset.panel;const detail=Array.from(card.querySelectorAll('details[data-panel]')).find(el=>el.dataset.panel===k);const content=sheetContent(detail,k);if(content){e.preventDefault();W.modal(content);}});
  function refresh(){
   const root=D.getElementById('home');if(!root)return;
   let state;try{state=typeof st!=='undefined'?st:W.st}catch(_){return}if(!state||!W.UNVRSLActivity)return;
   let c;try{c=typeof cloud!=='undefined'?cloud:W.cloud}catch(_){}
   const own=String(c?.user?.id||'')||null,records=W.UNVRSLActivity.completedWorkouts(state.sessions||[],[],{ownerId:own,currentId:state.current?.id,includeWorkload:true,includeSession:true});
   const planned=[],today=new Date();today.setHours(12,0,0,0);
   const calendar=typeof W.calendarPlanForDateV234==='function'?W.calendarPlanForDateV234:null,resolve=calendar||W.plannedForDate;
   if(typeof resolve==='function'){
    const done=new Set(records.map(x=>x.date)),start=monday(today);
    for(let i=0;i<520;i++){const p=[];let active=false;for(let j=0;j<7;j++){const d=shift(start,-7*i+j),k=key(d);if(done.has(k))active=true;try{if(resolve(calendar?k:d))p.push(k)}catch(_){}}planned.push(...p);if(i>0&&(p.length?!p.every(d=>done.has(d)):!active))break}
   }
   const model=derive({completed:records,planned,today:key(today),owner:own||'local'});
   snapshot={date:key(today),owner:own,progress:{level:model.level,name:model.name,streak:model.streak}};
   if(own&&records.length){try{const k='unvrsl:rank-v720:'+own,raw=W.localStorage.getItem(k),last=raw===null?null:Number(raw);if(last!==null&&Number.isFinite(last)&&model.level>last)W.toast?.('Новый уровень: '+model.name+'! Персонаж прокачался.');else if(last!==null&&Number.isFinite(last)&&model.level<last)W.toast?.('Текущий уровень: '+model.name+'. Можно вернуться к тренировкам в своём темпе.');if(last===null||model.level!==last)W.localStorage.setItem(k,String(model.level))}catch(_){}}
   const calendarHost=root.querySelector(':scope > .calendar-card'),canCombine=!!calendarHost?.querySelector('.dates'),markup=html(model,canCombine),old=root.querySelector(':scope > .ul718-card, :scope > .calendar-card > .ul718-card'),checkin=root.querySelector(':scope > .weekly-checkin-card');
   root.querySelectorAll(':scope > .card.streak').forEach(n=>n.remove());
   if(!old||old.dataset.signature!==markup||!Array.from(old.children).some(n=>n.classList.contains('uwr-home-button'))){const t=D.createElement('template');t.innerHTML=markup;const node=t.content.firstElementChild;node.dataset.signature=markup;if(old){const open=new Map([...old.querySelectorAll('details[data-panel]')].map(x=>[x.dataset.panel,x.open]));[...node.querySelectorAll('details[data-panel]')].forEach(x=>{x.open=!!open.get(x.dataset.panel)});old.replaceWith(node);}else if(checkin)checkin.after(node);else root.prepend(node)}
   arrangeHome(root);
   if(canCombine){
    const levelCard=root.querySelector(':scope > .ul718-card, :scope > .calendar-card > .ul718-card');
    let shown=today;try{if(typeof viewDate!=='undefined')shown=viewDate;else if(W.viewDate)shown=W.viewDate}catch(_){}
    const visible=calendarDays(records,key(shown),key(today),typeof resolve==='function'?(d,k)=>resolve(calendar?k:d):null);
    if(levelCard){decorateCombinedCalendar(calendarHost,levelCard,visible,key(today));syncTodayCard(calendarHost,records.some(r=>r.date===key(today)),W,records.filter(r=>r.date===key(today)));}
   }
   // Only remove obsolete standalone entries; never remove a nested recap button.
   Array.from(root.children).filter(n=>n.classList.contains('uwr-home-button')).forEach(n=>n.remove());

  }
  // Home is rebuilt by the base renderer, including on late cloud sync.
  // Finish the combined calendar/HUD in the same rendering turn; scheduling
  // from a mutation observer to rAF can leave a frame of the legacy markup.
  function flush(){if(!queued)return;queued=false;refresh()}
  function queue(){if(!queued){queued=true;W.queueMicrotask(flush)}}
  W.unvrslPrepareHomeLevel=()=>{queued=false;refresh()};
  function start(){const root=D.getElementById('home');if(!root)return;new MutationObserver(changes=>{const card=root.querySelector(':scope > .ul718-card, :scope > .calendar-card > .ul718-card');if(changes.some(x=>x.target===root)||!card||!Array.from(card.children).some(n=>n.classList.contains('uwr-home-button')))queue()}).observe(root,{childList:true,subtree:true});queue()}
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start,{once:true});else start();
  for(const event of ['unvrsl:history-updated','unvrsl:cloud-ready','unvrsl:auth-changed','unvrsl:storage-hydrated'])W.addEventListener(event,queue);
  W.addEventListener('focus',queue);W.addEventListener('pageshow',queue);W.addEventListener('storage',queue);W.unvrslRefreshLevel=queue;
 }
 return {levels,derive,rankScore,character,characterHtml,missionCatalog,weeklyMissions,missionsHtml,recapButton,html,styles,arrangeHome,calendarDays,decorateCombinedCalendar,syncTodayCard,weekRange,hud,sheetContent,install};
});
