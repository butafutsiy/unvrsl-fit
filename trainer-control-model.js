'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLTrainerControl=api})(typeof window==='undefined'?globalThis:window,function(){
 const DAY=86400000;
 const day=value=>{const s=String(value||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)?Date.parse(s+'T00:00:00Z'):NaN};
 const elapsed=(today,value)=>{const a=day(today),b=day(value);return Number.isFinite(a)&&Number.isFinite(b)?Math.max(0,Math.round((a-b)/DAY)):null};
 const median=values=>{const a=[...values].sort((a,b)=>a-b),i=Math.floor(a.length/2);return a.length?(a.length%2?a[i]:(a[i-1]+a[i])/2):null};
 function threshold(workouts){
  const dates=[...new Set(workouts.map(x=>day(x.workout_date)).filter(Number.isFinite))].sort((a,b)=>b-a);
  const gaps=dates.slice(1).map((x,i)=>(dates[i]-x)/DAY).filter(x=>x>0);
  return gaps.length>=3?Math.max(7,Math.min(30,Math.ceil(median(gaps)*2))):7;
 }
 function build(row,history,checkins,today,score,extras={}){
  const id=row.client_id, name=row.label||row.profile_name||'Клиент',out=[];
  const add=(kind,type,title,detail,anchor,priority=2,intakeId=null)=>out.push({id:id+'|'+kind+'|'+anchor,clientId:id,name,kind,type,title,detail,priority,intakeId});
  if(row.intake_status==='submitted'&&row.intake_id)add('intake','plans','Новая анкета','Нужно проверить ответы и назначить программу',row.intake_id,1,row.intake_id);
  else if(row.intake_status==='pending')add('intake-pending','plans','Ожидает анкету','Клиент ещё не отправил ответы',row.intake_id||'pending',3);
  else if(!row.has_program)add('no-plan','plans','Без программы','Тренировочный план не назначен','current',3);
  if(Array.isArray(history)){
   const workouts=history.filter(x=>Number(x.completed_sets)>0&&Number.isFinite(day(x.workout_date))&&day(x.workout_date)<=day(today)).sort((a,b)=>day(b.workout_date)-day(a.workout_date));
   const last=workouts[0],gap=last?elapsed(today,last.workout_date):null,limit=threshold(workouts);
   if(last&&gap>=limit)add('inactive','activity','Нет тренировок '+gap+' дн.','Последняя запись: '+last.workout_date,last.workout_date,1);
   else if(!last&&row.has_program)add('no-workout','activity','Нет записанных тренировок','Программа назначена, история занятий пока пуста','first',2);
   const comparable=workouts.filter(x=>x.avg_rpe!=null&&x.avg_rpe!==''&&Number.isFinite(Number(x.avg_rpe))).slice(0,2);
   if(comparable.length===2&&comparable.every(x=>Number(x.avg_rpe)>=9.5&&elapsed(today,x.workout_date)<=14))add('high-rpe','recovery','Высокий RPE в двух занятиях','Проверь нагрузку и самочувствие клиента',comparable.map(x=>x.id||x.workout_date).join('/'),2);
  }
  if(Array.isArray(checkins)){
   const sorted=[...checkins].filter(x=>Number.isFinite(day(x.checkin_date))&&day(x.checkin_date)<=day(today)).sort((a,b)=>day(b.checkin_date)-day(a.checkin_date));
   const latest=sorted[0],age=latest?elapsed(today,latest.checkin_date):null,points=latest?score(latest):null;
   if(latest&&age<7&&points!=null&&points<68)add('recovery-low','recovery','Низкая оценка восстановления','Чек-ин: '+points+'% · '+latest.checkin_date,latest.checkin_date,1);
   if(latest&&age>=7)add('checkin-due','recovery','Давно нет чек-ина','Последний чек-ин: '+latest.checkin_date,latest.checkin_date,3);
   else if(!latest&&row.has_program)add('checkin-none','recovery','Нет оценки восстановления','Чек-ин пока не заполнен','first',3);
  }
  const stats=extras.stats;
  if(stats){
    if(stats.setsCurrent>=4&&stats.setsPrevious>=4&&stats.countCurrent>=2&&stats.countPrevious>=2&&stats.coverage&&stats.setsCurrent<=stats.setsPrevious*.65)
      add('sets-drop','progress','Снижение числа выполненных подходов',stats.setsCurrent+' за 7 дней · ранее '+stats.setsPrevious,'week:'+stats.windowStart,2);
    if(stats.recoveryChange!=null&&stats.recoveryChange<=-15&&stats.recoveryAge<7&&stats.recoveryScore>=68)
      add('recovery-drop','recovery','Оценка восстановления снизилась','На '+Math.abs(stats.recoveryChange)+' п. п. относительно предыдущего чек-ина',stats.checkinDate,2);
    if(stats.measureKnown&&row.has_program&&stats.measureDate&&elapsed(today,stats.measureDate)>=30)
      add('measures-due','progress','Давно нет замеров','Последняя запись: '+stats.measureDate,stats.measureDate,3);
  }
  for(const x of (extras.strength||[])){
    if(x.monthChange==null||!Number.isFinite(x.monthChange)||Math.abs(x.monthChange)<5||!x.estimateDate||elapsed(today,x.estimateDate)>7)continue;
    const title=x.monthChange>0?'Рост расчётной силы':'Снижение расчётной силы';
    add(x.monthChange>0?'strength-up':'strength-down','progress',title,x.base+' · '+(x.monthChange>0?'+':'')+x.monthChange.toLocaleString('ru-RU')+'% за 30 дней',x.key+'|'+x.estimateDate,x.monthChange>0?3:2);
  }
  return out;
 }
 function visible(events,dismissed,now){return events.filter(e=>{const v=dismissed[e.id];return !(v==='done'||typeof v==='number'&&v>now)}).sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name,'ru')||a.kind.localeCompare(b.kind))}
 function dateOffset(today,n){return new Date(day(today)+n*DAY).toISOString().slice(0,10)}
 function stats(row,history,checkins,measures,today,score,strength=[],capped=false){
  const valid=Array.isArray(history)?history.filter(x=>Number(x.completed_sets)>0&&Number.isFinite(day(x.workout_date))&&day(x.workout_date)<=day(today)).sort((a,b)=>day(b.workout_date)-day(a.workout_date)):null;
  const within=(a,b)=>valid?.filter(x=>{const n=elapsed(today,x.workout_date);return n>=a&&n<=b})??null;
  const cur=within(0,6),prev=within(7,13),month=within(0,27);
  const sum=rows=>rows?.reduce((s,x)=>s+Number(x.completed_sets),0)??null;
  const coverage=!!valid&&(!capped||!!valid.at(-1)&&elapsed(today,valid.at(-1).workout_date)>=28);
  const ck=Array.isArray(checkins)?[...checkins].filter(x=>Number.isFinite(day(x.checkin_date))&&day(x.checkin_date)<=day(today)).sort((a,b)=>day(b.checkin_date)-day(a.checkin_date)):null;
  const latest=ck?.[0],previous=ck?.find(x=>x.checkin_date!==latest.checkin_date);
  const recoveryScore=latest?score(latest):null,old=previous&&Boolean(latest?.training_satisfaction!=null)===Boolean(previous.training_satisfaction!=null)&&Boolean(latest?.recovery!=null&&latest?.mood!=null&&latest?.motivation!=null)===Boolean(previous.recovery!=null&&previous.mood!=null&&previous.motivation!=null)?score(previous):null,age=latest?elapsed(today,latest.checkin_date):null;
  const rpes=(cur||[]).filter(x=>x.avg_rpe!=null&&x.avg_rpe!==''&&Number.isFinite(Number(x.avg_rpe))&&Number(x.avg_rpe)>0).map(x=>Number(x.avg_rpe));
  const measured=Array.isArray(measures)?measures.find(x=>Number.isFinite(day(x.measure_date))&&day(x.measure_date)<=day(today)):null;
  const strengthChanges=strength.filter(x=>x.monthChange!=null&&Number.isFinite(x.monthChange)&&x.estimateDate&&elapsed(today,x.estimateDate)<=7);
  return {clientId:row.client_id,name:row.label||row.profile_name||'Клиент',countCurrent:cur?.length??null,countPrevious:prev?.length??null,count28:coverage?month?.length??null:null,setsCurrent:sum(cur),setsPrevious:sum(prev),coverage,windowStart:dateOffset(today,-6),lastDate:valid?.[0]?.workout_date??null,usualLimit:valid?.length?threshold(valid):null,recoveryScore,recoveryAge:age,checkinDate:latest?.checkin_date??null,recoveryChange:recoveryScore!=null&&old!=null?recoveryScore-old:null,rpe:rpes.length?Math.round(rpes.reduce((a,b)=>a+b,0)/rpes.length*10)/10:null,measureKnown:Array.isArray(measures),measureDate:measured?.measure_date??null,strengthChanges:strengthChanges.length,strengthUp:strengthChanges.filter(x=>x.monthChange>=5).length,strengthDown:strengthChanges.filter(x=>x.monthChange<=-5).length};
 }
 function feed(row,history,checkins,today,records=[]){
  const result=[],name=row.label||row.profile_name||'Клиент',id=row.client_id;
  const push=(kind,key,date,title,detail,stamp)=>{if(!date||!Number.isFinite(day(date))||day(date)>day(today)||elapsed(today,date)>6)return;result.push({id:id+'|'+kind+'|'+key,clientId:id,name,kind,date,title,detail,stamp:Number.isFinite(Number(stamp))&&Number(stamp)>0?Number(stamp):0})};
  for(const x of history||[])if(Number(x.completed_sets)>0)push('workout',x.id,x.workout_date,'Тренировка сохранена',Number(x.completed_sets)+' подходов'+(x.avg_rpe!=null&&Number(x.avg_rpe)>0?' · RPE '+x.avg_rpe:''),x.payload?.ended);
  for(const x of checkins||[])push('checkin',x.id||x.checkin_date,x.checkin_date,'Заполнен чек-ин','Оценка восстановления',null);
  for(const x of records)push('record',x.id,x.date,x.title||'Лучший результат в загруженной истории',x.name+' · '+x.label,x.stamp);
  return result;
 }
 const numeric=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
 const byClient=rows=>{const m=new Map();for(const x of rows||[]){if(!m.has(x.clientId))m.set(x.clientId,[]);m.get(x.clientId).push(x)}return m};
 function clientViews(directory,{summaries=[],events=[],feed=[],monitor=[],marks={},ready=false,marksReady=false,failed=0,today,now=Date.now(),period='30',filter='all',feedFilter='all'}={}){
   const sm=new Map(summaries.map(x=>[x.clientId,x])),mo=new Map(monitor.map(x=>[x.clientId,x]));
   const ev=byClient(visible(events,marks,now)),all=byClient(events),activity=byClient(feed);
   return directory.map(row=>{
     const id=row.client_id,s=sm.get(id),m=mo.get(id),open=ev.get(id)||[],filtered=open.filter(x=>filter==='all'||x.type===filter);
     const items=(activity.get(id)||[]).filter(x=>feedFilter==='all'||x.kind===feedFilter).sort((a,b)=>b.date.localeCompare(a.date)||b.stamp-a.stamp);
     const rec=(m?.records||[]).filter(x=>Number.isFinite(day(x.date))&&day(x.date)<=day(today)&&elapsed(today,x.date)<=29);
     const trends=(m?.series||[]).filter(x=>numeric(x.periods?.[period]?.pct)!=null&&!x.stale).sort((a,b)=>b.periods[period].pct-a.periods[period].pct||a.name.localeCompare(b.name,'ru'));
     const attentionKnown=ready&&marksReady&&!failed;
     return {row,id,name:row.label||row.profile_name||'Клиент',stats:s,monitor:m,events:filtered,allEvents:open,hiddenEvents:(all.get(id)||[]).filter(x=>!open.some(y=>y.id===x.id)),feed:items,records:rec,trends,
       attentionKnown,priority:filtered.length?Math.min(...filtered.map(x=>x.priority)):attentionKnown?4:null,eventCount:filtered.length|| (attentionKnown?0:null),
       workoutCount:numeric(s?.countCurrent),sets:numeric(s?.setsCurrent),lastDate:s?.lastDate||row.last?.workout_date||null,
       recovery:s?.recoveryAge!=null&&s.recoveryAge<7?numeric(s.recoveryScore):null,
       activityCount:items.length|| (ready&&!failed?0:null),recordCount:rec.length|| (m?0:null),bestTrend:trends[0]||null,worstTrend:trends.at(-1)||null,bestPct:trends[0]?.periods[period].pct??null,worstPct:trends.at(-1)?.periods[period].pct??null};
   });
 }
 const sorts={
  clients:[['name','По имени'],['recent','Последняя тренировка'],['workouts','Больше тренировок'],['attention','Требуют внимания']],
  attention:[['attention','По приоритету'],['events','Больше событий'],['recovery','Низкое восстановление'],['inactive','Давно не тренировались'],['name','По имени']],
  feed:[['workouts','Больше тренировок'],['few','Меньше тренировок'],['recent','Последняя тренировка'],['inactive','Давно не тренировались'],['sets','Больше подходов'],['activity','Больше событий'],['name','По имени']],
  strength:[['records','Больше рекордов'],['growth','Наибольший прирост'],['decline','Наибольшее снижение'],['name','По имени']]
 };
 function sortClients(rows,key){
   const cmp=(a,b,dir=1)=>a==null?b==null?0:1:b==null?-1:typeof a==='string'?dir*a.localeCompare(b,'ru',{numeric:true}):dir*(a-b);
   const name=(a,b)=>cmp(a.name,b.name)||cmp(a.id,b.id);
   return [...rows].sort((a,b)=>{
     let order=0;
     if(key==='attention')order=cmp(a.priority,b.priority)||cmp(a.eventCount,b.eventCount,-1);
     if(key==='events')order=cmp(a.eventCount,b.eventCount,-1)||cmp(a.priority,b.priority);
     if(key==='recovery')order=cmp(a.recovery,b.recovery);
     if(key==='workouts'||key==='few')order=cmp(a.workoutCount,b.workoutCount,key==='few'?1:-1);
     if(key==='sets')order=cmp(a.sets,b.sets,-1);
     if(key==='activity')order=cmp(a.activityCount,b.activityCount,-1);
     if(key==='recent')order=cmp(a.lastDate,b.lastDate,-1);
     if(key==='inactive')order=cmp(a.lastDate??(a.workoutCount===0&&a.stats?'0000-00-00':null),b.lastDate??(b.workoutCount===0&&b.stats?'0000-00-00':null));
     if(key==='records')order=cmp(a.recordCount,b.recordCount,-1);
     if(key==='growth')order=cmp(a.bestPct,b.bestPct,-1);
     if(key==='decline')order=cmp(a.worstPct,b.worstPct);
     return order||name(a,b);
   });
 }
 function weeklyReport(view,today){
   const s=view?.stats;if(!s||!s.coverage||s.countCurrent==null||s.countPrevious==null||s.setsCurrent==null||s.setsPrevious==null)return null;
   const start=dateOffset(today,-6);
   const fmt=v=>String(v).replace('.',',');
   const lines=['UNVRSL FIT · Итоги за 7 дней',start+' – '+today,'','Клиент: '+view.name,'Тренировки: '+s.countCurrent+' (ранее '+s.countPrevious+')','Подходы: '+s.setsCurrent+' (ранее '+s.setsPrevious+')'];
   if(s.rpe!=null)lines.push('Средний RPE: '+fmt(s.rpe));
   if(s.recoveryScore!=null&&s.recoveryAge!=null&&s.recoveryAge<7)lines.push('Последний чек-ин: '+s.recoveryScore+'%');
   const records=(view.records||[]).filter(x=>Number.isFinite(day(x.date))&&elapsed(today,x.date)<=6&&day(x.date)<=day(today));
   if(records.length){lines.push('','Лучшие результаты за неделю:');for(const r of records.slice(0,5))lines.push('• '+r.name+' · '+r.label);}
   lines.push('','Данные по сохранённым тренировкам.');return lines.join('\n');
 }
 return {build,threshold,elapsed,visible,stats,feed,dateOffset,clientViews,sortClients,sorts,weeklyReport};
});
