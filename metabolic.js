'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.UNVRSLMetabolic=api})(typeof window==='undefined'?null:window,function metabolicFactory(){
 const DAY=86400000, WINDOW=21;
 const dateKey=d=>d.toISOString().slice(0,10);
 const parse=d=>{if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;const t=Date.parse(d+'T12:00:00Z');return Number.isFinite(t)&&dateKey(new Date(t))===d?t:null};
 const add=(d,n)=>dateKey(new Date(parse(d)+n*DAY));
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const round=(n,step=1)=>Math.round(n/step)*step;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const numeric=n=>typeof n==='number'&&Number.isFinite(n);
 const median=a=>{const s=[...a].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
 function consumed(day){
  const entries=[...Object.values(day?.eaten||{}),...(Array.isArray(day?.extra)?day.extra:[])];
  if(!entries.length)return null;
  const seen=new Set(),rows=[];
  for(const x of entries){
   if(!x||!x.id||seen.has(String(x.id))||!x.nutrition||!['k','p','f','c'].every(k=>numeric(x.nutrition[k])&&x.nutrition[k]>=0))return null;
   seen.add(String(x.id));rows.push([String(x.id),x.nutrition.k,x.nutrition.p,x.nutrition.f,x.nutrition.c]);
  }
  rows.sort((a,b)=>a[0].localeCompare(b[0]));
  const kcal=rows.reduce((n,x)=>n+x[1],0);
  return kcal>0?{kcal,signature:JSON.stringify(rows)}:null;
 }
 function confirmed(day){const c=consumed(day);return !!c&&day?.metabolicComplete?.signature===c.signature}
 function mark(day,on){if(!on)return null;const c=consumed(day);if(!c)throw Error('Сначала запиши фактически съеденную еду');return {signature:c.signature,at:Date.now()}}
 function weights(raw=[],deleted=[],today){
  const gone=new Set(deleted.map(x=>String(x?.d||x||'').slice(0,10))),m=new Map();
  for(const row of raw){const d=String(row?.d||row?.date||row?.measure_date||'').slice(0,10),v=Number(row?.v??row?.w??row?.value??row?.weight_kg);
   if(parse(d)===null||d>today||gone.has(d)||!Number.isFinite(v)||v<25||v>400)continue;
   m.set(d,v);
  }
  return [...m].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,kg])=>({date,kg}));
 }
 function analyze({days={},bodyweights=[],deleted=[],today,profile=null,target=null,protocol=null,trainerLocked=false}={}){
  if(parse(today)===null)throw Error('Invalid metabolic date');
  const end=add(today,-1),start=add(end,-WINDOW+1),dates=Array.from({length:WINDOW},(_,i)=>add(start,i));
  const ww=weights(bodyweights,deleted,today),window=ww.filter(x=>x.date>=start&&x.date<=end);
  const logs=dates.map(date=>({date,confirmed:confirmed(days[date]),kcal:consumed(days[date])?.kcal??null}));
  const full=logs.filter(x=>x.confirmed),points=[];
  for(const date of dates){const group=ww.filter(x=>x.date>=add(date,-6)&&x.date<=date);if(group.length>=3)points.push({date,kg:round(median(group.map(x=>x.kg)),.01)})}
  const first=window.filter(x=>x.date<=add(start,6)),last=window.filter(x=>x.date>=add(end,-6));
  const age=Number(profile?.inputs?.age),height=Number(profile?.inputs?.height),bmr=Number(profile?.bmr?.value),latest=ww.at(-1)?.kg??null;
  const adult=Number.isFinite(age)&&age>=18&&age<=100&&height>=120&&height<=230&&latest!==null&&latest/(height/100)**2>=18.5;
  let trend=null,estimate=null,range=null,proposal=null,reason='Недостаточно данных';
  if(first.length>=3&&last.length>=3){const delta=median(last.map(x=>x.kg))-median(first.map(x=>x.kg)),span=(median(last.map(x=>parse(x.date)))-median(first.map(x=>parse(x.date))))/DAY;
   if(span>0)trend={kgWeek:round(delta/span*7,.01),daily:delta/span,from:median(first.map(x=>x.kg)),to:median(last.map(x=>x.kg))};
  }
  const average=full.length?round(mean(full.map(x=>x.kcal)),1):null;
  if(full.length!==WINDOW||window.length<9||!trend){reason='Для оценки расхода нужны 21 полностью записанный день и минимум 9 взвешиваний (от 3 в первой и последней неделе).'}
  else if(!adult||!Number.isFinite(bmr)||bmr<=0){reason='Оценка расхода доступна после заполнения взрослого профиля КБЖУ.'}
  else if(Math.abs(trend.kgWeek)>latest*.01||full.some(x=>x.kcal<1000||x.kcal>6500)){reason='Данные нестабильны или требуют проверки. Не меняй цель по этому расчёту.'}
  else{
   const central=average-7700*trend.daily,lo=average-5000*trend.daily,hi=average-9500*trend.daily;
   if(central<bmr||central>bmr*2.7){reason='Расчёт расхода выходит за разумный диапазон относительно базового обмена. Проверь дневник и взвешивания.'}
   else{
    estimate=round(central,50);range=[round(Math.min(lo,hi),50),round(Math.max(lo,hi),50)];reason='Предварительная оценка по энергетическому балансу; не измерение обмена веществ.';
    const current=Number(target?.k),p=Number(target?.p),fat=Number(target?.f),c=Number(target?.c),bmi=latest/(height/100)**2;
    if(!trainerLocked&&['cut','maintain','gain'].includes(protocol)&&Number.isFinite(current)&&current>=1600&&[p,fat,c].every(x=>Number.isFinite(x)&&x>0)&&Math.abs(current-average)<=200&&(protocol!=='cut'||bmi>=22)){
     const desired=estimate*({cut:.875,maintain:1,gain:1.10}[protocol]);
     const diff=desired-current,step=Math.abs(diff)<100?0:clamp(round(diff,50),-100,100);
     const k=round(current+step),carbs=round((k-4*p-9*fat)/4);
     if(k>=Math.max(1600,bmr)&&carbs>0&&Math.abs(4*p+9*fat+4*c-current)<=current*.1)proposal={k,p,f:fat,c:step?carbs:c,delta:step};
    }
   }
  }
  return {start,end,required:WINDOW,confirmed:full.length,weighIns:window.length,average,latest,points,trend,estimate,range,proposal,reason,trainerLocked};
 }
 const fmt=(n,d=0)=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:d});
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function chart(points){
  if(points.length<2)return '';
  const min=Math.min(...points.map(p=>p.kg))-.2,max=Math.max(...points.map(p=>p.kg))+.2,first=parse(points[0].date),span=Math.max(DAY,parse(points.at(-1).date)-first);
  const path=points.map((p,i)=>(i?'L':'M')+(12+296*(parse(p.date)-first)/span).toFixed(1)+' '+(10+58*(max-p.kg)/(max-min)).toFixed(1)).join(' ');
  return '<svg class="mt771-chart" viewBox="0 0 320 80" role="img" aria-label="Сглаженный тренд веса"><path d="M12 69 H308" stroke="var(--line)" fill="none"/><path d="'+path+'" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg><div class="mt771-axis"><small>'+esc(points[0].date.slice(5).split('-').reverse().join('.'))+'</small><small>'+esc(points.at(-1).date.slice(5).split('-').reverse().join('.'))+'</small></div>';
 }
 function html(model,day,activeDate,today){
  const isComplete=confirmed(day),hasFood=!!consumed(day),future=activeDate>today;
  const metric=(label,value,unit='')=>'<div class="mt771-metric"><small>'+label+'</small><strong>'+value+(unit?' <small>'+unit+'</small>':'')+'</strong></div>';
  const trend=model.trend?((model.trend.kgWeek>0?'+':'')+fmt(model.trend.kgWeek,2)):'—';
  return '<section class="mt771"><div class="mt771-day"><div><b>Дневник за день</b><small>'+(future?'Будущая дата':isComplete?'Все приёмы подтверждены':'Подтверди, когда записана вся еда и напитки')+'</small></div><button type="button" class="btn tiny" data-mp="metabolic-complete" aria-pressed="'+isComplete+'"'+(future||!hasFood?' disabled':'')+'>'+(isComplete?'✓ Готово':'Подтвердить')+'</button></div><details class="mt771-panel" data-metabolic-panel><summary><span><b>METABOLIC</b><small>Расход энергии и тренд веса</small></span><strong>'+(model.estimate?fmt(model.estimate)+' ккал':model.confirmed+' / '+model.required)+'</strong><span aria-hidden="true">⌄</span></summary><div class="mt771-body"><div class="mt771-grid">'+metric('Расход энергии',model.estimate?fmt(model.estimate):'—','ккал/день')+metric('Среднее потребление',model.average!==null?fmt(model.average):'—','ккал/день')+metric('Последний вес',model.latest===null?'—':fmt(model.latest,2),'кг')+metric('Тренд веса',trend,'кг/нед.')+'</div>'+chart(model.points)+'<div class="mt771-data"><span>Полные дни · '+model.confirmed+'/'+model.required+'</span><span>Взвешивания · '+model.weighIns+'/9+</span></div><div class="mt771-track"><i style="width:'+Math.min(100,model.confirmed/model.required*100)+'%"></i></div><p class="mp-copy">'+esc(model.reason)+'</p>'+(model.range?'<p class="mp-copy">Чувствительность к допущению о составе изменения веса: '+fmt(model.range[0])+'–'+fmt(model.range[1])+' ккал/день. Это не доверительный интервал.</p>':'')+(model.trainerLocked?'<p class="mp-copy">Цель КБЖУ устанавливает тренер.</p>':model.proposal?'<div class="mt771-proposal"><small>Предложение для обсуждения · '+(model.proposal.delta===0?'сохранить цель':(model.proposal.delta>0?'+':'')+model.proposal.delta+' ккал')+'</small><strong>'+fmt(model.proposal.k)+' ккал</strong><small>Б '+fmt(model.proposal.p)+' · Ж '+fmt(model.proposal.f)+' · У '+fmt(model.proposal.c)+' г</small><p class="mp-copy">Цель не меняется автоматически. Пересмотри её в настройках КБЖУ при необходимости.</p></div>':'')+'<p class="mp-copy">21 завершённый день, медианы веса за 7 дней. Вода, гликоген, погрешность дневника и адаптация организма влияют на результат. Для взрослых; не для беременности, грудного вскармливания или расстройств пищевого поведения.</p></div></details></section>';
 }
 return {WINDOW,consumed,confirmed,mark,weights,analyze,html,chart};
});
