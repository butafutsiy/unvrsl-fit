// Generated from canonical activity-summary.js and unvrsl-level.js; no browser installation.
const Activity=(()=>{const module={exports:{}};
'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLActivity=api})(typeof window==='undefined'?null:window,()=>{
 const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 function calendarDate(value){
  const match=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);if(!match)return null;
  const date=new Date(+match[1],+match[2]-1,+match[3],12);
  return date.getFullYear()===+match[1]&&date.getMonth()===+match[2]-1&&date.getDate()===+match[3]?date:null;
 }
 function workoutDate(s){
  const explicit=calendarDate(s.date||s.workout_date);if(explicit)return key(explicit);
  for(const value of [s.started,s.startedAt,s.ended,s.completedAt,s.finishedAt])if(value){const d=new Date(value);if(Number.isFinite(d.getTime())&&d.getFullYear()>=2000)return key(d)}
  return null;
 }
 const completedSet=s=>s?.ok===true||s?.completed===true||s?.done===true||s?.isCompleted===true||s?.status==='completed';
 function completed(s){
  if(!s||s.pendingCompletion||['cancelled','canceled','discarded'].includes(s.status)||!(s.ended||s.completedAt||s.finishedAt||s.status==='completed'))return false;
  return (s.ex||s.exercises||[]).some(e=>(e.set||e.sets||[]).some(completedSet))||(s.conditioning||[]).some(b=>b.status==='completed'&&b.result);
 }
 function durationMinutes(s){
  const start=new Date(s.started??s.startedAt).getTime(),end=new Date(s.ended??s.completedAt??s.finishedAt).getTime();
  return start>0&&end>start?Math.max(1,Math.round((end-start)/60000)):0;
 }
 function workload(s){
  let sets=0,reps=0,conditioning=0;
  for(const e of s.ex||s.exercises||[]){
   for(const set of e.set||e.sets||[]){
    if(!completedSet(set)||set.skipped||set.warmup===true||set.isWarmup===true||/warmup|warm-up|размин/i.test(String(set.type||set.kind||set.setRole||set.role||'')))continue;
    sets++;
    const r=Number(set.actualReps??set.r??set.reps);
    if(Number.isFinite(r)&&r>0)reps+=Math.min(20,Math.floor(r));
   }
  }
  for(const b of s.conditioning||[])if(b.status==='completed'&&b.result)conditioning++;
  return {sets,reps,conditioning};
 }
 function completedWorkouts(local=[],remote=[],{ownerId=null,deletedIds=[],currentId=null,includeWorkload=false,includeSession=false}={}){
  const deleted=new Set(deletedIds.map(String)),map=new Map();
  for(const s of [...remote,...local]){
   if(!s||ownerId&&s.userId&&String(s.userId)!==String(ownerId))continue;
   const id=s.id??s.external_id,date=workoutDate(s);
   if(id!=null&&(deleted.has(String(id))||currentId!=null&&String(id)===String(currentId)))continue;
   const identity=id!=null&&String(id)?'id:'+String(id):'legacy:'+JSON.stringify([date,s.started||s.startedAt||null,s.ended||s.completedAt||null,s.name||s.c||'',s.ex||s.exercises||[],s.conditioning||[]]);
   // The local copy can contain an offline date edit or an unfinished correction.
   // Reconcile identities before checking completion to avoid reviving the cloud copy.
   map.set(identity,{session:s,id:id==null||!String(id)?identity:String(id),date});
  }
  return [...map.values()].filter(x=>x.date&&completed(x.session)).map(x=>({id:x.id,date:x.date,duration:durationMinutes(x.session),...(includeWorkload?{workload:workload(x.session)}:{}),...(includeSession?{session:x.session}:{})}));
 }
 function uniqueRecords(records,until){
  const unique=new Map();
  for(const record of records){const date=calendarDate(record?.date);if(!date)continue;const normalized=key(date);if(normalized<=until)unique.set(String(record.id??normalized),{...record,date:normalized})}
  return [...unique.values()];
 }
 function summarize(records=[],now=new Date()){
  const today=new Date(now);today.setHours(12,0,0,0);if(!Number.isFinite(today.getTime()))throw Error('Invalid activity date');
  const until=key(today),weekStart=new Date(today),weekday=(today.getDay()+6)%7;weekStart.setDate(today.getDate()-weekday);
  const weekEnd=new Date(weekStart);weekEnd.setDate(weekEnd.getDate()+6);
  const previousWeek=new Date(weekStart);previousWeek.setDate(previousWeek.getDate()-7);
  const previousWeekEnd=new Date(previousWeek);previousWeekEnd.setDate(previousWeekEnd.getDate()+6);
  const monthStart=new Date(today.getFullYear(),today.getMonth(),1,12),previousMonth=new Date(today.getFullYear(),today.getMonth()-1,1,12);
  const previousMonthDays=new Date(today.getFullYear(),today.getMonth(),0,12).getDate(),comparedDays=Math.min(today.getDate(),previousMonthDays);
  const monthEnd=new Date(today.getFullYear(),today.getMonth(),comparedDays,12),previousMonthEnd=new Date(previousMonth.getFullYear(),previousMonth.getMonth(),comparedDays,12);
  const workouts=uniqueRecords(records,until),count=(start,end)=>workouts.filter(x=>x.date>=key(start)&&x.date<=key(end)).length;
  const weekCount=count(weekStart,weekEnd),previousWeekCount=count(previousWeek,previousWeekEnd),monthCount=count(monthStart,today),monthCompared=count(monthStart,monthEnd),previousMonthCount=count(previousMonth,previousMonthEnd);
  const start=new Date(today);start.setDate(start.getDate()-364);start.setDate(start.getDate()-(start.getDay()+6)%7);
  const byDate=new Map(),minutes=new Map();for(const w of workouts){byDate.set(w.date,(byDate.get(w.date)||0)+1);minutes.set(w.date,(minutes.get(w.date)||0)+Math.max(0,Number(w.duration)||0))}
  const days=[];for(let d=new Date(start);d<=today;d.setDate(d.getDate()+1))days.push({date:key(d),count:byDate.get(key(d))||0,minutes:minutes.get(key(d))||0});
  const weeks=[];for(let i=0;i<days.length;i+=7){
   const monday=calendarDate(days[i].date),weekDays=Array.from({length:7},(_,n)=>{const date=new Date(monday);date.setDate(date.getDate()+n);return days[i+n]||{date:key(date),count:0,minutes:0,future:true}});
   weeks.push({from:weekDays[0].date,until:weekDays[6].date,current:weekDays[0].date===key(weekStart),days:weekDays});
  }
  return{today:until,year:today.getFullYear(),yearCount:count(new Date(today.getFullYear(),0,1,12),today),week:{count:weekCount,previous:previousWeekCount,delta:weekCount-previousWeekCount,from:key(weekStart),until:key(weekEnd),previousFrom:key(previousWeek),previousUntil:key(previousWeekEnd)},month:{count:monthCount,previous:previousMonthCount,compared:monthCompared,delta:monthCompared-previousMonthCount,comparedDays,shorterPreviousMonth:comparedDays<today.getDate(),from:key(monthStart),until,comparedUntil:key(monthEnd),previousFrom:key(previousMonth),previousUntil:key(previousMonthEnd)},days,weeks};
 }
 function periodDetails(records=[],kind='week',now=new Date()){
  if(!['week','month','year'].includes(kind))throw Error('Invalid activity period');
  const summary=summarize(records,now),all=uniqueRecords(records,summary.today);
  function section(from,until){
   const days=new Map();for(const row of all)if(row.date>=from&&row.date<=until)days.set(row.date,(days.get(row.date)||0)+1);
   const entries=[...days].sort((a,b)=>b[0].localeCompare(a[0])).map(([date,count])=>({date,count}));
   return{from,until,count:entries.reduce((sum,x)=>sum+x.count,0),days:entries};
  }
  const period=summary[kind],current=section(kind==='year'?`${summary.year}-01-01`:period.from,kind==='week'?period.until:summary.today);
  const previous=kind==='year'?null:section(period.previousFrom,period.previousUntil);
  const compared=kind==='month'&&period.shorterPreviousMonth?section(period.from,period.comparedUntil):current;
  return{kind,summary,current,previous,compared,delta:previous?compared.count-previous.count:null};
 }
 function workoutWord(n){const a=Math.abs(n)%100,b=a%10;return a>=11&&a<=14?'тренировок':b===1?'тренировка':b>=2&&b<=4?'тренировки':'тренировок'}
 return{key,calendarDate,durationMinutes,completedWorkouts,summarize,periodDetails,workoutWord};
});

