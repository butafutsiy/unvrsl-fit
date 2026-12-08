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
 function build(row,history,checkins,today,score){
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
  return out;
 }
 function visible(events,dismissed,now){return events.filter(e=>{const v=dismissed[e.id];return !(v==='done'||typeof v==='number'&&v>now)}).sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name,'ru')||a.kind.localeCompare(b.kind))}
 return {build,threshold,elapsed,visible};
});