return module.exports;})();
const Level=(()=>{const module={exports:{}};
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
 function derive({completed=[],planned=[],today=key(new Date()),historyKnown=true}={}){
  if(!valid(today))throw Error('Invalid date');
  const start=monday(new Date(today+'T12:00:00')),done=new Set(completed.map(x=>typeof x==='string'?x:x?.date).filter(k=>valid(k)&&k<=today)),plan=new Set(planned.map(x=>typeof x==='string'?x:x?.date).filter(valid));
  const week=d=>Array.from({length:7},(_,i)=>{const date=key(shift(d,i));return{date,done:done.has(date),planned:plan.has(date),future:date>today}});
  const current=week(start),target=current.filter(d=>d.planned).length,finished=current.filter(d=>d.planned&&d.done).length;
  let streak=0,activityWeeks=0;for(let i=0;i<520;i++){const days=week(shift(start,-7*i)),p=days.filter(d=>d.planned),active=days.some(d=>d.done);const qualifies=p.length?p.every(d=>d.done):active;if(qualifies){streak++;if(!p.length)activityWeeks++;continue}if(i===0)continue;break}
  const score=rankScore(completed,today),xp=score.xp,i=rankOf(xp);
  const next=levels[i+1];
  return {...score,streak,historyKnown,activityWeeks,activeDays:current.filter(d=>d.done).length,target,done:finished,xp,level:i+1,name:levels[i][1],next:next?.[1]||null,nextXP:next?.[0]||null,remaining:next?next[0]-xp:0,percent:next?Math.round(100*xp/next[0]):100,days:current.map(d=>({...d,status:d.done?'done':!d.planned?'rest':d.future||d.date===today?'planned':'missed'}))};
 }
 const flame='<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4.4 0 7-3.1 7-7 0-3.5-2.2-6.1-4-7.5.2 2.2-.8 3.8-2 4.5.5-4-1.6-7.1-4-10 .2 3.5-1.2 5.2-2.6 7.3C5 11.4 5 13.3 5 15c0 3.9 2.6 7 7 7Z"/></svg>';
 const dumbbell='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 12h6M3 9v6m18-6v6M6 6h3v12H6zM15 6h3v12h-3z"/></svg>';
 const num=n=>Number(n).toLocaleString('ru-RU');
 const weeks=n=>{const a=n%100,b=n%10;return n+' '+(a>=11&&a<=14?'недель':b===1?'неделя':b>=2&&b<=4?'недели':'недель')};
 function html(m){
  if(!m)return '';
  const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],labels={done:'Выполнено',rest:'День отдыха / нет плана',planned:'Запланировано',missed:'Нет отметки о завершении'},glyph={done:'✓',rest:'–',planned:dumbbell,missed:'·'};
  return '<section class="ul718-card" aria-label="Серия тренировок и уровень"><div class="ul718-head">'+flame+'<div><div class="ul718-muted">Текущая серия</div><strong class="ul718-streak">'+weeks(m.streak)+'</strong><div class="ul718-muted">'+(m.target?('Выполнение плана: '+m.done+' / '+m.target):('Тренировочных дней на неделе: '+m.activeDays))+'</div></div></div><div class="ul718-week">'+m.days.map((d,i)=>'<div><span>'+days[i]+'</span><div class="ul718-day '+d.status+'" title="'+labels[d.status]+'" aria-label="'+days[i]+': '+labels[d.status]+'">'+glyph[d.status]+'</div></div>').join('')+'</div><div class="ul718-divider"></div><div class="ul718-level"><strong>LVL '+m.level+' · '+m.name+'</strong><span>'+num(m.xp)+(m.nextXP?' / '+num(m.nextXP):'')+' XP</span></div><div class="ul718-track" role="progressbar" aria-label="Опыт до следующего уровня" aria-valuenow="'+m.percent+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+m.percent+'%"></div></div><div class="ul718-muted">'+(m.next?'Следующий уровень: '+m.next+' · '+num(m.remaining)+' XP':'Максимальный уровень')+'</div><details class="ul720-details"><summary>Опыт и уровни</summary><div class="ul720-meta"><span>Всего заработано</span><strong>'+num(m.lifetimeXP)+' XP</strong><span>Потеряно за перерывы</span><strong>'+num(m.lostXP)+' XP</strong><span>Последний тренировочный день</span><strong>'+num(m.lastAward)+' XP</strong></div>'+(m.nextDecayIn!=null?'<p class="ul718-muted">До снижения уровня без тренировок: '+m.nextDecayIn+' дн.</p>':'')+'<p class="ul718-muted">50 XP за тренировочный день, 5 за рабочий подход, 1 за каждые 5 повторов (до 20 на подход), 10 за завершённый блок кондиционной работы. До 200 XP в день. Если подробностей нет, 100 XP за подтверждённый день. Через 14 дней без занятий теряется уровень, затем ещё один каждые 7 дней.</p><div class="ul720-ranks">'+levels.map(([xp,name],i)=>'<div class="'+(i+1===m.level?'current':'')+'"><span>LVL '+(i+1)+' · '+name+'</span><span>'+num(xp)+' XP</span></div>').join('')+'</div></details></section>';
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
  @media(max-width:360px){.ul718-card{padding:14px}.ul718-week{gap:3px}.ul718-day{min-height:38px}.ul718-level strong{font-size:15px}}
  `;doc.head.appendChild(s);
 }
 function install(W,D){
  styles(D);let queued=false;
  function refresh(){
   queued=false;const root=D.getElementById('home');if(!root)return;
   let state;try{state=typeof st!=='undefined'?st:W.st}catch(_){return}if(!state||!W.UNVRSLActivity)return;
   let c;try{c=typeof cloud!=='undefined'?cloud:W.cloud}catch(_){}
   const own=String(c?.user?.id||'')||null,records=W.UNVRSLActivity.completedWorkouts(state.sessions||[],[],{ownerId:own,currentId:state.current?.id,includeWorkload:true});
   const planned=[],today=new Date();today.setHours(12,0,0,0);
   const calendar=typeof W.calendarPlanForDateV234==='function'?W.calendarPlanForDateV234:null,resolve=calendar||W.plannedForDate;
   if(typeof resolve==='function'){
    const done=new Set(records.map(x=>x.date)),start=monday(today);
    for(let i=0;i<520;i++){const p=[];let active=false;for(let j=0;j<7;j++){const d=shift(start,-7*i+j),k=key(d);if(done.has(k))active=true;try{if(resolve(calendar?k:d))p.push(k)}catch(_){}}planned.push(...p);if(i>0&&(p.length?!p.every(d=>done.has(d)):!active))break}
   }
   const model=derive({completed:records,planned,today:key(today)});
   if(own&&records.length){try{const k='unvrsl:rank-v720:'+own,raw=W.localStorage.getItem(k),last=raw===null?null:Number(raw);if(last!==null&&Number.isFinite(last)&&model.level>last)W.toast?.('Новый уровень: '+model.name+'! Персонаж прокачался.');else if(last!==null&&Number.isFinite(last)&&model.level<last)W.toast?.('Текущий уровень: '+model.name+'. Можно вернуться к тренировкам в своём темпе.');if(last===null||model.level!==last)W.localStorage.setItem(k,String(model.level))}catch(_){}}
   const markup=html(model),old=root.querySelector(':scope > .ul718-card'),checkin=root.querySelector(':scope > .weekly-checkin-card');
   root.querySelectorAll(':scope > .card.streak').forEach(n=>n.remove());
   if(!old||old.dataset.signature!==markup){const t=D.createElement('template');t.innerHTML=markup;const node=t.content.firstElementChild;node.dataset.signature=markup;if(old)old.replaceWith(node);else if(checkin)checkin.after(node);else root.prepend(node)}
   const card=root.querySelector(':scope > .ul718-card');if(checkin&&checkin.nextElementSibling!==card)checkin.after(card);
  }
  function queue(){if(!queued){queued=true;W.requestAnimationFrame(refresh)}}
  function start(){const root=D.getElementById('home');if(!root)return;new MutationObserver(queue).observe(root,{childList:true});queue()}
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start,{once:true});else start();
  W.addEventListener('focus',queue);W.addEventListener('pageshow',queue);W.addEventListener('storage',queue);W.unvrslRefreshLevel=queue;
 }
 return {levels,derive,rankScore,html,styles,install};
});

return module.exports;})();
export function weeklyRecapText(rows, monday){
 const d=new Date(monday+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-7);const from=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+6);const until=d.toISOString().slice(0,10);
 const records=Activity.completedWorkouts([],rows.map(w=>({...w.payload,id:w.external_id||w.id,date:w.workout_date})),{includeWorkload:true}).filter(x=>x.date>=from&&x.date<=until);
 if(!records.length)return null;
 const sum=k=>records.reduce((a,b)=>a+(Number(b.workload?.[k])||0),0),days=new Set(records.map(x=>x.date)).size,xp=Level.rankScore(records,until).lifetimeXP;
 const f=s=>s.split('-').reverse().join('.');
 return ['UNVRSL WEEKLY RECAP','Твоя неделя. '+f(from)+' – '+f(until),'','Тренировок: '+records.length,'Тренировочных дней: '+days,'Рабочих подходов: '+sum('sets'),'Заработано: +'+xp+' XP','','Тоннаж, силовые достижения и карточка для сторис – в приложении, раздел «Твоя неделя».'].join('\n');
}
