'use strict';
(()=>{
  const W=window,D=document,REV=334;
  if(W.__unvrslOfflineProgressV328)return;
  W.__unvrslOfflineProgressV328=true;W.__unvrslOfflineProgressV324=true;W.__unvrslOfflineProgressV323=true;W.__unvrslOfflineProgressV322=true;W.__unvrslOfflineProgressV321=true;

  const MEASURES=[
    ['chest','Грудь'],['waist','Талия'],['abdomen','Живот'],['hips','Ягодицы'],
    ['thigh','Бедро'],['arm','Рука'],['calf','Икра']
  ];
  const NUT_ACTIVITY={sedentary:'Сидячая',low:'Невысокая',moderate:'Умеренная',high:'Высокая',very_high:'Очень высокая'};
  const state={id:null,data:null,measureKey:'waist'};
  let chartId=0;

  const A=v=>Array.isArray(v)?v:[];
  const N=v=>{if(v===''||v==null)return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
  const E=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const T=v=>encodeURIComponent(String(v??'')).replace(/'/g,'%27');
  const fmt=(v,d=1)=>{const n=N(v);return n==null?'—':n.toFixed(d).replace(/\.0$/,'').replace('.',',')};
  const iso=()=>new Date().toISOString();
  const today=()=>{const n=new Date(),local=new Date(n.getTime()-n.getTimezoneOffset()*60000);return local.toISOString().slice(0,10)};
  const day=v=>{if(!v)return'—';const p=String(v).slice(0,10).split('-');return p.length===3?`${p[2]}.${p[1]}.${p[0]}`:String(v)};
  const shortDay=v=>{if(!v)return'';const p=String(v).slice(0,10).split('-');return p.length===3?`${p[2]}.${p[1]}`:String(v)};
  const sourceKey=v=>v==='client'?'client':'trainer';
  const sourceName=v=>sourceKey(v)==='client'?'Клиент':'Тренер';
  const sourceBadge=v=>`<span class="ofp-source ${sourceKey(v)}">${sourceName(v)}</span>`;
  // Historical stored maxima remain visible. New estimates share the workout
  // intensity, RPE and recovery filters, including first-time calibration.
  const strengthScore=(weight,reps,rpe=null,rir=null,deload=false)=>
    W.WorkoutDomain.strengthEvidence(weight,reps,rpe,rir,{deload:!!deload});
  const e1rm=(weight,reps,rpe=null,rir=null,deload=false)=>
    strengthScore(weight,reps,rpe,rir,deload).estimate;
  // Only for visual history: a deload has a descriptive e1RM, but its saved
  // e1rm remains null, so TM / weekly loads / autoweight cannot consume it.
  function chartOnlyE1rm(row){
    if(!row?.is_deload)return N(row?.e1rm);
    const w=N(row.weight_kg),reps=N(row.reps),rpe=N(row.rpe),rir=N(row.rir);
    if(!(w>0)||!Number.isInteger(reps)||reps<1||reps>30)return null;
    const effort=rpe??(rir!=null?10-rir:null);
    if(effort!=null&&effort>=4&&effort<=10)return +(w*(1+(reps+10-effort)/30)).toFixed(1);
    return +(w*(1+reps/30)).toFixed(1); // legacy, uncalibrated chart estimate
  }
  function reliableOfflineMean(rows) {
    // Arithmetic mean of EVERY eligible working set, not a weighted or
    // median-trimmed subset. No silent exclusion of successful records.
    const included=[],excluded={recovery:0,unqualified:0};
    for(const row of A(rows)){
      if(row.is_deload===true){excluded.recovery++;continue}
      const score=strengthScore(row.weight_kg,row.reps,row.rpe,row.rir,false);
      if(!(score.confidenceWeight>0)){excluded.unqualified++;continue}
      included.push({date:row.measured_at,weight:N(row.weight_kg),reps:N(row.reps),
        rpe:N(row.rpe)??(N(row.rir)!=null?10-N(row.rir):null),
        e1rm:score.estimate,confidenceWeight:score.confidenceWeight,tier:score.tier,
        confirmedSingle:N(row.reps)===1&&N(row.weight_kg)>0&&(N(row.rpe)??(N(row.rir)!=null?10-N(row.rir):null))>=7
          ?N(row.weight_kg):null});
    }
    // Auxiliary 70–75% observations are allowed only until full-strength
    // evidence exists; they must not bias the eligible historical mean.
    const effective=included.some(row=>row.tier!=='auxiliary')?
      included.filter(row=>row.tier!=='auxiliary'):included;
    const count=effective.length,estimate=count?
      effective.reduce((total,row)=>total+row.e1rm,0)/count:null;
    return {estimate,count,total:A(rows).length,included:effective,excluded};
  }
  function age(v){if(!v)return null;const d=new Date(`${v}T12:00:00`);if(Number.isNaN(d.getTime()))return null;const n=new Date();let x=n.getFullYear()-d.getFullYear(),m=n.getMonth()-d.getMonth();if(m<0||(m===0&&n.getDate()<d.getDate()))x--;return x>=14&&x<=100?x:null}
  function measure(row,key){const n=N(row?.measurements?.[key]);return n!=null&&n>0?n:null}
  function signed(v,unit){const n=N(v);if(n==null)return'';const x=Math.round(n*10)/10;return`${x>0?'+':''}${String(x).replace('.',',')} ${unit}`}
  function change(points){if(points.length<2)return null;return +(points[points.length-1].value-points[0].value).toFixed(1)}
  function chronological(rows,dateKey){return A(rows).slice().sort((a,b)=>String(a?.[dateKey]||'').localeCompare(String(b?.[dateKey]||'')))}

  function lineChart(points,{color='var(--accent)',unit='',label='Динамика'}={}){
    const clean=A(points).map(x=>({date:String(x.date||''),value:N(x.value),source:sourceKey(x.source),note:String(x.note||'')})).filter(x=>x.date&&x.value!=null).slice(-80);
    if(!clean.length)return'<div class="ofp-chart-empty">Пока нет данных для графика</div>';
    const count=clean.length,w=Math.max(270,104+Math.max(0,count-1)*48),h=156,L=52,R=52,T=34,B=30,vals=clean.map(x=>x.value),lo0=Math.min(...vals),hi0=Math.max(...vals),span=Math.max(1,hi0-lo0),lo=lo0-span*.14,hi=hi0+span*.14,range=hi-lo,selected=count-1,graphId=`ofp-chart-${REV}-${++chartId}`,gradientId=`ofp-grad-${REV}-${chartId}`;
    const first=Date.parse(clean[0].date),lastDate=Date.parse(clean[count-1].date),dateRange=lastDate-first;
    const xy=clean.map((x,i)=>({x:count===1?w/2:L+(dateRange>0?(Date.parse(x.date)-first)/dateRange:i/(count-1))*(w-L-R),y:h-B-(x.value-lo)/range*(h-T-B),...x})),path=xy.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),area=`M ${xy[0].x.toFixed(1)} ${h-B} ${path.replace(/^M/,'L')} L ${xy[count-1].x.toFixed(1)} ${h-B} Z`,last=clean[selected];
    const pointsHtml=xy.map((p,i)=>{const text=`${fmt(p.value)} ${unit}`,pw=Math.min(100,Math.max(45,text.length*6+12)),py=Math.max(4,p.y-28);return`<g class="ofp-graph-point ${i===selected?'on':''}" data-ofp-point="${i}" data-ofp-x="${p.x.toFixed(1)}" role="button" tabindex="0" aria-label="${E(day(p.date))}, ${E(text)}" onclick="offlineProgressChartPointV328('${graphId}',${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();offlineProgressChartPointV328('${graphId}',${i})}"><circle class="ofp-point-hit" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="21"/><rect class="ofp-point-pill" x="${(p.x-pw/2).toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="20" rx="8"/><text class="ofp-point-value" x="${p.x.toFixed(1)}" y="${(py+14).toFixed(1)}" text-anchor="middle">${E(text)}</text><circle class="ofp-point-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"/></g>`}).join('');
    const chips=clean.map((p,i)=>`<button type="button" class="ofp-point-chip ${i===selected?'on':''}" data-ofp-chip="${i}" data-date="${E(day(p.date))}" data-value="${E(`${fmt(p.value)} ${unit}`)}" data-source="${E(p.source)}" data-note="${E(p.note)}" onclick="offlineProgressChartPointV328('${graphId}',${i})"><b>${E(fmt(p.value))} ${E(unit)}</b><span>${E(day(p.date))}</span><small>${E(sourceName(p.source))}</small></button>`).join('');
    return `<div id="${graphId}" class="ofp-chart" role="group" aria-label="${E(label)}"><div class="ofp-chart-focus"><div><span>Выбранная точка</span><b data-ofp-focus-value>${E(fmt(last.value))} ${E(unit)}</b></div><div class="ofp-chart-focus-side"><strong data-ofp-focus-date>${E(day(last.date))}</strong><span data-ofp-focus-source class="ofp-source ${E(last.source)}">${E(sourceName(last.source))}</span></div><p data-ofp-focus-note${last.note?'':' hidden'}>${E(last.note)}</p></div><div class="ofp-chart-canvas" data-ofp-canvas data-ofp-end><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMinYMid meet" width="${w}" height="${h}" style="width:${w}px;min-width:${w}px;height:${h}px;flex-shrink:0"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><line x1="${L}" y1="${h-B}" x2="${w-R}" y2="${h-B}" stroke="var(--line)"/><line x1="${L}" y1="${h/2}" x2="${w-R}" y2="${h/2}" stroke="var(--muted)" stroke-opacity=".45" stroke-dasharray="4 5"/><path d="${area}" fill="url(#${gradientId})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${pointsHtml}${xy.filter((p,i)=>i===0||i===xy.length-1||p.x-xy[i-1].x>56&&xy[xy.length-1].x-p.x>48).map(p=>`<text class="ofp-x-label" x="${p.x.toFixed(1)}" y="${h-8}" text-anchor="middle">${E(shortDay(p.date))}</text>`).join('')}</svg></div><div class="ofp-point-scroll" data-ofp-end>${chips}</div></div>`
  }

  function strengthSeries(rows){
    const sorted=chronological(rows,'measured_at');
    const mode=sorted.some(x=>chartOnlyE1rm(x)>0)?'e1rm':sorted.some(x=>N(x.weight_kg)>0)?'weight':'reps';
    const label=mode==='e1rm'?'Расчётный 1ПМ':mode==='weight'?'Рабочий вес':'Повторения',unit=mode==='reps'?'повт.':'кг';
    const points=sorted.map(x=>({date:x.measured_at,value:mode==='e1rm'?chartOnlyE1rm(x):mode==='weight'?N(x.weight_kg):N(x.reps),source:x.entry_source,note:x.is_deload?['Разгрузка · только график · не для автовеса',x.notes].filter(Boolean).join(' · '):x.notes})).filter(x=>x.value!=null);
    return{mode,label,unit,points}
  }

  async function loadEntries(table,id,dateKey){
    const c=W.cloud,rows=[];
    for(let offset=0;;offset+=500){
      const result=await c.client.from(table).select('*').eq('offline_client_id',id).eq('trainer_id',c.user.id).order(dateKey,{ascending:true}).order('created_at',{ascending:true}).order('id',{ascending:true}).range(offset,offset+499);
      if(result.error)return result;
      rows.push(...A(result.data));if(A(result.data).length<500)return {data:rows,error:null};
    }
  }
  async function journalMeta(c,id){
    if(typeof c?.client?.rpc!=='function')return{data:null,error:null};
    try{const r=await c.client.rpc('offline_journal_profile_meta_v792',{p_profile_id:id});return{data:r?.data&&typeof r.data==='object'&&Object.prototype.hasOwnProperty.call(r.data,'balance')?r.data:null,error:r?.error||null}}catch(error){return{data:null,error}}
  }
  async function loadDetail(id){
    const c=W.cloud;if(!c?.client||!c?.user)return{error:new Error('Нет подключения к аккаунту тренера')};
    const [client,measurements,strengths,journal]=await Promise.all([
      c.client.from('offline_clients').select('*').eq('id',id).eq('trainer_id',c.user.id).single(),
      loadEntries('offline_client_measurements',id,'measure_date'),
      loadEntries('offline_client_strengths',id,'measured_at'),
      journalMeta(c,id)
    ]);
    return{client:client.data,measurements:measurements.data||[],strengths:strengths.data||[],journalClient:journal.data||null,journalUnknown:!!journal.error,error:client.error||measurements.error||strengths.error}
  }

  function weightPoints(data){return chronological(data?.measurements,'measure_date').map(x=>({id:x.id,date:x.measure_date,value:N(x.weight_kg),source:x.entry_source,note:x.notes})).filter(x=>x.value!=null&&x.value>0)}
  function availableMeasures(data){return MEASURES.map(([key,name])=>({key,name,points:chronological(data?.measurements,'measure_date').map(x=>({date:x.measure_date,value:measure(x,key),source:x.entry_source,note:x.notes})).filter(x=>x.value!=null)})).filter(x=>x.points.length)}
  function strengthGroups(data){
    const map=new Map();A(data?.strengths).forEach(row=>{const key=String(row.exercise_key||row.exercise_name||'').trim();if(!key)return;if(!map.has(key))map.set(key,{key,name:row.exercise_name||'Упражнение',rows:[]});map.get(key).rows.push(row)});
    return[...map.values()].sort((a,b)=>String(b.rows[b.rows.length-1]?.measured_at||'').localeCompare(String(a.rows[a.rows.length-1]?.measured_at||'')))
  }
  function latestWeight(data){const p=weightPoints(data);return p[p.length-1]?.value??null}
  function nutritionPlan(data){
    let value=data?.client?.nutrition_plan;if(!value)return null;
    if(typeof value==='string')try{value=JSON.parse(value)}catch(_){return null}
    return value&&typeof value==='object'?value:null
  }
  function kcal(v){const n=N(v);return n==null?'—':Math.round(n).toLocaleString('ru-RU')}
  function nutritionDefaults(data){
    const c=data?.client||{},saved=nutritionPlan(data)?.inputs||{},profileSex=['male','female'].includes(c.sex)?c.sex:'',profileAge=age(c.birth_date),profileHeight=N(c.height_cm),profileWeight=latestWeight(data);
    return{
      sex:profileSex||(['male','female'].includes(saved.sex)?saved.sex:''),
      age:profileAge??saved.age??'',height:profileHeight>=120&&profileHeight<=230?profileHeight:(saved.height??''),weight:profileWeight>=35&&profileWeight<=300?profileWeight:(saved.weight??''),
      overweight:saved.overweight===true||saved.overweight==='yes',steps:saved.steps??8000,strengthSessions:saved.strengthSessions??3,
      dailyActivity:NUT_ACTIVITY[saved.dailyActivity]?saved.dailyActivity:'moderate',activityFactor:saved.activityFactor??'',
      workType:saved.workType||'sedentary',trainingIntensity:saved.trainingIntensity||'moderate',cardioSessions:saved.cardioSessions??0,cardioMinutes:saved.cardioMinutes??30
    }
  }
  function nutritionIsStale(data){
    const saved=nutritionPlan(data)?.inputs;if(!saved)return false;const current=nutritionDefaults(data);
    if(current.sex&&saved.sex!==current.sex)return true;
    return[['age',0],['height',.05],['weight',.05]].some(([key,tolerance])=>{const a=N(saved[key]),b=N(current[key]);return a!=null&&b!=null&&Math.abs(a-b)>tolerance})
  }
  function calorieRange(goal){return goal?.calories?.length===2?`${kcal(goal.calories[0])}–${kcal(goal.calories[1])}`:'—'}
  const NUT_GOALS={cut:'Сушка',maintain:'Поддержание',gain:'Набор'};
  function savedNutritionGoal(plan){const key=plan?.selectedGoal;return Object.hasOwn(NUT_GOALS,key)&&plan?.result?.goals?.[key]?key:null}
  function nutritionTarget(goal){
    if(!['calories','protein','fat'].every(key=>Array.isArray(goal?.[key])&&goal[key].length===2&&goal[key].every(v=>N(v)!=null)))return null;
    const midpoint=(goal.calories[0]+goal.calories[1])/2,p=Math.round((goal.protein[0]+goal.protein[1])/2),f=Math.round((goal.fat[0]+goal.fat[1])/2),c=Math.max(0,Math.round((midpoint-p*4-f*9)/4));
    return {k:p*4+f*9+c*4,p,f,c}
  }
  function nutritionCard(data){
    const id=data?.client?.id,plan=nutritionPlan(data),result=plan?.result,stale=nutritionIsStale(data),key=savedNutritionGoal(plan),goal=key?result.goals[key]:null,target=goal?nutritionTarget(goal):null;
    if(!result||!target)return `<button type="button" class="ofp-nutrition ofp-nutrition-assigned" onclick="offlineNutritionOpenV322('${E(id)}')"><div class="ofp-nutrition-top"><div><span>ПИТАНИЕ</span><b>${result?'Выбрать цель питания':'Рассчитать КБЖУ'}</b><small>${result?'Расчёт есть · цель ещё не назначена':'Калории и БЖУ под цель клиента'}</small></div><strong>${result?'Выбрать':'Рассчитать'} <i>›</i></strong></div></button>`;
    return `<button type="button" class="ofp-nutrition ofp-nutrition-assigned" onclick="offlineNutritionOpenV322('${E(id)}')"><div class="ofp-nutrition-top"><div><span>ЦЕЛЬ ПИТАНИЯ</span><b>${E(NUT_GOALS[key])}</b><small>${stale?'Данные изменились · пересчитай КБЖУ':'КБЖУ клиента · сохранено'}</small></div><strong>${stale?'Обновить':'Изменить'} <i>›</i></strong></div><div class="ofp-nutrition-calories"><b>${kcal(target.k)}</b><span>ккал / день</span><small>Диапазон ${calorieRange(goal)} ккал</small></div><div class="ofp-nutrition-grid ofp-assigned-macros"><span><small>Белки</small><b>${kcal(target.p)} г</b></span><span><small>Жиры</small><b>${kcal(target.f)} г</b></span><span><small>Углеводы</small><b>${kcal(target.c)} г</b></span></div></button>`
  }

  function nutritionCore(){return W.unvrslNutritionPlannerV311}
  let nutritionGoal='maintain',nutritionPreview=null;
  function nutritionReadInputs(){return nutritionCore().readInputs()}
  function nutritionResultHtml(result){return nutritionCore().resultHtml(result,{offline:true,goal:nutritionGoal})}
  function nutritionForm(data){
    nutritionCore().ensureStyle();
    return nutritionCore().formHtml(nutritionDefaults(data),null,{offline:true,goal:nutritionGoal,name:data.client.display_name});
  }
  W.offlineNutritionGoalV612=function(key){
    if(!['cut','maintain','gain'].includes(key))return;
    nutritionGoal=key;const out=D.getElementById('np311Result');if(out&&nutritionPreview)out.innerHTML=nutritionResultHtml(nutritionPreview);const save=D.getElementById('np612Save');if(save){save.textContent='Сохранить цель: '+NUT_GOALS[key];save.disabled=!nutritionPreview}const note=D.getElementById('np600SaveHint');if(note)note.textContent='Выбранная цель не сохранена.';
  };
  W.offlineNutritionRefreshV322=function(markStale=false){
    const core=nutritionCore(),select=D.getElementById('np311Factor');if(!core||!select)return;
    const inputs=nutritionReadInputs(),auto=core.recommendedActivityFactor(inputs);
    const option=select.querySelector('option[value=""]');if(option)option.textContent=`Авто – ×${String(auto.factor).replace('.',',')}`;
    const hint=D.getElementById('np311FactorHint');if(hint)hint.textContent=select.value?`Выбран вручную: ×${String(select.value).replace('.',',')}`:`Авто: ×${String(auto.factor).replace('.',',')}. ${auto.reason}.`;
    const duration=D.getElementById('np600CardioDuration');if(duration)duration.hidden=!(Number(inputs.cardioSessions)>0);
    const out=D.getElementById('np311Result'),save=D.getElementById('np612Save'),note=D.getElementById('np600SaveHint');
    if(markStale){nutritionPreview=null;if(out)out.innerHTML='<div class="np311-empty" role="status">Параметры изменились. Нажми «Рассчитать КБЖУ».</div>';}
    if(save){save.textContent='Сохранить цель: '+NUT_GOALS[nutritionGoal];save.disabled=!nutritionPreview}
    if(note)note.textContent=markStale?'Сначала обнови расчёт.':'Рассчитай КБЖУ, выбери цель и сохрани её.';
  };
  W.offlineNutritionPreviewV697=function(){
    const out=D.getElementById('np311Result'),save=D.getElementById('np612Save'),note=D.getElementById('np600SaveHint');
    if(!out||!save)return;
    try{nutritionPreview=nutritionCore().calculate(nutritionReadInputs());out.innerHTML=nutritionResultHtml(nutritionPreview);save.disabled=false;save.textContent='Сохранить цель: '+NUT_GOALS[nutritionGoal];if(note)note.textContent='Расчёт готов. Выбери цель и сохрани её клиенту.';out.scrollIntoView?.({block:'start',behavior:'smooth'})}
    catch(error){nutritionPreview=null;save.disabled=true;out.innerHTML=`<div class="np311-empty" role="status">${E(error.message)}</div>`;W.toast?.(error.message)}

  };
  W.offlineNutritionOpenV322=async function(id){
    let data=state.id===id&&state.data?state.data:null;
    if(!data){W.modal?.('<div class="ofp-loading"><i></i><span>Загружаю данные клиента</span></div>');data=await loadDetail(id);if(data.error||!data.client)return W.alert?.(data.error?.message||'Клиент не найден');state.id=id;state.data=data}
    if(!nutritionCore()?.calculate)return W.toast?.('Калькулятор ещё загружается. Попробуй снова через секунду.');
    nutritionGoal=savedNutritionGoal(nutritionPlan(data))||'maintain';nutritionPreview=null;W.modal?.(nutritionForm(data));setTimeout(()=>W.offlineNutritionRefreshV322(false),0)
  };
  W.offlineNutritionCalculateV322=async function(id){
    id=id||state.id;
    const button=D.getElementById('np612Save');try{
      const core=nutritionCore();if(!core?.calculate)throw new Error('Калькулятор ещё не загрузился');
      if(!nutritionPreview)throw new Error('Сначала рассчитай КБЖУ');const result=core.calculate(nutritionReadInputs()),selectedGoal=nutritionGoal,target=nutritionTarget(result.goals[selectedGoal]);if(!target)throw new Error('Выбери корректную цель');const record={version:REV,inputs:result.inputs,result,selectedGoal,target,updatedAt:iso()},c=W.cloud;
      if(!c?.client||!c?.user)throw new Error('Войди в аккаунт тренера');if(button)button.disabled=true;
      const saved=await c.client.from('offline_clients').update({nutrition_plan:record,updated_at:iso()}).eq('id',id).eq('trainer_id',c.user.id).select('id,nutrition_plan').single();if(saved.error)throw saved.error;
      if(state.id===id&&state.data?.client){
        state.data.client.nutrition_plan=saved.data?.nutrition_plan||record;
        try{await syncExistingShare(state.data)}catch(error){console.warn('UNVRSL nutrition share sync',error)}
      }
      if(state.id===id&&button&&D.getElementById('np612Save')===button){renderDetail();W.requestAnimationFrame?.(()=>scrollRecentCharts(D.querySelector('#sheet .ofp-root')))}W.toast?.('Цель «'+NUT_GOALS[selectedGoal]+'» и КБЖУ сохранены')
    }catch(error){W.toast?.(error?.message||'Проверь данные')}finally{if(button)button.disabled=!nutritionPreview}
  };

  function publicRange(value,{min=0,max=10000}={}){
    if(!Array.isArray(value)||value.length!==2)return null;
    const range=value.map(N);if(range.some(x=>x==null||x<min||x>max))return null;
    return range[0]<=range[1]?range:[range[1],range[0]]
  }
  function publicGoal(result,key,title){
    const goal=result?.goals?.[key],calories=publicRange(goal?.calories,{min:500,max:10000}),protein=publicRange(goal?.protein,{max:1000}),fat=publicRange(goal?.fat,{max:1000}),carbs=publicRange(goal?.carbs,{max:2000});
    return calories&&protein&&fat&&carbs?{title,calories,protein,fat,carbs}:null
  }
  function publicNutrition(data){
    const stale=nutritionIsStale(data);
    const plan=nutritionPlan(data),result=plan?.result,bmr=N(result?.bmr?.value),factor=N(result?.activity?.factor),tdee=N(result?.tdee),formula=String(result?.bmr?.formula||'').slice(0,80);
    const goals={cut:publicGoal(result,'cut','Сушка'),maintain:publicGoal(result,'maintain','Поддержание'),gain:publicGoal(result,'gain','Набор')};
    if(!(bmr>=500&&bmr<=5000)||![1.2,1.375,1.55,1.725,1.9].includes(factor)||!(tdee>=500&&tdee<=10000)||!formula||Object.values(goals).some(x=>!x))return null;
    return{updatedAt:String(plan.updatedAt||'').slice(0,32),bmr:Math.round(bmr),formula,activityFactor:factor,tdee:Math.round(tdee),selectedGoal:savedNutritionGoal(plan),stale,goals}
  }

  function snapshot(data){
    const cleanMeasures=chronological(data?.measurements,'measure_date').map(row=>{
      const measurements={};MEASURES.forEach(([key])=>{const v=measure(row,key);if(v!=null)measurements[key]=v});
      return{id:String(row.id||''),date:String(row.measure_date||'').slice(0,10),weight:N(row.weight_kg),measurements,note:String(row.notes||'').slice(0,500),source:sourceKey(row.entry_source),createdAt:String(row.created_at||'').slice(0,40)}
    }).filter(x=>x.date&&(x.weight!=null||Object.keys(x.measurements).length));
    const cleanStrengths=chronological(data?.strengths,'measured_at').map(row=>({id:String(row.id||''),date:String(row.measured_at||'').slice(0,10),key:String(row.exercise_key||''),name:String(row.exercise_name||'Упражнение').slice(0,120),weight:N(row.weight_kg),reps:N(row.reps),e1rm:N(row.e1rm),rpe:N(row.rpe),rir:N(row.rir),isDeload:!!row.is_deload,note:String(row.notes||'').slice(0,500),source:sourceKey(row.entry_source),createdAt:String(row.created_at||'').slice(0,40)})).filter(x=>x.date&&x.key);
    return{version:REV,generatedAt:iso(),client:{name:String(data?.client?.display_name||'Клиент').slice(0,100),avatarKey:data?.client?.avatar_key||null,sex:String(data?.client?.sex||'other'),birthDate:String(data?.client?.birth_date||'').slice(0,10),height:N(data?.client?.height_cm),targetWeight:N(data?.client?.target_weight_kg)},nutrition:publicNutrition(data),exerciseCatalog:catalogNames(),measurements:cleanMeasures,strengths:cleanStrengths}
  }

  let weightPeriod='all';
  function weightPeriodPoints(points){if(weightPeriod==='all'||!points.length)return points;const now=new Date(String(points.at(-1).date).slice(0,10)+'T12:00:00'),date=now.getDate();now.setDate(1);now.setMonth(now.getMonth()-Number(weightPeriod));now.setDate(Math.min(date,new Date(now.getFullYear(),now.getMonth()+1,0).getDate()));const from=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');return points.filter(x=>String(x.date).slice(0,10)>=from)}
  function weightPeriodTabs(handler){return '<div class="pp722-periods" role="group" aria-label="Период веса">'+[['1','1М'],['3','3М'],['12','1Г'],['all','Все']].map(([value,label])=>'<button type="button" aria-pressed="'+(value===weightPeriod)+'" onclick="'+handler+'(\''+value+'\')">'+label+'</button>').join('')+'</div>'}
  let weightOwner=null;
  W.offlineWeightPeriodV722=function(value){if(!['1','3','12','all'].includes(value)||!state.data)return;weightPeriod=value;const panel=D.getElementById('ofpWeightPanel');if(panel){panel.outerHTML=weightCard(state.data);W.requestAnimationFrame?.(()=>scrollRecentCharts(D.getElementById('ofpWeightPanel')))}};
  function weightCard(data){
    if(weightOwner!==data?.client?.id){weightOwner=data?.client?.id;weightPeriod='all'}
    const all=weightPoints(data),points=weightPeriodPoints(all),last=all[all.length-1],delta=change(points),target=N(data?.client?.target_weight_kg),gap=last&&target!=null?+(target-last.value).toFixed(1):null;
    if(W.clientWeightCard)return W.clientWeightCard({trainer:true,all,points,goal:target>0?target:null,journal:measurementJournal(data,'weight'),tabs:weightPeriodTabs('offlineWeightPeriodV722'),day,sourceName,
      add:'<button type="button" onclick="offlineMeasurementSheet(offlineProgressCurrentIdV321())">＋ Записать</button>'});
    return `<section id="ofpWeightPanel" class="ofp-panel ofp-weight-home"><div class="ofp-panel-head"><div><div class="ofp-kicker">Вес тела</div><div class="ofp-panel-value">${last?`${fmt(last.value)} <small>кг</small>`:'Нет записей'}</div></div><div class="ofp-weight-side">${target!=null?`<div class="ofp-goal">Цель <b>${fmt(target)} кг</b>${gap!=null?`<small>${gap===0?'цель достигнута':`${fmt(Math.abs(gap))} кг ${gap>0?'набрать':'снизить'}`}</small>`:''}</div>`:''}${delta==null?'':`<div class="ofp-change neutral">${E(signed(delta,'кг'))}<small>за период</small></div>`}</div></div><div class="pp722-weight-date">${last?E(day(last.date)):''}</div>${weightPeriodTabs('offlineWeightPeriodV722')}${lineChart(points,{color:'var(--text)',unit:'кг',label:'Динамика веса'})}${measurementJournal(data,'weight')}${!points.length?'<button class="btn primary full" onclick="offlineMeasurementSheet(offlineProgressCurrentIdV321())">Добавить первый замер</button>':''}</section>`
  }

  function measurePanel(data){
    const available=availableMeasures(data);
    if(!available.length)return'';
    if(!available.some(x=>x.key===state.measureKey))state.measureKey=available[0].key;
    const current=available.find(x=>x.key===state.measureKey)||available[0],last=current.points[current.points.length-1],delta=change(current.points);
    return `<section id="ofpMeasurePanel" class="ofp-panel"><div class="ofp-panel-head"><div><div class="ofp-kicker">ЗАМЕРЫ</div><div class="ofp-panel-value">${fmt(last?.value)} <small>см</small></div></div>${delta==null?'':`<div class="ofp-change neutral">${E(signed(delta,'см'))}<small>за период</small></div>`}</div><div class="ofp-measure-tabs">${available.map(x=>`<button class="${x.key===current.key?'on':''}" onclick="offlineProgressSelectMetricV321('${E(x.key)}')">${E(x.name)}</button>`).join('')}</div>${lineChart(current.points,{color:'var(--text)',unit:'см',label:`Динамика: ${current.name}`})}${measurementJournal(data,current.key)}</section>`
  }

  function measurementJournal(data,metric){
    const rows=chronological(data?.measurements,'measure_date').filter(row=>metric==='weight'?N(row.weight_kg)>0:measure(row,metric)!=null).reverse();if(!rows.length)return'';
    return `<details class="ofp-journal"><summary class="ofp-history-link">Все записи · ${rows.length}<span>⌄</span></summary><div class="ofp-journal-list">${rows.map(row=>{const values=[];if(N(row.weight_kg)>0)values.push(`Вес ${fmt(row.weight_kg)} кг`);MEASURES.forEach(([key,name])=>{const value=measure(row,key);if(value!=null)values.push(`${name} ${fmt(value)} см`)});return`<article><div class="ofp-journal-head"><b>${E(day(row.measure_date))}</b><div class="ofp-journal-tools">${sourceBadge(row.entry_source)}<button type="button" class="btn tiny" onclick="offlineProgressEditEntry('measurement','${E(data.client.id)}','${E(row.id)}')">Изменить</button><button type="button" class="ofp-delete" onclick="offlineProgressDeleteMeasurementV334('${E(row.id)}')" aria-label="Удалить запись">Удалить</button></div></div><p>${E(values.join(' · '))}</p>${row.notes?`<blockquote>${E(row.notes)}</blockquote>`:''}</article>`}).join('')}</div></details>`
  }

  function latestStrengthText(row){
    if(!row)return'Нет записей';const w=N(row.weight_kg),r=N(row.reps),one=chartOnlyE1rm(row),parts=[];
    if(w!=null)parts.push(`${fmt(w)} кг`);if(r!=null)parts.push(`${fmt(r,0)} повт.`);if(N(row.rpe)!=null)parts.push(`RPE ${fmt(row.rpe)}`);if(N(row.rir)!=null)parts.push(`RIR ${fmt(row.rir)}`);if(row.is_deload)parts.push('Разгрузка');if(one!=null)parts.push(`1ПМ ≈ ${fmt(one)} кг`);if(row.is_deload)parts.push('1ПМ только для графика');return parts.join(' · ')||'Запись без нагрузки'
  }
  function strengthCard(id,group){
    const rows=chronological(group.rows,'measured_at'),latest=rows[rows.length-1],series=strengthSeries(rows),delta=change(series.points);
    return `<article class="ofp-strength"><div class="ofp-strength-head"><div class="grow"><div class="ofp-strength-title"><b>${E(group.name)}</b>${sourceBadge(latest?.entry_source)}</div><span>${E(latestStrengthText(latest))}</span></div><button class="btn tiny" onclick="offlineStrengthSheet('${E(id)}','${T(group.key)}','${T(group.name)}')">＋ Запись</button></div><div class="ofp-strength-meta"><span>${E(series.label)}</span>${delta==null?'':`<b class="${delta<0?'down':''}">${E(signed(delta,series.unit))}</b>`}</div>${lineChart(series.points,{color:'var(--text)',unit:series.unit,label:`${group.name}: ${series.label}`})}<button class="ofp-history-link" onclick="offlineStrengthHistory('${E(id)}','${T(group.key)}','${T(group.name)}')">Все записи · ${rows.length}<span>›</span></button></article>`
  }
  function strengthsSection(data){
    const id=data.client.id,groups=strengthGroups(data);
    return `<section class="ofp-section"><div class="ofp-section-head"><div><h3>Выбранные упражнения</h3></div><button class="btn" onclick="offlineCustomStrengthSheet('${E(id)}')">＋ Добавить</button></div>${groups.length?`<div class="ofp-strength-list">${groups.map(g=>strengthCard(id,g)).join('')}</div>`:`<div class="ofp-empty"><b>Упражнения не выбраны</b><span>Добавь только те упражнения, по которым хочешь отслеживать прогресс этого клиента.</span><button class="btn primary" onclick="offlineCustomStrengthSheet('${E(id)}')">Добавить упражнение</button></div>`}</section>`
  }

  function scrollRecentCharts(root){root?.querySelectorAll("[data-ofp-end]").forEach(el=>{if(el.clientWidth>0)el.scrollLeft=Math.max(0,el.scrollWidth-el.clientWidth)})}

  function progressFold(key,title,subtitle,content){
    const icons={nutrition:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M20 3c-3 0-5 4-5 8h5m0-8v18"/>',weight:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a5 5 0 0 1 8 0m-4 0 2-3"/>',measure:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v4m4-4v3m4-3v4m4-4v3"/>',strength:'<rect x="3" y="6" width="4" height="12" rx="1"/><rect x="17" y="6" width="4" height="12" rx="1"/><path d="M7 12h10M1 12h2m18 0h2"/>'};
    const heading='<span class="ofp-fold-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg></span><span class="ofp-fold-copy"><b>'+E(title)+'</b><small>'+E(subtitle)+'</small></span>';
    if(key==='measure'&&!content)return '<button type="button" class="ofp-progress-fold ofp-measure-add" aria-label="Замеры тела: добавить первый замер" onclick="offlineMeasurementSheet(offlineProgressCurrentIdV321())">'+heading+'<span class="ofp-measure-plus" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span></button>';
    return '<details class="ofp-progress-fold" data-ofp-fold="'+key+'"><summary>'+heading+'<svg class="ofp-fold-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="ofp-fold-content">'+content+'</div></details>';
  }
  function progressOverview(data){
    const plan=nutritionPlan(data),key=savedNutritionGoal(plan),goal=key?plan.result.goals[key]:null,target=goal?nutritionTarget(goal):null;
    const w=latestWeight(data),tw=N(data.client.target_weight_kg),measures=availableMeasures(data).length,groups=strengthGroups(data).length;
    return progressFold('nutrition','Питание и КБЖУ',target?kcal(target.k)+' ккал · '+NUT_GOALS[key]+(nutritionIsStale(data)?' · обновить':''):'Цель не назначена',nutritionCard(data))+
      progressFold('weight','Вес тела',w!=null?fmt(w)+' кг'+(tw!=null?' · цель '+fmt(tw)+' кг':''):'Нет записей',weightCard(data))+
      progressFold('measure','Замеры тела',measures?'Показателей: '+measures:'Добавить первый замер',measurePanel(data))+
      progressFold('strength','Силовые показатели',groups?'Упражнений: '+groups:'Нет записей',strengthsSection(data)+'<button type="button" class="btn full ofp-load-link" onclick="offlineProgressWeeklyLoad(offlineProgressCurrentIdV321())">Нагрузка по неделям <span aria-hidden="true">›</span></button>');
  }
  function renderDetail(){
    const data=state.data,c=data?.client;if(!c)return;const a=age(c.birth_date),w=latestWeight(data),initial=String(c.display_name||'К').trim().charAt(0).toUpperCase()||'К';
    W.modal?.(`<div class="ofp-root ofp-profile-v735"><div class="sheet-grabber"></div><header class="ofp-hero">${W.UNVRSLClientAvatars?.editable("offline",c.id,c.avatar_key,c.display_name)||`<div class="ofp-avatar">${E(initial)}</div>`}<div class="grow"><h2>${E(c.display_name)}</h2><span>Офлайн-клиент</span></div></header><div class="ofp-facts"><div><span>Рост</span><b>${c.height_cm?`${fmt(c.height_cm)} см`:'—'}</b></div><div><span>Вес</span><b>${w?`${fmt(w)} кг`:'—'}</b></div><div><span>Возраст</span><b>${a==null?'—':`${a} лет`}</b></div></div><section class="ofp-membership-group"><div class="ofp-profile-label">АБОНЕМЕНТ</div><section class="ofp-sessions" data-journal-linked="${!!(data.journalClient||data.journalUnknown)}"><div><b>Осталось занятий</b><span>${data.journalClient?'Остаток и оплаты ведутся в журнале':data.journalUnknown?'Журнал временно недоступен':'Списывай после очной тренировки'}</span></div>${data.journalClient||data.journalUnknown?`<strong>${E(data.journalClient?.balance??'—')}</strong>`:`<div class="ofp-stepper"><button onclick="offlineAdjustSessions('${E(c.id)}',-1)" aria-label="Списать занятие">−</button><strong>${Math.max(0,Number(c.sessions_remaining)||0)}</strong><button onclick="offlineAdjustSessions('${E(c.id)}',1)" aria-label="Добавить занятие">＋</button></div>`}</section></section><div class="ofp-profile-label">ОТСЛЕЖИВАНИЕ ПРОГРЕССА</div><div class="ofp-main-actions ofp-record-actions" role="group" aria-label="Добавить запись прогресса"><button type="button" class="ofp-record-action" aria-label="Добавить замеры" onclick="offlineMeasurementSheet('${E(c.id)}')"><span class="ofp-record-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v4m4-4v3m4-3v4m4-4v3"/></svg></span><span class="ofp-record-copy"><b>Замеры тела</b><small>Вес и обхваты</small></span><svg class="ofp-action-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="ofp-record-action" aria-label="Добавить силовой показатель" onclick="offlineCustomStrengthSheet('${E(c.id)}')"><span class="ofp-record-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="4" height="12" rx="1"/><rect x="17" y="6" width="4" height="12" rx="1"/><path d="M7 12h10M1 12h2m18 0h2"/></svg></span><span class="ofp-record-copy"><b>Силовые показатели</b><small>Упражнение, вес, повторения</small></span><svg class="ofp-action-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div><div class="ofp-profile-label">СОПРОВОЖДЕНИЕ</div><div class="ufb-actions ofp-support-actions"><button type="button" class="ufb-main" onclick="UNVRSLFeedback.openTrainer('offline','${E(c.id)}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.5 9.5 0 0 1-3.5-.7L3 21l1.5-5A8 8 0 0 1 3 11.5a9 9 0 0 1 18 0Z"/><path d="M8 11h8m-8 3h5"/></svg><span>Ответы и вопросы клиента</span><span class="ofp-nav-chevron" aria-hidden="true">›</span></button><button type="button" class="ufb-secondary" onclick="offlineEditRecordsV710('${E(c.id)}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 4H5v16h14v-8M14 7l4 4m-7 3 3-1 7-7-3-3-7 7Z"/></svg><span>Редактировать записи</span><span class="ofp-nav-chevron" aria-hidden="true">›</span></button></div><div class="ofp-profile-label">УПРАВЛЕНИЕ КЛИЕНТОМ</div><div class="ofp-hero-actions"><button class="btn" onclick="offlineEditClientSheet('${E(c.id)}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15Z"/></svg><span>Профиль</span></button><button class="btn" onclick="offlineProgressShareV321('${E(c.id)}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/></svg><span>Поделиться</span></button><button type="button" class="btn ofp-preview-btn" onclick="offlineClientPreviewV700('${E(c.id)}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg><span>Вид клиента</span></button><button type="button" class="btn ofp-preview-btn" onclick="offlineNotifySettingsV705('${E(c.id)}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span>Уведомления<br>и расписание</span></button></div><div class="ofp-profile-label">ПРОГРЕСС И ПИТАНИЕ</div>${progressOverview(data)}${c.notes?`<section class="ofp-note"><div class="ofp-kicker">ЗАМЕТКА ТРЕНЕРА</div><p>${E(c.notes)}</p></section>`:''}</div>`)
  }


  W.offlineEditRecordsV710=async id=>{const owner=W.cloud?.user?.id,d=await loadDetail(id);if(!owner||W.cloud?.user?.id!==owner||!d.client||d.error)return W.toast?.('Не удалось загрузить записи');const rows=[...A(d.measurements).map(x=>({kind:'measurement',id:x.id,date:x.measure_date,name:[N(x.weight_kg)>0?'Вес '+fmt(x.weight_kg)+' кг':'',Object.keys(x.measurements||{}).length?'Обхваты':''].filter(Boolean).join(' · ')||'Замеры',source:x.entry_source})),...A(d.strengths).map(x=>({kind:'strength',id:x.id,date:x.measured_at,name:(x.exercise_name||'Упражнение')+' · '+latestStrengthText(x),source:x.entry_source}))].sort((a,b)=>String(b.date).localeCompare(String(a.date)));W.modal?.('<div class="sheet-grabber"></div><div class="ufb-root"><h2>Редактирование записей</h2><button class="ufb-secondary" onclick="offlineClientDetail(\''+E(id)+'\')">‹ Назад к клиенту</button><div class="ufb-list">'+(rows.map(x=>'<article class="ufb-item"><div class="ufb-item-head"><b>'+E(day(x.date))+'</b>'+sourceBadge(x.source)+'</div><p>'+E(x.name)+'</p><button class="ufb-secondary" onclick="offlineProgressEditEntry(\''+x.kind+'\',\''+E(id)+'\',\''+E(x.id)+'\')">Изменить</button></article>').join('')||'<p class="ufb-status">Нет записей.</p>')+'</div></div>')};
  let notificationEditor=null;
  const notificationDays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  function notificationSlotRow(day=1,value='19:00'){
    return `<div class="ofn-slot"><select aria-label="День недели" data-ofn-day>${notificationDays.map((name,j)=>`<option value="${j+1}" ${j+1===Number(day)?'selected':''}>${name}</option>`).join('')}</select><input type="time" aria-label="Время занятия" data-ofn-time value="${E(String(value).slice(0,5))}"><button type="button" class="btn" aria-label="Удалить время" onclick="this.closest('.ofn-slot').remove()">✕</button></div>`;
  }
  function notificationOptions(list,value){return list.map(([v,label])=>`<option value="${E(v)}" ${String(v)===String(value??'')?'selected':''}>${E(label)}</option>`).join('')}
  const beforeOptions=[['','Выключено'],[15,'15 мин'],[30,'30 мин'],[60,'1 час'],[90,'1,5 часа'],[120,'2 часа'],[180,'3 часа'],[240,'4 часа'],[360,'6 часов'],[720,'12 часов'],[1440,'24 часа']];
  const afterOptions=[['','Выключено'],[0,'Сразу'],[15,'15 мин'],[30,'30 мин'],[60,'1 час'],[120,'2 часа'],[180,'3 часа']];
  const gapOptions=[['','Выключено'],[3,'3 дня'],[5,'5 дней'],[7,'7 дней'],[10,'10 дней'],[14,'14 дней'],[21,'21 день'],[30,'30 дней']];
  const trainingGapOptions=[...gapOptions.slice(0,1),[2,'2 дня'],...gapOptions.slice(1)];
  W.offlineNotifySettingsV705=async function(id){
    const c=W.cloud,owner=c?.user?.id;if(!id||!owner||!c?.client)return;
    const token={id,owner};notificationEditor=token;
    W.modal?.('<div class="sheet-grabber"></div><p class="muted" id="ofnLoading">Загружаю настройки уведомлений…</p>');
    try{
      const [client,r,slots,link,journal]=await Promise.all([
        c.client.from('offline_clients').select('id,display_name').eq('id',id).eq('trainer_id',owner).is('archived_at',null).single(),
        c.client.from('offline_notification_rules').select('*').eq('offline_client_id',id).eq('trainer_id',owner).maybeSingle(),
        c.client.from('offline_weekly_slots').select('weekday,start_time').eq('offline_client_id',id).eq('trainer_id',owner).eq('is_active',true).order('weekday').order('start_time'),
        c.client.from('offline_progress_view_links').select('telegram_id,notify_enabled,revoked_at,expires_at').eq('offline_client_id',id).eq('trainer_id',owner).maybeSingle(),
        journalMeta(c,id)
      ]);
      if(notificationEditor!==token||W.cloud?.user?.id!==owner||!D.getElementById('ofnLoading'))return;
      if(client.error||r.error||slots.error||link.error||journal.error)throw client.error||r.error||slots.error||link.error||journal.error;
      token.journalMapped=!!journal.data;
      const v=r.data||{enabled:false,before_minutes:180,duration_minutes:60,after_minutes:15,inactivity_days:7,records_days:7,inactivity_time:'18:00',tone:'humor',weight_reminder_enabled:true,weight_reminder_time:'09:00',weekly_checkin_enabled:true};
      token.styleSignature=W.UNVRSLNotificationSettings.select(v.tone_styles,v.tone).join(',');
      token.legacyTone=v.tone||'humor';
      const rows=A(slots.data).map(x=>({weekday:Number(x.weekday),start_time:String(x.start_time).slice(0,5)}));token.schedule=rows;
      const l=link.data,bound=!!(l?.telegram_id&&!l.revoked_at&&(l.expires_at==='infinity'||Date.parse(l.expires_at)>Date.now()));
      W.modal?.(`<div class="ofn-settings" id="ofnSettings"><div class="sheet-grabber"></div><button type="button" class="btn full" onclick="offlineClientDetail('${E(id)}')">‹ Назад к клиенту</button><h2>Уведомления</h2><p class="muted">${E(client.data.display_name)} · Иркутск (UTC+8)</p><div class="ofn-status"><b>${bound?(l.notify_enabled?'Telegram подключён · уведомления разрешены':'Клиент отключил уведомления'):'Telegram пока не подключён'}</b><small>Без разрешения клиента бот не отправляет сообщения.</small></div>
      <label class="ofn-toggle"><span><b>Автоматические уведомления</b><small>Настройка только для этого клиента</small></span><input id="ofnEnabled" type="checkbox" ${v.enabled?'checked':''}></label>
      <section><h3>Расписание тренировок</h3>${token.journalMapped?`<p class="muted">Синхронизируется с журналом. Для переноса или отмены занятия измени слот в журнале.</p><div>${A(journal.data.upcoming).map(x=>`<p>${E(String(x.date).split('-').reverse().join('.'))} · ${E(x.time)}</p>`).join('')||'<p class="muted">Будущих записей нет.</p>'}</div>`:`<p class="muted">Общее расписание тренера. Переносы и пропуски учитываются автоматически.</p><div id="ofnSlots">${rows.map(x=>notificationSlotRow(x.weekday,x.start_time)).join('')}</div><button type="button" class="btn full" onclick="offlineNotifyAddSlotV705()">＋ Добавить день и время</button>`}</section>
      <section><h3>До и после занятия</h3><label class="ofn-toggle"><span><b>Утром в день тренировки</b><small>В дни занятий по расписанию</small></span><input id="ofnMorning" type="checkbox" role="switch" ${v.morning_enabled!==false?'checked':''}></label>${W.UNVRSLNotificationSettings.timeInput('ofnMorningTime','ofnMorning',v.workout_morning_time,{enabled:v.morning_enabled!==false,suffix:'по Иркутску'})}<label class="ofn-toggle"><span><b>Дни восстановления</b><small>На следующий свободный день</small></span><input id="ofnRecovery" type="checkbox" ${v.recovery_enabled!==false?'checked':''}></label><label class="ofn-toggle"><span><b>Новые результаты и замеры</b></span><input id="ofnRecordsEnabled" type="checkbox" ${v.records_enabled!==false?'checked':''}></label><div class="field"><label for="ofnPause">Пауза по (включительно)</label><input id="ofnPause" type="date" value="${E(v.paused_until||'')}"></div><div class="field"><label for="ofnBefore">Напоминания о занятии</label><select id="ofnBefore">${notificationOptions([[180,"За 3 часа"],["","Не напоминать"]],v.before_minutes==null?"":180)}</select></div><div class="field"><label for="ofnDuration">Продолжительность тренировки, мин</label><input id="ofnDuration" type="number" min="15" max="240" step="5" value="${E(v.duration_minutes)}"></div><div class="field"><label for="ofnAfter">Напомнить после окончания через</label><select id="ofnAfter">${notificationOptions(afterOptions,v.after_minutes)}</select></div><p class="muted">Если занятие не отмечено, бот спросит, как оно прошло, вместо поздравления.</p></section>
      <section><h3>Еженедельные напоминания</h3><label class="ofn-toggle"><span><b>Чек-ин по понедельникам</b><small>В 09:00, повтор в 21:00 только если чек-ин не заполнен. Утром объединяется с напоминанием о весе.</small></span><input id="ofnCheckinEnabled" type="checkbox" ${v.weekly_checkin_enabled!==false?'checked':''}></label><label class="ofn-toggle"><span><b>Запись веса по понедельникам</b><small>Если вес уже внесён, напоминание о весе не придёт.</small></span><input id="ofnWeightEnabled" type="checkbox" ${v.weight_reminder_enabled!==false?'checked':''}></label><div class="field"><label for="ofnWeightTime">Утренние еженедельные напоминания</label><input id="ofnWeightTime" type="time" value="09:00" readonly></div></section><section><h3>Давно нет активности</h3><div class="field"><label for="ofnInactive">Нет подтверждённых занятий</label><select id="ofnInactive">${notificationOptions(trainingGapOptions,v.inactivity_days)}</select></div><div class="field"><label for="ofnRecords">Нет новых замеров или силовых</label><select id="ofnRecords">${notificationOptions(gapOptions,v.records_days)}</select></div><div class="field"><label for="ofnTime">Время напоминания</label><input id="ofnTime" type="time" value="${E(String(v.inactivity_time).slice(0,5))}"></div><p class="muted">Одно напоминание на период без активности. Отсчёт начинается с новой записи или занятия.</p></section>
      <section><h3>Стиль сообщений</h3>${W.UNVRSLNotificationSettings.choices('ofn',W.UNVRSLNotificationSettings.select(v.tone_styles,v.tone))}<div class="ofn-preview" id="ofnPreview" aria-live="polite"></div><button type="button" class="btn full" onclick="offlineNotifyPreviewV705()">Другой пример</button><p class="muted">Если клиент выбрал свой стиль в Telegram, бот использует его выбор.</p></section>
      <button type="button" id="ofnSave" class="btn primary full" onclick="offlineNotifySaveV705('${E(id)}')">Сохранить настройки</button><p class="muted" id="ofnHint" role="status">Изменения вступят в силу после сохранения.</p></div>`);
      D.getElementById('ofn-styles')?.addEventListener('change',()=>W.offlineNotifyPreviewV705(true));
      W.offlineNotifyPreviewV705(true);
    }catch(error){if(notificationEditor===token)W.modal?.(`<div class="sheet-grabber"></div><p>${E(error?.message||'Не удалось загрузить настройки')}</p><button class="btn full" onclick="offlineClientDetail('${E(id)}')">Вернуться</button>`)}
  };
  W.offlineNotifyAddSlotV705=()=>D.getElementById('ofnSlots')?.insertAdjacentHTML('beforeend',notificationSlotRow());
  let notifyPreviewIndex=0;
  W.offlineNotifyPreviewV705=(reset=false)=>{
    const el=D.getElementById('ofnPreview'),ui=W.UNVRSLNotificationSettings;if(!el)return;
    if(reset)notifyPreviewIndex=0;
    el.textContent=ui.example(ui.selected(D.getElementById('ofn-styles')),notifyPreviewIndex++);
  };
  W.offlineNotifySaveV705=async function(id){
    const c=W.cloud,ed=notificationEditor,root=D.getElementById('ofnSettings'),button=D.getElementById('ofnSave');if(!root||ed?.id!==id||ed.owner!==c?.user?.id||!button)return;
    const val=k=>D.getElementById(k)?.value??'',nullable=k=>val(k)===''?null:Number(val(k));
    const schedule=[...root.querySelectorAll('.ofn-slot')].map(row=>({weekday:Number(row.querySelector('[data-ofn-day]').value),start_time:row.querySelector('[data-ofn-time]').value})).sort((a,b)=>a.weekday-b.weekday||a.start_time.localeCompare(b.start_time));
    const ui=W.UNVRSLNotificationSettings,styles=ui.selected(D.getElementById('ofn-styles'));
    if(!styles.length)return W.toast?.('Выбери хотя бы один стиль сообщений');
    if(!ui.validClock(val('ofnMorningTime')))return W.toast?.('Выбери время напоминания с 07:00 до 21:59');
    const settings={workout_morning_time:val('ofnMorningTime'),morning_enabled:D.getElementById('ofnMorning').checked,recovery_enabled:D.getElementById('ofnRecovery').checked,records_enabled:D.getElementById('ofnRecordsEnabled').checked,paused_until:val('ofnPause')||null,enabled:D.getElementById('ofnEnabled').checked,before_minutes:nullable('ofnBefore'),duration_minutes:Number(val('ofnDuration')),after_minutes:nullable('ofnAfter'),inactivity_days:nullable('ofnInactive'),records_days:nullable('ofnRecords'),inactivity_time:val('ofnTime'),tone:ed.legacyTone,weight_reminder_enabled:D.getElementById('ofnWeightEnabled').checked,weight_reminder_time:val('ofnWeightTime'),weekly_checkin_enabled:D.getElementById('ofnCheckinEnabled').checked};
    if(styles.join(',')!==ed.styleSignature){settings.tone_styles=styles;settings.tone=ui.legacyTone(styles)}
    if(schedule.some(x=>!x.start_time)||new Set(schedule.map(x=>x.weekday+'|'+x.start_time)).size!==schedule.length)return W.toast?.('Проверь время занятий и дубли');
    if(!Number.isInteger(settings.duration_minutes)||settings.duration_minutes<15||settings.duration_minutes>240||!settings.inactivity_time||!settings.weight_reminder_time)return W.toast?.('Проверь продолжительность и время напоминания');
    const changed=!ed.journalMapped&&JSON.stringify(schedule)!==JSON.stringify(ed.schedule);button.disabled=true;
    try{const r=await c.client.rpc('save_offline_notification_rules_v705',{p_client_id:id,p_schedule:changed?schedule:null,p_settings:settings});if(r.error)throw r.error;if(notificationEditor!==ed||W.cloud?.user?.id!==ed.owner||!button.isConnected)return;ed.schedule=schedule;ed.styleSignature=styles.join(',');ed.legacyTone=settings.tone;W.toast?.('Настройки уведомлений сохранены');const hint=D.getElementById('ofnHint');if(hint)hint.textContent='Сохранено. Сервер применяет настройки автоматически.'}catch(error){W.alert?.(error?.message||'Не удалось сохранить настройки')}finally{button.disabled=false}
  };

  function previewJournalHome(payload,client,now=new Date()){
    const journal=A(payload?.clients).find(row=>row.profileId===client.id);
    const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const parts=Object.fromEntries(clock.formatToParts(now).map(({type,value})=>[type,value]));
    const today=parts.year+'-'+parts.month+'-'+parts.day,time=parts.hour+':'+parts.minute;
    const balance=N(journal?.balance??client.sessions_remaining);
    const remaining=Number.isInteger(balance)?Math.max(0,balance):null;
    const home={today,remaining,scheduleKnown:false,historyKnown:false,next:null};
    if(!journal||!Array.isArray(payload.sessions))return home;
    const pausedAt=date=>journal.pauseFrom?journal.pauseFrom<=date:journal.paused===true;
    const slots=new Map();
    for(const row of payload.sessions){
      if(row.clientId!==journal.id||!['done','skip','planned','unmarked'].includes(row.status))continue;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time))continue;
      if(row.status==='planned'?pausedAt(row.date):row.date>today)continue;
      const status=row.status==='planned'&&row.date<today?'unmarked':row.status;
      slots.set(row.date+' '+row.time,{date:row.date,time:row.time,status});
    }
    const schedule=[...slots.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
    const payments=(A(payload.payments))
     .filter(row=>journal&&row.clientId===journal.id&&/^\d{4}-\d{2}-\d{2}$/.test(row.date)&&row.date<=today
       &&Number.isFinite(Number(row.amount))&&Number(row.amount)>0)
     .map(row=>({date:row.date,amount:Number(row.amount),kind:row.kind==='advance'?'advance':'payment'}))
     .sort((a,b)=>a.date.localeCompare(b.date));
    const next=schedule.find(row=>row.status==='planned'&&(row.date>today||row.time>time))||null;
    return {...home,scheduleKnown:true,historyKnown:true,paused:pausedAt(today),next,schedule,payments};
  }
  async function previewContact(cloud,id){
    const session=await cloud.client.auth.getSession();
    const token=session.data?.session?.access_token,config=W.UNVRSL_CLOUD;
    if(!token||!config?.url||!config?.anonKey)return null;
    const response=await fetch(config.url+'/functions/v1/unvrsl-offline-progress-view',{
      method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'apikey':config.anonKey},
      body:JSON.stringify({action:'trainer_contact',clientId:id}),signal:AbortSignal.timeout(6000)
    });
    return response.ok?response.json():null;
  }
  W.offlineClientPreviewV700=async function(id){
    const cloud=W.cloud,owner=cloud?.user?.id;if(!owner||!id)return;
    let current=state.id===id?state.data:null;
    if(!current?.client)current=await loadDetail(id);
    if(W.cloud?.user?.id!==owner||!current?.client||String(current.client.trainer_id)!==String(owner))return W.toast?.('Клиент недоступен');
    const payload=snapshot(current),url=new URL('progress.html',W.location.href);
    const [contact,link,weekly]=await Promise.allSettled([
      previewContact(cloud,id),
      cloud.client.from('offline_progress_view_links').select('notify_enabled,telegram_id,revoked_at,expires_at,notification_preferences').eq('trainer_id',owner).eq('offline_client_id',id).maybeSingle(),
      cloud.client.from('unvrsl_client_feedback').select('kind,entry_date,motivation,mood,energy,recovery,training_satisfaction,note,trainer_reply').eq('trainer_id',owner).eq('offline_client_id',id).eq('kind','weekly').order('entry_date',{ascending:false}).limit(2)
    ]);
    if(W.cloud?.user?.id!==owner)return;
    const contactData=contact.status==='fulfilled'?contact.value:null;
    payload.trainerTelegram=contactData?.username||null;
    payload.home=contactData?.home||null;
    if(!payload.home?.scheduleKnown||!payload.home?.historyKnown){
      let journal;
      try{
        const result=await cloud.client.from('offline_journal_state_v786').select('payload').eq('trainer_id',owner).maybeSingle();
        if(!result.error)journal=result.data?.payload;
      }catch(_){}
      const fallback=previewJournalHome(journal,current.client);
      if(fallback.scheduleKnown||!payload.home)payload.home=fallback;
    }
    const linkData=link.status==='fulfilled'&&!link.value?.error?link.value?.data:null;
    payload.previewNotifyKnown=!!(linkData?.telegram_id&&!linkData.revoked_at&&(linkData.expires_at==='infinity'||Date.parse(linkData.expires_at)>Date.now()));
    const notifyEnabled=payload.previewNotifyKnown&&linkData.notify_enabled===true;
    if(payload.previewNotifyKnown)payload.notificationPreferences=linkData.notification_preferences||{};
    payload.previewWeeklyKnown=weekly.status==='fulfilled'&&!weekly.value?.error;
    if(payload.previewWeeklyKnown)payload.previewWeeklyFeedback=A(weekly.value?.data);
    if(W.cloud?.user?.id!==owner)return;
    const release=String(W.__unvrslRelease||'v716');url.searchParams.set('view','preview');url.searchParams.set('v',release.replace(/^v/,''));url.searchParams.set('_fresh',String(Date.now()));url.hash='';
    W.modal?.(`<div class="ofp-preview-wrap"><div class="sheet-grabber"></div><h2>Как видит клиент</h2><p class="muted small" id="ofpPreviewStatus" role="status">Загрузка актуальной страницы · ${E(release)}</p><button type="button" class="btn full ofp-preview-back" onclick="offlineClientDetail('${E(id)}')">‹ Назад к карточке</button><iframe id="ofpClientPreview" title="Предпросмотр страницы клиента" referrerpolicy="no-referrer" class="ofp-preview-frame"></iframe></div>`);
    const frame=D.getElementById('ofpClientPreview');if(!frame)return;const status=D.getElementById('ofpPreviewStatus');let finished=false,retried=false,timeout;
    const valid=()=>frame.isConnected&&W.cloud?.user?.id===owner;
    const cleanup=()=>{W.removeEventListener('message',receive);W.clearTimeout(timeout);observer.disconnect()};
    const observer=new MutationObserver(()=>{if(!valid())cleanup()});observer.observe(D.body,{childList:true,subtree:true});
    const retry=()=>{if(!valid()||finished)return cleanup();if(!retried){retried=true;url.searchParams.set('_fresh',String(Date.now()));frame.src=url.href;timeout=W.setTimeout(retry,6500);if(status)status.textContent='Обновляю версию страницы…';return}if(status)status.textContent='Актуальная версия страницы не загрузилась. Закрой и открой предпросмотр повторно.';frame.style.visibility='hidden';cleanup()};
    const receive=event=>{if(!valid()||event.origin!==url.origin||event.source!==frame.contentWindow)return;if(event.data?.type==='UNVRSL_CLIENT_PREVIEW_READY'){if(event.data.release!==release){W.clearTimeout(timeout);retry();return}frame.contentWindow.postMessage({type:'UNVRSL_CLIENT_PREVIEW_V702',snapshot:payload,notifyEnabled},url.origin)}else if(event.data?.type==='UNVRSL_CLIENT_PREVIEW_RENDERED'&&event.data.release===release){finished=true;frame.style.visibility='visible';if(status)status.textContent='Предпросмотр · '+release+' · данные клиента не меняются';cleanup()}};
    frame.style.visibility='hidden';W.addEventListener('message',receive);frame.src=url.href;timeout=W.setTimeout(retry,6500);
  };
  async function syncExistingShare(data){
    const c=W.cloud;if(!c?.client||!c?.user||!data?.client?.id)return;
    const q=await c.client.from('offline_progress_shares').select('id').eq('trainer_id',c.user.id).eq('offline_client_id',data.client.id).is('revoked_at',null).gt('expires_at',iso()).maybeSingle();
    if(q.error||!q.data)return;
    const u=await c.client.from('offline_progress_shares').update({snapshot:snapshot(data),updated_at:iso()}).eq('id',q.data.id).eq('trainer_id',c.user.id).is('revoked_at',null).gt('expires_at',iso());
    if(u.error)console.warn('UNVRSL offline share sync',u.error)
  }

  async function openDetail(id){
    if(!id)return;state.id=id;
    W.modal?.('<div class="ofp-root"><div class="sheet-grabber"></div><div class="ofp-loading"><i></i><span>Загружаю прогресс клиента</span></div></div>');
    const data=await loadDetail(id);if(data.error||!data.client)return W.modal?.(`<div class="sheet-grabber"></div><div class="card muted">${E(data.error?.message||'Клиент не найден')}</div>`);
    state.data=data;renderDetail();W.requestAnimationFrame?.(()=>{const root=D.querySelector('#sheet .ofp-root');scrollRecentCharts(root);root?.addEventListener("toggle",e=>{if(e.target.open)W.requestAnimationFrame?.(()=>scrollRecentCharts(e.target))},true)});syncExistingShare(data).catch(e=>console.warn('UNVRSL share refresh',e))
  }
  openDetail.__offlineProgressV328=true;openDetail.__offlineProgressV324=true;openDetail.__offlineProgressV323=true;openDetail.__offlineProgressV322=true;openDetail.__offlineProgressV321=true;

  W.offlineProgressCurrentIdV321=()=>state.id||'';
  W.offlineProgressStrengthRowsV660=id=>{const c=state.data?.client,owner=W.cloud?.user?.id;return owner&&c&&String(c.id)===String(id)&&String(c.trainer_id)===String(owner)?A(state.data.strengths):null};
  W.offlineProgressSelectMetricV321=function(key){state.measureKey=String(key||'');const el=D.getElementById('ofpMeasurePanel');if(el&&state.data){el.outerHTML=measurePanel(state.data);W.requestAnimationFrame?.(()=>scrollRecentCharts(D.getElementById("ofpMeasurePanel")))}};
  W.offlineProgressChartPointV328=function(id,index){
    const graph=D.getElementById(String(id||'')),i=Number(index);if(!graph||!Number.isInteger(i))return;
    graph.querySelectorAll('[data-ofp-point]').forEach(x=>x.classList.toggle('on',Number(x.dataset.ofpPoint)===i));graph.querySelectorAll('[data-ofp-chip]').forEach(x=>x.classList.toggle('on',Number(x.dataset.ofpChip)===i));
    const chip=graph.querySelector(`[data-ofp-chip="${i}"]`),point=graph.querySelector(`[data-ofp-point="${i}"]`),canvas=graph.querySelector('[data-ofp-canvas]');if(!chip)return;
    const value=graph.querySelector('[data-ofp-focus-value]'),date=graph.querySelector('[data-ofp-focus-date]'),source=graph.querySelector('[data-ofp-focus-source]'),note=graph.querySelector('[data-ofp-focus-note]');if(value)value.textContent=chip.dataset.value||'—';if(date)date.textContent=chip.dataset.date||'—';if(source){const key=sourceKey(chip.dataset.source);source.className=`ofp-source ${key}`;source.textContent=sourceName(key)}if(note){note.textContent=chip.dataset.note||'';note.hidden=!chip.dataset.note}if(point&&canvas)canvas.scrollTo({left:Math.max(0,Number(point.dataset.ofpX)-canvas.clientWidth/2),behavior:'smooth'});chip.scrollIntoView?.({inline:'center',block:'nearest',behavior:'smooth'})
  };

  function measurementSheet(id){
    const fields=MEASURES.map(([key,name])=>`<div class="field"><label>${E(name)}, см</label><input id="om${key[0].toUpperCase()+key.slice(1)}" type="number" inputmode="decimal" min="10" max="400" step="0.1"></div>`).join('');
    W.modal?.(`<div class="sheet-grabber"></div><div class="ofp-add-head"><div><h2>Вес и замеры</h2><div class="ofp-form-author">Запись добавит ${sourceBadge('trainer')}</div></div><button class="btn tiny" onclick="offlineClientDetail('${E(id)}')">✕</button></div><div class="field"><label>Дата</label><input id="omDate" type="date" value="${today()}"></div><div class="offline-measure-grid"><div class="field"><label>Вес, кг</label><input id="omWeight" type="number" inputmode="decimal" min="20" max="400" step="0.1"></div>${fields}</div><div class="field"><label>Заметка тренера</label><textarea id="omNotes" maxlength="500" rows="3" placeholder="Например, замер утром натощак"></textarea></div><button id="ofpMeasureSave" class="btn primary full" onclick="offlineSaveMeasurement('${E(id)}')">Сохранить вес и замеры</button>`)
  }
  async function saveMeasurement(id){
    const button=D.getElementById('ofpMeasureSave'),raw=x=>String(D.getElementById(x)?.value||'').trim(),number=x=>N(raw(x)),measurements={};MEASURES.forEach(([key])=>{const v=number(`om${key[0].toUpperCase()+key.slice(1)}`);if(v!=null&&v>0)measurements[key]=v});const weight=number('omWeight');
    try{if(raw('omWeight')&&(weight==null||weight<20||weight>400))throw new Error('Вес должен быть от 20 до 400 кг');if(MEASURES.some(([key])=>{const value=raw(`om${key[0].toUpperCase()+key.slice(1)}`),v=N(value);return value&&(v==null||v<10||v>400)}))throw new Error('Обхват должен быть от 10 до 400 см');if(!(weight>0)&&!Object.keys(measurements).length)throw new Error('Добавь вес или хотя бы один обхват');const c=W.cloud;if(!c?.client||!c?.user)throw new Error('Нет подключения к аккаунту тренера');if(button)button.disabled=true;const payload={offline_client_id:id,trainer_id:c.user.id,measure_date:raw('omDate')||today(),weight_kg:weight,measurements,notes:raw('omNotes')||null,entry_source:'trainer'};const result=await saveEntry('offline_client_measurements',id,button?.dataset.entryId,payload);if(result.error)throw result.error;await c.client.from('offline_clients').update({updated_at:iso()}).eq('id',id).eq('trainer_id',c.user.id);W.toast?.('Вес и замеры сохранены');await openDetail(id)}catch(error){W.alert?.(error?.message||'Не удалось сохранить замер')}finally{if(button)button.disabled=false}
  }
  function strengthSheet(id,keyToken,nameToken){
    const key=decodeURIComponent(keyToken),name=decodeURIComponent(nameToken);
    const effortFields='<div class="offline-measure-grid ofp-effort-grid"><div class="field"><label>RPE · фактический</label><input id="osRpe" type="number" min="4" max="10" step="0.5" inputmode="decimal" placeholder="8" oninput="offlineProgressEffortChangedV578(&quot;rpe&quot;)"></div><div class="field"><label>RIR · повторов в запасе</label><input id="osRir" type="number" min="0" max="6" step="0.5" inputmode="decimal" placeholder="2" oninput="offlineProgressEffortChangedV578(&quot;rir&quot;)"></div></div><label class="ofp-deload"><input id="osDeload" type="checkbox" onchange="offlineProgressE1rmV328()">Разгрузочный / восстановительный подход</label>';
    W.modal?.(`<div class="ofp-strength-form-v592"><div class="sheet-grabber"></div><div class="ofp-add-head"><div><h2>${E(name)}</h2><div class="ofp-form-author">Запись добавит ${sourceBadge('trainer')}</div></div><button class="btn tiny" onclick="offlineClientDetail('${E(id)}')">✕</button></div><div class="field"><label>Дата</label><input id="osDate" type="date" value="${today()}"></div><div class="offline-measure-grid ofp-strength-basics"><div class="field"><label>Рабочий вес, кг</label><input id="osWeight" type="number" min="0.1" max="999" step="0.1" inputmode="decimal" oninput="offlineProgressE1rmV328()"></div><div class="field"><label>Повторения</label><input id="osReps" type="number" min="1" max="30" step="1" inputmode="numeric" oninput="offlineProgressE1rmV328()"></div></div>${effortFields}<div class="ofp-e1rm"><span>Расчётный 1ПМ</span><b id="ofpE1rmValue">—</b><small id="ofpStrengthEvidenceNote">RPE/RIR фактического подхода. От 65% нагрузки, RPE 7–10; разгрузка исключается.</small></div><div class="field"><label>Заметка тренера</label><textarea id="osNotes" maxlength="500" rows="3" placeholder="Тренажёр, техника, самочувствие"></textarea></div><button id="ofpStrengthSave" class="btn primary full" onclick="offlineSaveStrength('${E(id)}','${T(key)}','${T(name)}')">Сохранить показатель</button><button class="btn full" onclick="offlineStrengthHistory('${E(id)}','${T(key)}','${T(name)}')">Открыть историю</button></div>`)
  }
  W.offlineProgressEffortChangedV578=function(source){
    const a=D.getElementById(source==='rpe'?'osRpe':'osRir');
    const b=D.getElementById(source==='rpe'?'osRir':'osRpe');
    if(a&&b){const n=N(a.value);if(a.value.trim()==='')b.value='';
      else if(n!=null&&n>=0&&n<=10)b.value=String(Math.round((10-n)*2)/2);}
    W.offlineProgressE1rmV328();
  };
  W.offlineProgressE1rmV328=function(){
    const score=strengthScore(D.getElementById('osWeight')?.value,D.getElementById('osReps')?.value,
      D.getElementById('osRpe')?.value,D.getElementById('osRir')?.value,D.getElementById('osDeload')?.checked);
    const out=D.getElementById('ofpE1rmValue'),note=D.getElementById('ofpStrengthEvidenceNote');
    const chartValue=D.getElementById('osDeload')?.checked?chartOnlyE1rm({
      weight_kg:D.getElementById('osWeight')?.value,reps:D.getElementById('osReps')?.value,
      rpe:D.getElementById('osRpe')?.value,rir:D.getElementById('osRir')?.value,is_deload:true
    }):score.estimate;
    if(out)out.textContent=chartValue==null?'—':`≈ ${fmt(chartValue)} кг`;
    if(note)note.textContent=D.getElementById('osDeload')?.checked?'Разгрузка: оценка видна на графике, но не участвует в расчёте тренировок и автовеса':
      score.tier==='test'?'Высокая достоверность · контрольный подход':
      score.tier==='heavy'?'Высокая достоверность · тяжёлый подход':
      score.tier==='working'?'Основная оценка · рабочий подход':
      score.tier==='auxiliary'?'Предварительная оценка · 70–75% (пока нет данных от 75%)':
      'Для расчёта нужны RPE 7–10, нагрузка от 70% и не более 20 повторений';
  };
  async function saveStrength(id,keyToken,nameToken){
    const key=decodeURIComponent(keyToken),name=decodeURIComponent(nameToken),
      raw=x=>String(D.getElementById(x)?.value||'').trim(),
      weight=N(raw('osWeight')),reps=N(raw('osReps')),rpe=N(raw('osRpe')),rir=N(raw('osRir')),
      isDeload=!!D.getElementById('osDeload')?.checked,
      score=strengthScore(weight,reps,rpe,rir,isDeload),button=D.getElementById('ofpStrengthSave');
    const original=A(state.data?.strengths).find(row=>String(row.id)===String(button?.dataset.entryId||'')),
      preserveLegacy=original&&N(original.rpe)==null&&N(original.rir)==null&&rpe==null&&rir==null&&!isDeload&&
        weight===N(original.weight_kg)&&reps===N(original.reps),
      storedE1rm=score.estimate??(preserveLegacy?N(original.e1rm):null);
    try {
      if(!(weight>0)||weight>999||!Number.isInteger(reps)||reps<1||reps>30)
        throw new Error('Укажи рабочий вес и от 1 до 30 повторений');
      if((raw('osRpe')&&(rpe==null||rpe<4||rpe>10||rpe*2%1!==0))||
         (raw('osRir')&&(rir==null||rir<0||rir>6||rir*2%1!==0))||
         (rpe!=null&&rir!=null&&Math.abs(rpe+rir-10)>.01))
        throw new Error('RPE 4–10 и RIR 0–6 должны соответствовать друг другу (RPE = 10 − RIR)');
      const c=W.cloud;if(!c?.client||!c?.user)throw new Error('Нет подключения к аккаунту тренера');
      if(button)button.disabled=true;
      const payload={offline_client_id:id,trainer_id:c.user.id,measured_at:raw('osDate')||today(),
        exercise_key:key,exercise_name:name,weight_kg:weight,reps,e1rm:storedE1rm,
        rpe,rir,is_deload:isDeload,notes:raw('osNotes')||null,entry_source:'trainer'};
      const result=await saveEntry('offline_client_strengths',id,button?.dataset.entryId,payload);
      if(result.error)throw result.error;
      await c.client.from('offline_clients').update({updated_at:iso()}).eq('id',id).eq('trainer_id',c.user.id);
      W.toast?.(isDeload?'Разгрузка сохранена · оценка 1ПМ доступна только на графике':
        score.estimate!=null?`Показатель сохранён · 1ПМ ≈ ${fmt(score.estimate)} кг`:
        'Подход сохранён · без достоверной оценки 1ПМ');
      await openDetail(id);
    }catch(error){W.alert?.(error?.message||'Не удалось сохранить показатель')}
    finally{if(button)button.disabled=false}
  }
  async function strengthHistory(id,keyToken,nameToken){
    const key=decodeURIComponent(keyToken),name=decodeURIComponent(nameToken),c=W.cloud;if(!c?.client||!c?.user)return W.toast?.('Нет подключения к аккаунту тренера');const result=await c.client.from('offline_client_strengths').select('*').eq('offline_client_id',id).eq('exercise_key',key).order('measured_at',{ascending:false}).order('created_at',{ascending:false});if(result.error)return W.alert?.(result.error.message);
    W.modal?.(`<div class="sheet-grabber"></div><div class="ofp-add-head"><div><h2>${E(name)}</h2><div class="muted">Вес, повторения и расчётный 1ПМ</div></div><button class="btn tiny" onclick="offlineClientDetail('${E(id)}')">✕</button></div><div class="ofp-history-list">${A(result.data).map(row=>`<article><div class="ofp-journal-head"><b>${E(day(row.measured_at))}</b>${sourceBadge(row.entry_source)}</div><div class="ofp-entry-actions"><button class="btn tiny" onclick="offlineProgressEditEntry('strength','${E(id)}','${E(row.id)}')">Изменить</button><button class="ofp-delete" onclick="offlineProgressDeleteStrength('${E(id)}','${E(row.id)}')">Удалить</button></div><strong>${E(latestStrengthText(row))}</strong>${row.notes?`<blockquote>${E(row.notes)}</blockquote>`:''}</article>`).join('')||'<div class="ofp-chart-empty">Истории пока нет</div>'}</div><button class="btn primary full" onclick="offlineStrengthSheet('${E(id)}','${T(key)}','${T(name)}')">＋ Новая запись</button>`)
  }

  async function saveEntry(table,id,entryId,payload){
    const c=W.cloud;
    const date=payload.measure_date||payload.measured_at;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date)throw new Error('Проверь дату записи');
    if(!entryId)return c.client.from(table).insert(payload);
    const {entry_source,trainer_id,offline_client_id,...changes}=payload;
    // Preserve original author, creation timestamp and row identity.
    return c.client.from(table).update(changes).eq('id',entryId).eq('offline_client_id',id).eq('trainer_id',c.user.id).select('id').single();
  }
  W.offlineProgressEditEntry=async function(kind,id,entryId){
    const c=W.cloud;if(!c?.client||!c?.user)return;
    try{
      const strength=kind==='strength',table=strength?'offline_client_strengths':'offline_client_measurements';
      const result=await c.client.from(table).select('*').eq('id',entryId).eq('offline_client_id',id).eq('trainer_id',c.user.id).single();
      if(result.error||!result.data)throw result.error||new Error('Запись не найдена');
      const row=result.data;
      if(strength)strengthSheet(id,T(row.exercise_key),T(row.exercise_name));else measurementSheet(id);
      const values=strength?{osDate:row.measured_at,osWeight:row.weight_kg,osReps:row.reps,osRpe:row.rpe,osRir:row.rir,osDeload:row.is_deload,osNotes:row.notes}:{omDate:row.measure_date,omWeight:row.weight_kg,omNotes:row.notes,...Object.fromEntries(MEASURES.map(([key])=>['om'+key[0].toUpperCase()+key.slice(1),row.measurements?.[key]]))};
      Object.entries(values).forEach(([key,value])=>{const input=D.getElementById(key);if(input){if(input.type==='checkbox')input.checked=!!value;else input.value=value??''}});
      const button=D.getElementById(strength?'ofpStrengthSave':'ofpMeasureSave');button.dataset.entryId=entryId;button.textContent='Сохранить изменения';
      const author=D.querySelector('.ofp-form-author');if(author)author.innerHTML=`Редактирование записи · ${sourceBadge(row.entry_source)}`;
      if(strength)W.offlineProgressE1rmV328();
    }catch(error){W.alert?.(error.message||'Не удалось открыть запись')}
  };
  W.offlineProgressDeleteStrength=async function(id,entryId){
    const c=W.cloud;if(!c?.client||!c?.user||!W.confirm('Удалить эту запись упражнения? График и расчёт нагрузки обновятся.'))return;
    try{
      const result=await c.client.from('offline_client_strengths').delete().eq('id',entryId).eq('offline_client_id',id).eq('trainer_id',c.user.id).select('id').single();
      if(result.error)throw result.error;
      W.toast?.('Запись удалена');await openDetail(id);
    }catch(error){W.alert?.(error.message||'Не удалось удалить запись')}
  };

  // Trainer-only projection. Never included in the shared progress snapshot.
  W.offlineProgressWeeklyLoad=async function(id){
    if(!W.cloud?.user)return;
    const data=await loadDetail(id);
    if(data.error||!data.client)return W.alert?.(data.error?.message||'Клиент не найден');
    if(!W.WorkoutDomain?.cycleProfiles)return W.toast?.('Расчёт нагрузки ещё загружается');
    const groups=strengthGroups(data),domain=W.WorkoutDomain;
    W.modal?.(`<div class="sheet-grabber"></div><div class="ofp-add-head"><div><h2>Нагрузка по неделям</h2><div class="muted">${E(data.client.display_name)} · Только для тренера</div></div><button class="btn tiny" onclick="offlineClientDetail('${E(id)}')">✕</button></div><div class="field"><label for="ofpCycleWeeks">Длительность цикла</label><select id="ofpCycleWeeks">${[3,4,6,8,10,11,12].map(n=>`<option value="${n}"${n===8?' selected':''}>${n} недель</option>`).join('')}</select></div><div class="ofp-tip">Недельные веса рассчитываются от актуального 1ПМ по последним 3 рабочим тренировкам с учётом RPE/RIR и адаптивного сглаживания. Исторический средний остаётся в статистике. Разгрузка показывается на графике, но не влияет на автовес. TM = 90% актуального 1ПМ (при низкой достоверности 85%); проценты таблицы остаются от e1RM, чтобы не снижать их дважды. Проходка W8 сохранена.</div><div id="ofpWeeklyExercises"></div>`);
    const registry=domain.registry(W.UNVRSL_EXERCISES||[]);
    const settings=groups.map(g=>({kind:domain.exerciseKind({n:g.name},registry),step:domain.profile({n:g.name},registry).step}));
    const host=D.getElementById('ofpWeeklyExercises'),select=D.getElementById('ofpCycleWeeks');
    function render(){
      const profiles=domain.cycleProfiles(Number(select.value));
      host.innerHTML=groups.map((g,i)=>{
        const scored=reliableOfflineMean(g.rows),rolling=domain.currentStrengthEstimate(
          scored.included.map(row=>({date:row.date,sessionId:row.date,estimate:row.e1rm,
            confidenceWeight:row.confidenceWeight,tier:row.tier,confirmedSingle:row.confirmedSingle}))),
          one=rolling.estimate,setting=settings[i];
        const confirmedNote=rolling.confirmedFloor!=null?
          `<small>Подтверждённый одиночный подъём: ${fmt(rolling.confirmedFloor)} кг (${E(day(rolling.confirmedFloorDate))})${rolling.floorApplied?' · не даёт занизить актуальный 1ПМ':''}. Не заменяет прогнозный 1ПМ.</small>`:'';
        const sourceRows=scored.included.map(row=>`<li><span>${E(day(row.date))} · ${E(fmt(row.weight))} кг × ${E(fmt(row.reps,0))} · RPE ${E(fmt(row.rpe))}</span><b>${E(fmt(row.e1rm))} кг</b></li>`).join('');
        const basis=scored.count?`<details class="ofp-weekly-basis"><summary>Источники 1ПМ · ${scored.count} из ${scored.total} записей</summary><ul>${sourceRows}</ul><small>Исторический средний: (${scored.included.map(x=>fmt(x.e1rm)).join(' + ')}) ÷ ${scored.count} = ${fmt(scored.estimate)} кг</small><small>Для автовеса: ${rolling.sourceSessions.map(x=>day(x.date)+' · '+fmt(x.estimate)+' кг').join(' → ')}${rolling.provisional?' · предварительная калибровка 70–75%':''} · адаптивное сглаживание ${rolling.smoothingAlpha!=null?Math.round(rolling.smoothingAlpha*100)+'%':'не требуется'} · ограничение ${rolling.maxChangePct??5}% · ${E(({confirmed_growth:'устойчивый рост',confirmed_decline:'устойчивое снижение',single_decline:'единичное снижение',unconfirmed_growth:'рост ещё проверяется',stable:'стабильный уровень'})[rolling.trend]||'недостаточно данных')}</small>${confirmedNote}${scored.excluded.recovery?`<small>Разгрузочных подходов исключено: ${scored.excluded.recovery}</small>`:''}${scored.excluded.unqualified?`<small>Без достоверных данных исключено: ${scored.excluded.unqualified}</small>`:''}</details>`:
          `<p class="muted">Нет подходов для расчёта. Нужны рабочие записи с RPE 7–10 и достаточной интенсивностью.</p>`;
        return `<section class="ofp-weekly-exercise"><h3>${E(g.name)}</h3><p>Актуальный 1ПМ: <b>${one!=null?fmt(one)+' кг':'нет данных'}</b> · TM: <b>${rolling.trainingMax!=null?fmt(rolling.trainingMax)+' кг':'нет данных'}</b> · Достоверность: ${E(rolling.confidence)}</p><p class="muted">Исторический средний: ${scored.estimate!=null?fmt(scored.estimate)+' кг':'нет данных'} · Для актуального 1ПМ использовано тренировок: ${rolling.sessionCount} · Рабочих записей всего: ${scored.count} из ${scored.total}</p>${basis}<div class="offline-measure-grid"><div class="field"><label>Тип упражнения</label><select data-weekly-kind="${i}"><option value="base"${setting.kind==='base'?' selected':''}>Базовое</option><option value="isolation"${setting.kind==='isolation'?' selected':''}>Изоляция</option></select></div><div class="field"><label>Шаг веса, кг</label><select data-weekly-step="${i}">${[...new Set([.25,.5,1,1.25,2,2.5,4,5,10,setting.step])].sort((a,b)=>a-b).map(n=>`<option value="${n}"${n===setting.step?' selected':''}>${n===0?'Без веса':fmt(n,2)}</option>`).join('')}</select></div></div>${one&&setting.step>0?`<div class="ofp-weekly-scroll"><table class="ofp-weekly-table"><thead><tr><th>Неделя</th><th>% 1ПМ</th><th>Диапазон, кг</th><th>План</th></tr></thead><tbody>${profiles.map(p=>{
          const prescription=p[setting.kind],pct=prescription.pct,lo=one*pct[0]/100,hi=one*pct[1]/100;
          const reps=prescription.reps,rpe=prescription.rpe,rangeLabel=(values)=>fmt(values[0])+((values[0]===values[1])?'':'–'+fmt(values[1]));
          const rounded=domain.roundWeight((lo+hi)/2,{step:setting.step,min:0},'nearest');
          const weight=rounded;
          return `<tr><td><b>${p.week}</b><small>${E(p.focus)}</small></td>${!prescription.sets?'<td colspan="3" class="ofp-weekly-no-load">Без плановых подходов</td>':`<td class="ofp-weekly-percent">${pct.join('–')}%</td><td class="ofp-weekly-range">${fmt(lo)}–${fmt(hi)}</td><td class="ofp-weekly-plan"><strong>${fmt(weight,2)} кг</strong><span>${prescription.sets} × ${rangeLabel(reps)} повт.</span><span>RPE ${rangeLabel(rpe)}</span>${weight<lo-1e-8||weight>hi+1e-8?'<small>Округлено по шагу</small>':''}${p.test?'<small>Контроль по этапам · вес ориентировочный</small>':''}</td>`}</tr>`;
        }).join('')}</tbody></table></div>`:'<p class="muted">Добавь запись с рабочим весом и повторениями.</p>'}</section>`;
      }).join('')||'<div class="ofp-empty">Сначала добавь упражнения и результаты клиента.</div>';
    }
    host.addEventListener('change',event=>{const el=event.target;if(el.dataset.weeklyKind!=null)settings[Number(el.dataset.weeklyKind)].kind=el.value;else if(el.dataset.weeklyStep!=null)settings[Number(el.dataset.weeklyStep)].step=Number(el.value);else return;render()});
    select.addEventListener('change',render);render();
  };

  function catalogNames(){
    try{
      const fn=typeof W.catalogRecords==='function'?W.catalogRecords:typeof catalogRecords==='function'?catalogRecords:null;
      const names=fn?fn().map(x=>x.strictName||(x.custom?x.n:(typeof W.ruExerciseName==='function'?W.ruExerciseName(x.n):x.n))).filter(Boolean):[];
      return W.UNVRSL_EXERCISE_PICKER_V331?.list(names)||[...new Set(names.map(String))].sort((a,b)=>a.localeCompare(b,'ru'))
    }catch(_){return W.UNVRSL_EXERCISE_PICKER_V331?.list()||[]}
  }
  function customStrength(id){
    const options=catalogNames().map(n=>`<option value="${E(n)}">${E(n)}</option>`).join('');
    W.modal?.(`<div class="sheet-grabber"></div><div class="ofp-add-head"><div><h2>Добавить упражнение</h2><div class="muted">Выбери упражнение из общей базы</div></div><button class="btn tiny" onclick="offlineClientDetail('${E(id)}')">✕</button></div><div class="field"><label>Упражнение</label><select id="ofpExerciseName"><option value="">Выбрать упражнение</option>${options}</select></div><div class="field"><label>Тренажёр или вариант, если нужен</label><input id="ofpExerciseVariant" placeholder="Например, Matrix или Technogym"></div><div class="ofp-tip">Одинаковое упражнение на разных тренажёрах лучше вести как два показателя – их веса могут быть несопоставимы.</div><button class="btn primary full" onclick="offlineProgressOpenStrengthV321('${E(id)}')">Добавить и записать результат</button>`)
  }
  customStrength.__offlineProgressV328=true;customStrength.__offlineProgressV324=true;customStrength.__offlineProgressV323=true;customStrength.__offlineProgressV322=true;customStrength.__offlineProgressV321=true;

  async function editClient(id){
    const cloud=W.cloud;if(!id||!cloud?.client||!cloud?.user)return W.toast?.('Нет подключения к аккаунту тренера');
    const r=await cloud.client.from('offline_clients').select('*').eq('id',id).eq('trainer_id',cloud.user.id).single();
    if(r.error||!r.data)return W.alert?.(r.error?.message||'Клиент не найден');
    const c=r.data,invalidBirth=c.birth_date&&age(c.birth_date)==null;
    W.modal?.(`<div class="ofp-edit"><div class="sheet-grabber"></div><header class="ofp-edit-head"><div><div class="ofp-kicker">ПРОФИЛЬ</div><h2>Редактировать клиента</h2></div><button type="button" class="btn tiny" onclick="offlineClientDetail('${E(id)}')" aria-label="Закрыть">✕</button></header><div class="ofp-edit-field ofp-edit-name"><label for="offEditName">Имя</label><input id="offEditName" value="${E(c.display_name)}" autocomplete="name"></div><div class="ofp-edit-grid"><div class="ofp-edit-field"><label for="offEditSex">Пол</label><select id="offEditSex"><option value="female"${c.sex==='female'?' selected':''}>Женский</option><option value="male"${c.sex==='male'?' selected':''}>Мужской</option><option value="other"${c.sex==='other'?' selected':''}>Другой</option></select></div><div class="ofp-edit-field"><label for="offEditHeight">Рост, см</label><input id="offEditHeight" type="number" inputmode="decimal" min="100" max="250" step="0.5" value="${E(c.height_cm??'')}"></div></div><div class="ofp-edit-grid ofp-edit-birth-row"><div class="ofp-edit-field"><label for="offEditBirth">Дата рождения</label><input id="offEditBirth" type="date" value="${E(c.birth_date||'')}">${invalidBirth?'<small class="ofp-edit-warning">Проверь дату – возраст получается меньше 14 лет.</small>':''}</div><div class="ofp-edit-field"><label for="offEditSessions">Занятий</label><input id="offEditSessions" type="number" inputmode="numeric" min="0" step="1" value="${E(c.sessions_remaining??0)}"></div></div><div class="ofp-edit-field"><label for="offEditTargetWeight">Цель по весу, кг</label><input id="offEditTargetWeight" type="number" inputmode="decimal" min="20" max="400" step="0.1" value="${E(c.target_weight_kg??'')}" placeholder="Можно оставить пустым"></div><div class="ofp-edit-field"><label for="offEditNotes">Заметка</label><textarea id="offEditNotes" rows="3" placeholder="Цель, ограничения, особенности">${E(c.notes||'')}</textarea></div><button class="btn primary full ofp-edit-save" onclick="offlineSaveClientEdit('${E(id)}')">Сохранить</button></div>`)
  }
  editClient.__offlineProgressV324=true;
  W.offlineProgressOpenStrengthV321=function(id){
    const name=D.getElementById('ofpExerciseName')?.value.trim(),variant=D.getElementById('ofpExerciseVariant')?.value.trim();if(!name)return W.toast?.('Введи упражнение');
    const full=variant?`${name} · ${variant}`:name,key=`custom_${full.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,'_').replace(/^_|_$/g,'')}`;
    W.offlineStrengthSheet?.(id,encodeURIComponent(key),encodeURIComponent(full))
  };

  function randomToken(){const b=new Uint8Array(32);crypto.getRandomValues(b);return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  async function tokenHash(token){const bytes=new TextEncoder().encode(token),hash=await crypto.subtle.digest('SHA-256',bytes);return[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  async function copyText(value){
    if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(value);
    const x=D.createElement('textarea');x.value=value;x.style.position='fixed';x.style.opacity='0';D.body.appendChild(x);x.select();D.execCommand('copy');x.remove()
  }
  W.offlineProgressLegacyShareV321=async function(id){
    try{
      const data=state.id===id&&state.data?state.data:await loadDetail(id);if(data.error||!data.client)throw data.error||new Error('Клиент не найден');
      const c=W.cloud;if(!c?.client||!c?.user)throw new Error('Войди в аккаунт тренера');
      const storageKey=`unvrsl:offline-share-token:${id}`;let token='';try{token=localStorage.getItem(storageKey)||''}catch(_){ }
      let hash=token?await tokenHash(token):'',existing=null;
      if(hash){const q=await c.client.from('offline_progress_shares').select('id,token_hash').eq('trainer_id',c.user.id).eq('offline_client_id',id).maybeSingle();if(!q.error&&q.data?.token_hash===hash)existing=q.data;else{token='';hash=''}}
      if(!token){token=randomToken();hash=await tokenHash(token)}
      const expires='infinity',payload={trainer_id:c.user.id,offline_client_id:id,token_hash:hash,snapshot:snapshot(data),expires_at:expires,revoked_at:null,updated_at:iso()};
      const q=await c.client.from('offline_progress_shares').upsert(payload,{onConflict:'trainer_id,offline_client_id'}).select('id').single();if(q.error)throw q.error;
      try{localStorage.setItem(storageKey,token)}catch(_){ }
      const url=new URL('progress.html',W.location.href);url.search='';url.searchParams.set('v','334');url.hash=`t=${token}`;
      const title=`Прогресс – ${data.client.display_name}`;
      if(navigator.share){try{await navigator.share({title,text:'Вес, КБЖУ, замеры и силовые показатели',url:url.href});return}catch(e){if(e?.name==='AbortError')return}}
      await copyText(url.href);W.toast?.('Ссылка скопирована')
    }catch(e){console.warn('UNVRSL share offline progress',e);W.alert?.(`Не удалось создать ссылку: ${e?.message||'ошибка'}`)}
  };

  W.offlineProgressShareV321=async function(id){
    const c=W.cloud,owner=c?.user?.id;if(!owner||!c?.client)return W.toast?.('Войди в аккаунт тренера');
    try{
      const data=await loadDetail(id);if(data.error||!data.client||W.cloud?.user?.id!==owner)return;
      const [tg,web,legacy]=await Promise.all([
        c.client.from('offline_progress_view_links').select('id,telegram_id,notify_enabled,expires_at,revoked_at').eq('trainer_id',owner).eq('offline_client_id',id).maybeSingle(),
        c.client.from('offline_progress_website_links').select('expires_at,revoked_at').eq('trainer_id',owner).eq('offline_client_id',id).maybeSingle(),
        c.client.from('offline_progress_shares').select('expires_at,revoked_at').eq('trainer_id',owner).eq('offline_client_id',id).maybeSingle()
      ]);
      if(tg.error||web.error||legacy.error)throw tg.error||web.error||legacy.error;if(W.cloud?.user?.id!==owner)return;
      const active=x=>x&&!x.revoked_at&&(x.expires_at==='infinity'||Date.parse(x.expires_at)>Date.now()),l=tg.data,t=active(l),w=active(web.data);
      const status=t?(l.telegram_id?(l.notify_enabled?'Подключён · уведомления включены':'Подключён · уведомления выключены'):'Ожидает подтверждения'):'Доступ не создан';
      const action=(label,fn)=>`<button type="button" class="btn full" data-offline-id="${E(id)}" onclick="${E(fn)}">${label}</button>`;
      const row=(icon,title,sub,fn)=>`<button type="button" class="ofp-share-option" data-offline-id="${E(id)}" onclick="${E(fn)}"><span class="ofp-share-symbol" aria-hidden="true">${icon}</span><span><b>${title}</b><small>${sub}</small></span><span aria-hidden="true">›</span></button>`;
      W.modal?.(`<div class="sheet-grabber"></div><div class="ofp-share-sheet"><div class="ofp-kicker">ЛИЧНЫЙ ПРОГРЕСС</div><h2>Поделиться</h2><p class="muted">${E(data.client.display_name)} · личный прогресс</p>${row('↗','Telegram','Записи клиента и уведомления','offlineProgressIssueTelegram(this.dataset.offlineId,false)')}${row('◎','Сайт','Личная ссылка для любого браузера','offlineProgressWebsite(this.dataset.offlineId,"share")')}${row('⧉','Копировать ссылку','Ссылка на веб-страницу','offlineProgressWebsite(this.dataset.offlineId,"copy")')}<div class="ofp-share-state"><b>Telegram</b><small>${status}</small><b>Сайт</b><small>${w?'Активен до отзыва':'Доступ не создан'}</small></div><details class="ofp-share-manage"><summary>Управление доступом</summary>${t?action('Новая ссылка Telegram','offlineProgressIssueTelegram(this.dataset.offlineId,true)')+action('Закрыть доступ в Telegram','offlineProgressRevokeTelegram(this.dataset.offlineId)'):''}${w?action('Новая ссылка на сайт','offlineProgressWebsite(this.dataset.offlineId,"rotate")')+action('Закрыть доступ к сайту','offlineProgressRevokeWebsite(this.dataset.offlineId)'):''}${active(legacy.data)?action('Закрыть старую ссылку','offlineProgressRevokeLegacy(this.dataset.offlineId)'):''}<p class="muted small">Доступ действует, пока ты сам его не закроешь. Веб-ссылку может открыть любой, у кого она есть. Telegram закрепляется за первым подтвердившим аккаунтом. Отправляй ссылки лично клиенту.</p></details>${action('Назад','offlineClientDetail(this.dataset.offlineId)')}</div>`);
    }catch(e){W.alert?.('Не удалось загрузить доступ: '+(e.message||'ошибка'))}
  };
  W.offlineProgressRevokeLegacy=async function(id){
    const c=W.cloud,owner=c?.user?.id;if(!owner||!c?.client||!W.confirm('Закрыть старую ссылку? Новые ссылки не изменятся.'))return;
    const r=await c.client.from('offline_progress_shares').update({revoked_at:iso()}).eq('trainer_id',owner).eq('offline_client_id',id);if(r.error)return W.alert?.(r.error.message);
    if(W.cloud?.user?.id===owner)W.offlineProgressShareV321(id);
  };
  let issuingWebsite=false;
  W.offlineProgressWebsite=async function(id,mode){
    const c=W.cloud,owner=c?.user?.id;if(!owner||!c?.client||issuingWebsite)return;issuingWebsite=true;
    try{
      const q=await c.client.from('offline_progress_website_links').select('token_hash,expires_at,revoked_at').eq('trainer_id',owner).eq('offline_client_id',id).maybeSingle();if(q.error)throw q.error;
      if(W.cloud?.user?.id!==owner)return;
      const l=q.data,active=l&&!l.revoked_at&&(l.expires_at==='infinity'||Date.parse(l.expires_at)>Date.now()),key='unvrsl:offline-web-token:'+owner+':'+id;let token='';
      try{token=localStorage.getItem(key)||''}catch{}
      if(!active||mode==='rotate'||!token||await tokenHash(token)!==l.token_hash){
        if(active&&!W.confirm('Предыдущая ссылка на сайт перестанет работать. Создать новую?'))return;
        token=randomToken();const hash=await tokenHash(token);if(W.cloud?.user?.id!==owner)return;
        const saved=await c.client.from('offline_progress_website_links').upsert({trainer_id:owner,offline_client_id:id,token_hash:hash,revoked_at:null,expires_at:'infinity'},{onConflict:'trainer_id,offline_client_id'});if(saved.error)throw saved.error;
        try{localStorage.setItem(key,token)}catch{}
      }
      if(W.cloud?.user?.id!==owner)return;
      const url=new URL('progress.html',W.location.href);url.search='?view=website';url.hash='w='+token;
      if(mode==='share'&&navigator.share){try{await navigator.share({title:'Твой прогресс в UNVRSL FIT',url:url.href});return}catch(e){if(e?.name==='AbortError')return}}
      await copyText(url.href);W.toast?.('Ссылка на сайт скопирована');
    }catch(e){W.alert?.('Не удалось создать ссылку: '+(e.message||'ошибка'))}finally{issuingWebsite=false}
  };
  W.offlineProgressRevokeWebsite=async function(id){
    const c=W.cloud,owner=c?.user?.id;if(!owner||!c?.client||!W.confirm('Закрыть доступ к веб-странице? Telegram продолжит работать.'))return;
    const r=await c.client.from('offline_progress_website_links').update({revoked_at:iso()}).eq('trainer_id',owner).eq('offline_client_id',id);if(r.error)return W.alert?.(r.error.message);
    try{localStorage.removeItem('unvrsl:offline-web-token:'+owner+':'+id)}catch{}if(W.cloud?.user?.id===owner)W.offlineProgressShareV321(id);
  };
  let issuingTelegram=false;
  W.offlineProgressIssueTelegram=async function(id,rotate){
    const c=W.cloud,owner=c?.user?.id;if(!owner||!c?.client||issuingTelegram)return;
    issuingTelegram=true;
    try{
      const r=await c.client.from('offline_progress_view_links').select('id,token_hash,telegram_id,expires_at,revoked_at').eq('trainer_id',owner).eq('offline_client_id',id).maybeSingle();if(r.error)throw r.error;if(W.cloud?.user?.id!==owner)return;
      const l=r.data,active=l&&!l.revoked_at&&(l.expires_at==='infinity'||Date.parse(l.expires_at)>Date.now()),key='unvrsl:offline-tg-token:'+owner+':'+id;let token='',launch='';
      if(active&&!rotate&&l.telegram_id)launch='ufpv_'+l.id.replace(/-/g,'');
      else{
        try{token=localStorage.getItem(key)||''}catch{}
        if(!active||rotate||!token||await tokenHash(token)!==l.token_hash){
          if(active&&!rotate&&!W.confirm('Сохранённая ссылка недоступна на этом устройстве. Создать новую?'))return;
          if(active&&rotate&&!W.confirm('Предыдущий доступ и уведомления будут отключены. Продолжить?'))return;
          token=randomToken();const hash=await tokenHash(token);
          if(W.cloud?.user?.id!==owner)return;
          const payload={trainer_id:owner,offline_client_id:id,token_hash:hash,telegram_id:null,notify_enabled:false,revoked_at:null,expires_at:'infinity',updated_at:iso()};
          const saved=await c.client.from('offline_progress_view_links').upsert(payload,{onConflict:'trainer_id,offline_client_id'}).select('id').single();if(saved.error)throw saved.error;
          try{localStorage.setItem(key,token)}catch{}
        }
        launch='ufp_'+token;
      }
      if(W.cloud?.user?.id!==owner)return;
      const url='https://t.me/unvrsl_fit_bot?startapp='+launch;
      if(W.Telegram?.WebApp?.initData&&typeof W.Telegram.WebApp.openTelegramLink==='function'){try{W.Telegram.WebApp.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent('Твой личный прогресс в UNVRSL FIT'));return}catch{}}
      if(navigator.share){try{await navigator.share({title:'Твой прогресс в UNVRSL FIT',url});return}catch(e){if(e?.name==='AbortError')return}}
      await copyText(url);W.toast?.('Telegram-ссылка скопирована');
    }catch(e){W.alert?.('Не удалось создать ссылку: '+(e.message||'ошибка'))}finally{issuingTelegram=false}
  };
  W.offlineProgressRevokeTelegram=async function(id){
    const c=W.cloud,owner=c?.user?.id;if(!owner||!c?.client||!W.confirm('Закрыть клиенту доступ к прогрессу и отключить уведомления?'))return;
    const r=await c.client.from('offline_progress_view_links').update({revoked_at:iso(),notify_enabled:false,updated_at:iso()}).eq('trainer_id',owner).eq('offline_client_id',id);if(r.error)return W.alert?.(r.error.message);
    try{localStorage.removeItem('unvrsl:offline-tg-token:'+owner+':'+id)}catch{}if(W.cloud?.user?.id===owner)W.offlineProgressShareV321(id);
  };
  async function saveClientEditV334(id){
    const raw=key=>String(D.getElementById(key)?.value||'').trim(),name=raw('offEditName'),target=N(raw('offEditTargetWeight'));
    try{
      if(!name)throw new Error('Введи имя');if(raw('offEditTargetWeight')&&(target==null||target<20||target>400))throw new Error('Цель по весу должна быть от 20 до 400 кг');
      const c=W.cloud;if(!c?.client||!c?.user)throw new Error('Нет подключения к аккаунту тренера');
      const payload={display_name:name,sex:raw('offEditSex')||'other',height_cm:N(raw('offEditHeight')),birth_date:raw('offEditBirth')||null,sessions_remaining:Math.max(0,parseInt(raw('offEditSessions')||'0',10)||0),target_weight_kg:target,notes:raw('offEditNotes')||null,updated_at:iso()};
      const result=await c.client.from('offline_clients').update(payload).eq('id',id).eq('trainer_id',c.user.id);if(result.error)throw result.error;
      W.toast?.('Данные и цель сохранены');await W.renderOfflineClients?.();await openDetail(id)
    }catch(error){W.alert?.(error?.message||'Не удалось сохранить клиента')}
  }
  W.offlineProgressDeleteMeasurementV334=async function(entryId){
    if(!entryId||!state.id)return;const clientId=state.id;const row=A(state.data?.measurements).find(x=>String(x.id)===String(entryId));
    const detail=row&&Object.keys(row.measurements||{}).length?'Вес, обхваты и заметка этой даты будут удалены.':'Запись веса этой даты будет удалена.';
    if(!W.confirm(`Удалить запись?\n\n${detail}`))return;
    try{const c=W.cloud;if(!c?.client||!c?.user)throw new Error('Нет подключения к аккаунту тренера');const result=await c.client.from('offline_client_measurements').delete().eq('id',entryId).eq('offline_client_id',clientId).eq('trainer_id',c.user.id).select('id').single();if(result.error)throw result.error;W.toast?.('Запись удалена');await openDetail(clientId)}catch(error){W.alert?.(error?.message||'Не удалось удалить запись')}
  };

  D.getElementById('unvrsl-offline-progress-v322-style')?.remove();
  D.getElementById('unvrsl-offline-progress-v323-style')?.remove();
  D.getElementById('unvrsl-offline-progress-v324-style')?.remove();
  const style=D.createElement('style');style.id='unvrsl-offline-progress-v328-style';style.textContent=`
    .ofp-share-sheet{display:grid;gap:12px;color:var(--text)}.ofp-share-sheet h2,.ofp-share-sheet p{margin:0}.ofp-share-state{display:grid;gap:4px;padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--panel2)}.ofp-share-state small{color:var(--muted)}.ofp-root{padding-bottom:12px;color:var(--text)}.ofp-root *{min-width:0}.ofp-hero{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:13px;align-items:center;padding:2px 0 17px}.ofp-avatar{width:58px;height:58px;border-radius:19px;display:grid;place-items:center;background:var(--action);color:var(--action-text);font-size:25px;font-weight:900;box-shadow:0 12px 28px color-mix(in srgb,var(--accent) 18%,transparent)}.ofp-hero h2{font-size:29px;line-height:1.05;letter-spacing:-.8px;margin:0}.ofp-hero .grow>span{display:block;color:#8e8e93;margin-top:5px}.ofp-hero-actions{display:flex;gap:7px}.ofp-hero-actions .btn{min-height:42px;padding:10px 12px}.ofp-share{color:var(--accent-ink)!important;border:1px solid color-mix(in srgb,var(--accent) 45%,transparent)!important;background:color-mix(in srgb,var(--accent) 11%,transparent)!important}.ofp-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-bottom:10px}.ofp-facts>div{padding:13px 14px;border-radius:18px;background:#202024;border:1px solid #34343a}.ofp-facts span{display:block;color:#85858c;font-size:11px;text-transform:uppercase;letter-spacing:.06em}.ofp-facts b{display:block;margin-top:5px;font-size:18px;line-height:1.15}.ofp-sessions{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:16px 17px;border-radius:21px;background:#1f2023;border:1px solid #35363c;margin:10px 0}.ofp-sessions b{display:block;font-size:17px}.ofp-sessions span{display:block;color:#8e8e93;font-size:12px;line-height:1.3;margin-top:4px}.ofp-stepper{display:grid;grid-template-columns:42px 42px 42px;align-items:center;gap:5px}.ofp-stepper button{height:42px;border-radius:13px;background:#303138;border:1px solid #414249;font-size:22px}.ofp-stepper strong{text-align:center;font-size:24px}.ofp-main-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.ofp-main-actions .btn{min-height:50px}.ofp-nutrition{display:block;width:100%;padding:17px;margin:10px 0 14px;border:1px solid color-mix(in srgb,var(--accent) 38%,transparent);border-radius:22px;background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 13%,transparent),rgba(31,32,35,.96) 58%);color:#f5f5f7;text-align:left}.ofp-nutrition-top{display:flex;align-items:center;justify-content:space-between;gap:14px}.ofp-nutrition-top span{display:block;color:var(--accent-ink);font-size:12px;font-weight:850;letter-spacing:.12em}.ofp-nutrition-top b{display:block;margin-top:7px;font-size:19px}.ofp-nutrition-top small{display:block;margin-top:5px;color:#9999a0;font-size:12px;line-height:1.35}.ofp-nutrition-top strong{flex:0 0 auto;color:var(--accent-ink);font-size:13px}.ofp-nutrition-top i{font-style:normal;font-size:22px;vertical-align:-2px}.ofp-nutrition-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:13px}.ofp-nutrition-grid span{padding:9px;border-radius:13px;background:rgba(255,255,255,.055)}.ofp-nutrition-grid small{display:block;color:#8e8e95;font-size:10px}.ofp-nutrition-grid b{display:block;margin-top:4px;font-size:13px}.ofp-panel{background:#1c1c20;border:1px solid #303036;border-radius:24px;padding:18px;margin:11px 0;overflow:hidden}.ofp-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.ofp-kicker{color:#85858d;font-size:12px;line-height:1;font-weight:800;letter-spacing:.13em}.ofp-panel-value{font-size:27px;font-weight:850;letter-spacing:-.6px;margin-top:8px}.ofp-panel-value small{font-size:14px;color:#a0a0a7}.ofp-change{font-size:16px;font-weight:850;text-align:right;color:var(--accent-ink)}.ofp-change small{display:block;font-size:10px;font-weight:600;color:#818188;margin-top:3px}.ofp-chart{margin-top:12px}.ofp-chart svg{display:block;width:100%;height:132px;overflow:visible}.ofp-axis{display:flex;justify-content:space-between;color:#6f6f77;font-size:10px;margin-top:3px}.ofp-chart-empty{min-height:112px;display:grid;place-items:center;text-align:center;color:#76767d;font-size:13px}.ofp-measure-tabs{display:flex;gap:6px;overflow-x:auto;padding:13px 0 2px;scrollbar-width:none}.ofp-measure-tabs::-webkit-scrollbar{display:none}.ofp-measure-tabs button{flex:0 0 auto;padding:8px 11px;border-radius:999px;background:#292a2f;color:#8e8e95;font-size:12px;font-weight:750}.ofp-measure-tabs button.on{background:rgba(100,210,255,.15);color:#8bddff}.ofp-section{margin-top:22px}.ofp-section-head{display:flex;align-items:end;justify-content:space-between;gap:12px;padding:0 3px 9px}.ofp-section-head h3{font-size:22px;line-height:1.08;margin:7px 0 0}.ofp-section-head .btn{min-height:42px}.ofp-strength-list{display:grid;gap:10px}.ofp-strength{background:#1c1c20;border:1px solid #303036;border-radius:24px;padding:17px;overflow:hidden}.ofp-strength-head{display:flex;align-items:center;gap:10px}.ofp-strength-head b{display:block;font-size:17px;line-height:1.2}.ofp-strength-head span{display:block;color:#8d8d94;font-size:12px;line-height:1.35;margin-top:4px}.ofp-strength-head .btn{flex:0 0 auto}.ofp-strength-meta{display:flex;justify-content:space-between;align-items:center;margin-top:14px;color:#818188;font-size:11px}.ofp-strength-meta b{color:#30d158;font-size:13px}.ofp-strength-meta b.down{color:#ff9f0a}.ofp-strength .ofp-chart svg{height:108px}.ofp-history-link{width:100%;display:flex;justify-content:space-between;align-items:center;color:#a7a7ae;border-top:1px solid #303036;padding:12px 1px 0;margin-top:7px;font-size:12px;text-align:left}.ofp-history-link span{font-size:20px}.ofp-empty{display:grid;gap:8px;justify-items:start;padding:20px;border-radius:22px;background:#1c1c20;border:1px dashed #393940;color:#8e8e95}.ofp-empty b{color:#f4f4f6;font-size:17px}.ofp-empty span{font-size:13px;line-height:1.45}.ofp-empty .btn{margin-top:5px}.ofp-note{margin-top:18px;padding:3px}.ofp-note p{color:#a0a0a7;line-height:1.5;white-space:pre-wrap}.ofp-loading{min-height:360px;display:grid;place-content:center;justify-items:center;gap:15px;color:#8e8e95}.ofp-loading i{width:28px;height:28px;border-radius:50%;border:3px solid #33333a;border-top-color:var(--accent);animation:ofp-spin .8s linear infinite}.ofp-add-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.ofp-add-head h2{margin-bottom:5px}.ofp-tip{padding:12px 13px;margin:12px 0 15px;border-radius:15px;background:rgba(100,210,255,.08);border:1px solid rgba(100,210,255,.2);color:#9fcfe1;font-size:12px;line-height:1.45}.ofn-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.ofn-head h2{margin:7px 0 4px;font-size:28px}.ofn-head>div>span{color:#8e8e95;font-size:14px}.ofn-back{padding:0;color:var(--accent-ink);font-size:14px;font-weight:750}.ofn-flow{margin-top:14px;padding:12px 13px;border-radius:15px;background:color-mix(in srgb,var(--accent) 9%,transparent);color:var(--muted);font-size:13px}.ofn-fields{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;margin-top:10px}.ofn-wide{grid-column:1/-1}.ofn-wide>small{display:block;margin:7px 2px 0;color:#85858d;font-size:12px;line-height:1.4}.ofn-stale{margin:12px 0;padding:11px 12px;border-radius:14px;background:rgba(255,159,10,.1);color:#e0b166;font-size:12px;line-height:1.4}.ofn-stale[hidden]{display:none}.ofn-stale+.btn{margin-top:2px}#ofnResult{margin-top:14px}.ofn-empty{padding:17px;border-radius:17px;background:#222226;color:#8e8e95;font-size:14px}.ofn-base{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.ofn-base>div{padding:11px;border-radius:16px;background:#222226;border:1px solid #303036}.ofn-base span,.ofn-base small{display:block;color:#8e8e95;font-size:10px;line-height:1.3}.ofn-base b{display:block;margin:5px 0;font-size:16px}.ofn-formula,.ofn-note{margin-top:9px;padding:12px 13px;border-radius:15px;background:#202024;color:#aaaab1;font-size:12px;line-height:1.45}.ofn-note{background:rgba(255,159,10,.09);color:#d8b06d}.ofn-goal{margin-top:9px;padding:14px;border:1px solid #303036;border-radius:19px;background:#202024}.ofn-goal>div:first-child{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.ofn-goal strong{color:#30d158;font-size:14px}.ofn-macros{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:11px}.ofn-macros span{padding:9px 8px;border-radius:13px;background:#2a2a2f}.ofn-macros small{display:block;color:#8e8e95;font-size:10px}.ofn-macros b{display:block;margin-top:4px;font-size:13px}.ofn-check{display:block;margin-top:9px;color:#777780;font-size:11px}@keyframes ofp-spin{to{transform:rotate(360deg)}}
    .ofp-edit{padding-bottom:4px}.ofp-edit-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}.ofp-edit-head h2{margin:6px 0 0;font-size:27px;line-height:1.08}.ofp-edit-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.ofp-edit-birth-row{grid-template-columns:minmax(0,1.35fr) minmax(100px,.65fr)}.ofp-edit-field{min-width:0;margin:11px 0}.ofp-edit-field label{display:block;margin:0 0 6px 2px;color:#929299;font-size:13px}.ofp-edit-field input,.ofp-edit-field select,.ofp-edit-field textarea{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;border:1px solid #34343b;border-radius:15px;background:#17171a;color:#f5f5f7;padding:13px 14px;line-height:1.25}.ofp-edit-field input,.ofp-edit-field select{height:50px}.ofp-edit-field input[type=date]{appearance:none;-webkit-appearance:none;text-align:left}.ofp-edit-field textarea{min-height:82px;resize:vertical}.ofp-edit-warning{display:block;margin:6px 2px 0;color:#ffb340;font-size:11px;line-height:1.35}.ofp-edit-save{min-height:52px;margin-top:10px}
    .ofp-source{display:inline-flex;align-items:center;min-height:22px;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:850;white-space:nowrap}.ofp-source.client{color:#9adeff;background:rgba(100,210,255,.13);border:1px solid rgba(100,210,255,.25)}.ofp-source.trainer{color:var(--accent-ink);background:color-mix(in srgb,var(--accent) 13%,transparent);border:1px solid color-mix(in srgb,var(--accent) 27%,transparent)}.ofp-chart-focus{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:12px 13px;border-radius:16px;background:color-mix(in srgb,var(--accent) 8%,transparent);border:1px solid color-mix(in srgb,var(--accent) 23%,transparent)}.ofp-chart-focus span{display:block;color:#8e8e95;font-size:10px}.ofp-chart-focus b{display:block;margin-top:4px;font-size:19px}.ofp-chart-focus-side{display:grid;justify-items:end;gap:5px}.ofp-chart-focus-side strong{color:var(--accent-ink);font-size:12px}.ofp-chart-focus p{grid-column:1/-1;margin:2px 0 0;padding:8px 9px;border-radius:11px;background:rgba(255,255,255,.04);color:#b6b6bc;font-size:11px;line-height:1.4;white-space:pre-wrap}.ofp-chart-focus p[hidden]{display:none}.ofp-chart-canvas{overflow-x:auto;margin-top:8px;border-radius:14px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.ofp-chart-canvas::-webkit-scrollbar,.ofp-point-scroll::-webkit-scrollbar{display:none}.ofp-chart-canvas svg{display:block;max-width:none;height:190px}.ofp-x-label{fill:#777780;font-size:10px}.ofp-point-hit{fill:transparent;pointer-events:all}.ofp-point-pill{fill:var(--accent-soft);stroke:var(--accent-border)}.ofp-point-value{fill:var(--text);font-size:10px;font-weight:850;pointer-events:none}.ofp-point-dot{fill:var(--accent);stroke:#17171a;stroke-width:2}.ofp-graph-point{cursor:pointer;outline:none}.ofp-graph-point.on .ofp-point-pill,.ofp-graph-point:focus .ofp-point-pill{fill:var(--action)}.ofp-graph-point.on .ofp-point-value,.ofp-graph-point:focus .ofp-point-value{fill:#160b1a}.ofp-graph-point.on .ofp-point-dot{fill:white;stroke:var(--accent);stroke-width:4}.ofp-point-scroll{display:flex;gap:6px;overflow-x:auto;padding:7px 1px 2px;scrollbar-width:none}.ofp-point-chip{flex:0 0 auto;min-width:105px;padding:9px 10px;border:1px solid #303036;border-radius:13px;background:#232328;color:#9b9ba2;text-align:left}.ofp-point-chip b,.ofp-point-chip span,.ofp-point-chip small{display:block}.ofp-point-chip b{color:#f5f5f7;font-size:12px}.ofp-point-chip span{margin-top:3px;font-size:10px}.ofp-point-chip small{margin-top:3px;color:#73737b;font-size:9px}.ofp-point-chip.on{border-color:var(--accent-border);background:color-mix(in srgb,var(--accent) 12%,transparent)}.ofp-journal-title{margin-top:7px;font-size:20px;font-weight:850}.ofp-journal-count{padding:4px 9px;border-radius:999px;background:#29292e;color:#a0a0a7;font-size:11px}.ofp-journal-list,.ofp-history-list{display:grid;gap:7px;margin-top:13px}.ofp-journal-list article,.ofp-history-list article{padding:11px 12px;border-radius:15px;background:#232328;border:1px solid #303036}.ofp-journal-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.ofp-journal-head b{font-size:12px}.ofp-journal-list p{margin:8px 0 0;color:#b2b2b8;font-size:11px;line-height:1.45}.ofp-journal-list blockquote,.ofp-history-list blockquote{margin:8px 0 0;padding:8px 9px;border-left:2px solid var(--accent-border);background:color-mix(in srgb,var(--accent) 6%,transparent);color:var(--muted);font-size:11px;line-height:1.4;white-space:pre-wrap}.ofp-strength-title{display:flex;align-items:flex-start;gap:7px}.ofp-strength-title b{min-width:0}.ofp-form-author{display:flex;align-items:center;gap:7px;margin-top:6px;color:#8e8e95;font-size:12px}.ofp-e1rm{margin:4px 0 12px;padding:12px 13px;border-radius:16px;background:rgba(48,209,88,.08);border:1px solid rgba(48,209,88,.2)}.ofp-e1rm span,.ofp-e1rm small{display:block;color:#7d9d85;font-size:10px}.ofp-e1rm b{display:block;margin:4px 0;color:#64df83;font-size:21px}.ofp-history-list{margin-bottom:14px}.ofp-history-list strong{display:block;margin-top:9px;font-size:14px}
    @media(max-width:430px){.ofp-hero{grid-template-columns:52px minmax(0,1fr);padding-bottom:13px}.ofp-avatar{width:52px;height:52px;border-radius:17px}.ofp-hero h2{font-size:26px}.ofp-hero-actions{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr}.ofp-hero-actions .btn{min-height:44px}.ofp-facts>div{padding:12px 10px}.ofp-facts b{font-size:16px}.ofp-sessions{padding:14px}.ofp-stepper{grid-template-columns:38px 36px 38px}.ofp-stepper button{height:40px}.ofp-main-actions{grid-template-columns:1fr}.ofp-panel{padding:16px}.ofp-chart svg{height:120px}.ofp-strength .ofp-chart svg{height:100px}.ofp-section-head{align-items:center}.ofp-section-head h3{font-size:19px}.ofp-section-head .btn{padding:9px 10px;font-size:12px}.ofp-nutrition{padding:15px}.ofp-nutrition-grid{gap:5px}.ofp-nutrition-grid b{font-size:11px}.ofp-edit-head h2{font-size:24px}.ofp-edit-field{margin:8px 0}.ofn-fields{grid-template-columns:1fr}.ofn-wide{grid-column:auto}.ofn-base b{font-size:14px}.ofn-goal>div:first-child{display:block}.ofn-goal strong{display:block;margin-top:5px}.ofn-macros b{font-size:12px}}
    @media(max-width:350px){.ofp-edit-birth-row{grid-template-columns:1fr}}
  `;style.textContent+=`.ofp-weight-side{display:grid;justify-items:end;gap:8px}.ofp-goal{padding:7px 10px;border-radius:13px;background:color-mix(in srgb,var(--goal) 10%,var(--panel));color:var(--muted);font-size:10px;text-align:right}.ofp-goal b,.ofp-goal small{display:block}.ofp-goal b{margin-top:2px;color:var(--goal-ink);font-size:15px}.ofp-goal small{margin-top:2px;color:#82828a}.ofp-journal-tools{display:flex;align-items:center;gap:7px}.ofp-delete{min-height:28px;padding:5px 8px;border:0;border-radius:9px;background:rgba(255,69,58,.09);color:#ff7b73;font-size:10px;font-weight:800}`;D.head.appendChild(style);

  const entryStyle=D.createElement('style');entryStyle.textContent=`
    .ofp-journal>summary{cursor:pointer;list-style:none;min-height:44px}.ofp-journal>summary::-webkit-details-marker{display:none}
    .ofp-journal-head,.ofp-journal-tools{flex-wrap:wrap}.ofp-entry-actions{display:flex;gap:8px;margin-top:10px}
    .ofp-entry-actions button,.ofp-journal-tools button{min-height:40px}.ofp-weekly-exercise{padding:16px 0;border-top:1px solid rgba(128,128,128,.25)}
    .ofp-weekly-exercise h3{font-size:18px;margin:0 0 8px}.ofp-weekly-exercise p{font-size:13px;line-height:1.5}
    .ofp-weekly-scroll{overflow-x:auto}.ofp-weekly-table{width:100%;border-collapse:collapse;font-size:13px;text-align:left}
    .ofp-weekly-table th,.ofp-weekly-table td{padding:12px 8px;border-bottom:1px solid rgba(128,128,128,.2)}
    .ofp-weekly-table th{font-size:11px;opacity:.65}.ofp-weekly-table small{display:block;min-width:85px;max-width:130px;font-size:10px;line-height:1.4;opacity:.65;margin-top:4px}
    .ofp-weekly-basis{margin:10px 0 17px;border-radius:14px;border:1px solid rgba(128,128,128,.18);background:rgba(128,128,128,.035);padding:10px 12px}
    .ofp-weekly-basis summary{cursor:pointer;font-size:12px;font-weight:750;line-height:1.4}
    .ofp-weekly-basis ul{list-style:none;margin:12px 0 8px;padding:0;display:grid;gap:7px}
    .ofp-weekly-basis li{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:11px}
    .ofp-weekly-basis li span{color:var(--muted,#8e8e93)}
    .ofp-weekly-basis li b{white-space:nowrap;font-size:12px}
    .ofp-weekly-basis small{display:block;margin-top:7px;font-size:11px;color:var(--muted,#8e8e93);line-height:1.4}
    .ofp-effort-grid{margin-top:11px}.ofp-effort-grid .field label{font-size:12px}
    .ofp-effort-grid input{width:100%;min-height:46px;border:1px solid #34343b;border-radius:13px;background:#1d1d22;color:#f5f5f7;padding:9px 13px;font-size:16px;box-sizing:border-box}
    .ofp-deload{display:flex;gap:10px;align-items:center;margin:12px 0;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.035);color:#bdbdc5;font-size:12px;line-height:1.4}
    .ofp-deload input{flex:0 0 20px;accent-color:#30d158;width:20px;height:20px}
    /* Compact athlete strength entry, scoped to this form only. */
    .ofp-strength-form-v592 .ofp-add-head{margin-bottom:10px}
    .ofp-strength-form-v592>.field,.ofp-strength-form-v592 .ofp-strength-basics .field{margin:0 0 11px}
    .ofp-strength-form-v592 .ofp-strength-basics{display:grid;grid-template-columns:minmax(0,1fr);gap:0;margin:0}
    .ofp-strength-form-v592 .ofp-effort-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px;margin:0 0 10px;align-items:start}
    .ofp-strength-form-v592 .ofp-effort-grid .field{margin:0!important;min-width:0}
    .ofp-strength-form-v592 .field>label{display:block;margin:0 0 5px;font-size:12px;line-height:1.3}
    .ofp-strength-form-v592 .field>input:not([type=checkbox]),.ofp-strength-form-v592 .ofp-effort-grid input{display:block;width:100%;min-width:0;box-sizing:border-box;height:46px!important;min-height:46px;padding:9px 12px;border-radius:13px;background:var(--panel2,#f7f7f9);border:1px solid var(--line,#d4d4db);color:var(--text,#1b1b21);font-size:16px}
    .ofp-strength-form-v592 .ofp-deload{margin:2px 0 10px;padding:7px 9px;min-height:40px;color:var(--muted,#8e8e93);background:transparent}
    .ofp-strength-form-v592 .ofp-e1rm{margin:0 0 11px;padding:10px 12px}
    .ofp-strength-form-v592 .ofp-e1rm b{margin:3px 0}
    .ofp-strength-form-v592 textarea{min-height:72px;max-width:100%;box-sizing:border-box}
    .ofp-strength-form-v592>.btn{margin-top:7px}
    #sheet .ofp-root .ofp-hero{gap:10px;padding:2px 0 10px}
    #sheet .ofp-root .ofp-avatar{width:48px;height:48px;border-radius:15px;box-shadow:none;font-size:21px}
    #sheet .ofp-root .ofp-hero-actions{gap:7px}
    #sheet .ofp-root .ofp-hero-actions .btn{min-height:44px;padding:9px 10px;font-size:13px;border:1px solid var(--line)!important;background:var(--panel2)!important;color:var(--text)!important}
    #sheet .ofp-portal-card{display:flex;align-items:center;text-align:left;width:100%;gap:11px;padding:12px;border:1px solid var(--line);border-radius:16px;background:var(--panel2);color:var(--text);margin:0 0 11px;min-height:64px}
    #sheet .ofp-portal-card>span:nth-child(2){min-width:0;flex:1}
    #sheet .ofp-portal-card b,#sheet .ofp-portal-card small{display:block;overflow-wrap:anywhere}
    #sheet .ofp-portal-card b{font-size:14px}
    #sheet .ofp-portal-card small{font-size:11px;color:var(--muted);margin-top:4px}
    #sheet .ofp-portal-card>span:last-child{font-size:11px;font-weight:750;color:var(--text);flex:0 0 auto;white-space:nowrap}
    #sheet .ofp-portal-icon{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--panel);flex:0 0 36px}
    #sheet .ofp-portal-icon svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
    #sheet .ofp-profile-label{font-size:11px;font-weight:750;letter-spacing:1px;color:var(--muted);margin:16px 2px 7px}
    #sheet .ofp-root .ofp-facts>div,#sheet .ofp-root .ofp-sessions,#sheet .ofp-root .ofp-panel,#sheet .ofp-root .ofp-strength{background:var(--panel2)!important;border-color:var(--line)!important;color:var(--text)!important;border-radius:16px}
    #sheet .ofp-root .ofp-facts>div{padding:10px}#sheet .ofp-root .ofp-facts span{color:var(--muted);font-size:10px}
    #sheet .ofp-root .ofp-facts b{font-size:17px;font-variant-numeric:tabular-nums}
    #sheet .ofp-root .ofp-main-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    #sheet .ofp-root .ofp-main-actions .btn{font-size:13px;min-height:48px;padding:9px 5px}
    /* v734: one neutral progress action group; the full row is the tap target. */
    #sheet .ofp-root .ofp-record-actions{display:grid;grid-template-columns:minmax(0,1fr);gap:0;margin:6px 0 12px;border:1px solid var(--line);border-radius:16px;background:var(--panel2);overflow:hidden}
    #sheet .ofp-root .ofp-record-action{display:grid;grid-template-columns:38px minmax(0,1fr) 34px;gap:10px;align-items:center;text-align:left;width:100%;min-width:0;min-height:62px;padding:10px 12px;border:0;border-radius:0;background:transparent!important;color:var(--text)!important;box-shadow:none!important;cursor:pointer;-webkit-tap-highlight-color:transparent;font:inherit}
    #sheet .ofp-root .ofp-record-action+.ofp-record-action{border-top:1px solid var(--line)}
    #sheet .ofp-root .ofp-record-action:active{background:var(--panel)!important}
    #sheet .ofp-root .ofp-record-icon{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:11px;background:var(--panel);color:var(--text)}
    #sheet .ofp-root .ofp-record-icon svg{width:22px;height:22px}
    #sheet .ofp-root .ofp-record-copy{display:grid;gap:3px;min-width:0}
    #sheet .ofp-root .ofp-record-copy b{font-size:14px;font-weight:700;line-height:1.25;color:var(--text);white-space:normal;overflow-wrap:break-word}
    #sheet .ofp-root .ofp-record-copy small{font-size:12px;line-height:1.3;color:var(--muted);white-space:normal}
    #sheet .ofp-root .ofp-action-plus{display:block;width:34px;height:34px;padding:8px;box-sizing:border-box;justify-self:end;border-radius:10px;background:var(--action,var(--text));color:var(--action-text,var(--panel));flex-shrink:0}
    #sheet .ofp-root .ofp-record-action:focus-visible{outline:2px solid var(--text);outline-offset:-3px}
    @media(max-width:350px){#sheet .ofp-root .ofp-record-action{grid-template-columns:34px minmax(0,1fr) 30px;padding:9px;gap:8px}#sheet .ofp-root .ofp-record-icon{width:34px;height:34px}#sheet .ofp-root .ofp-action-plus{width:30px;height:30px;padding:7px}#sheet .ofp-root .ofp-record-copy small{font-size:11px}}
    #sheet .ofp-root #ofpMeasurePanel .ofp-empty .btn{margin-top:12px}
    #sheet .ofp-share-sheet .btn{min-height:48px}
    @media(max-width:350px){#sheet .ofp-root .ofp-hero-actions .btn{font-size:12px}#sheet .ofp-root .ofp-main-actions .btn{font-size:12px}}
    #sheet .ofp-root .ofp-hero{grid-template-columns:48px minmax(0,1fr);padding-bottom:8px}
    #sheet .ofp-root .ofp-hero-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:0 0 12px}
    #sheet .ofp-root .ofp-hero-actions .btn{width:100%;font-size:13px;min-height:44px}
    #sheet .ofp-root .ofp-hero-actions .ofp-preview-btn{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:7px;min-height:40px}
    .ofn-settings{display:grid;gap:12px;padding-bottom:12px;color:var(--text)}.ofn-settings h2,.ofn-settings h3,.ofn-settings p{margin:0}.ofn-settings h3{font-size:15px}.ofn-settings section,.ofn-status,.ofn-toggle{display:grid;gap:8px;padding:13px;border:1px solid var(--line);border-radius:14px;background:var(--panel2)}.ofn-settings small,.ofn-settings .muted{font-size:12px;color:var(--muted);line-height:1.45}.ofn-toggle{grid-template-columns:1fr auto;align-items:center}.ofn-toggle span{display:grid;gap:4px}.ofn-toggle input{width:22px;height:22px;accent-color:var(--text)}.ofn-settings #ofnSlots{display:grid;gap:8px}.ofn-slot{display:grid;grid-template-columns:70px minmax(0,1fr) 42px;gap:7px;align-items:center}.ofn-settings input:not([type=checkbox]),.ofn-settings select{min-width:0;width:100%;min-height:44px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--text);font:inherit}.ofn-slot .btn{min-height:44px;padding:6px}.ofn-preview{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--panel);font-size:14px;line-height:1.5}.ofn-settings .field{margin:0}.ofn-settings .btn{min-height:44px}
    .ofp-preview-btn svg{width:19px;height:19px;flex-shrink:0}.ofp-preview-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;width:100%;min-width:0;max-width:720px;margin-inline:auto;box-sizing:border-box;padding-inline:8px}.ofp-preview-wrap h2,.ofp-preview-wrap p{margin:0}.ofp-preview-frame{display:block;width:100%;height:min(68dvh,780px);min-height:340px;border:0;border-radius:16px;background:var(--bg);box-sizing:border-box;min-width:0;max-width:100%}
    html body #sheet .ofp-preview-wrap>.ofp-preview-back,html body #sheet .ofp-preview-wrap>.ofp-preview-frame{width:100%!important;max-width:100%!important;min-width:0;margin-inline:0!important;box-sizing:border-box;justify-self:stretch}
    html body #sheet .ofp-preview-wrap>.ofp-preview-back{min-height:44px;margin-block:0!important;border-radius:14px}
    html body #sheet .ofp-preview-wrap>#ofpPreviewStatus{min-width:0;overflow-wrap:anywhere;padding-inline:2px}
    #sheet .ofp-root .ofp-profile-label{margin:14px 2px 6px;font-size:10px}
    #sheet .ofp-root .ofp-panel{padding:13px;margin:9px 0}
    html body #sheet .ofp-root .ofp-panel .ofp-panel-head,html body #sheet .ofp-root .ofp-panel .ofp-panel-head>div,html body #sheet .ofp-root .ofp-panel .ofp-weight-side,html body #sheet .ofp-root .ofp-panel .ofp-change{background:transparent!important;box-shadow:none!important;border:0!important}
    html body #sheet .ofp-root .ofp-panel .ofp-panel-head{align-items:flex-start;gap:12px;padding:0!important;margin:0 0 8px;position:static!important}
    #sheet .ofp-root .ofp-weight-side{gap:7px;min-width:0}
    html body #sheet .ofp-root .ofp-panel .ofp-panel-value,html body #sheet .ofp-root .ofp-panel .ofp-panel-value small{background:transparent!important;background-image:none!important;box-shadow:none!important;border:0!important;padding:0!important}
    html body #sheet .ofp-root .ofp-panel .ofp-panel-value{color:var(--text)!important;font-variant-numeric:tabular-nums}
    html body #sheet .ofp-root .ofp-panel .ofp-panel-value small{color:var(--muted)!important}
    #sheet .ofp-root .ofp-nutrition-assigned{border:1px solid var(--line)!important;background:var(--panel2)!important;color:var(--text)!important;box-shadow:none!important}
    #sheet .ofp-root .ofp-nutrition-calories{display:flex;flex-wrap:wrap;align-items:baseline;gap:5px 8px;text-align:left;margin:12px 0 0}
    #sheet .ofp-root .ofp-nutrition-calories b{font-size:30px;font-weight:850;line-height:1.15;letter-spacing:-.7px;color:var(--text);font-variant-numeric:tabular-nums}
    #sheet .ofp-root .ofp-nutrition-calories span{font-size:12px;color:var(--muted)}
    #sheet .ofp-root .ofp-nutrition-calories small{flex:0 0 100%;font-size:11px;color:var(--muted)}
    #sheet .ofp-root .ofp-assigned-macros{gap:6px;margin-top:12px;text-align:left}
    html body #sheet .ofp-root .ofp-assigned-macros>span{background:var(--panel)!important;border:1px solid var(--line);border-radius:12px;padding:10px 8px}
    #sheet .ofp-root .ofp-assigned-macros>span:nth-child(1){border-top:3px solid #5277c3}
    #sheet .ofp-root .ofp-assigned-macros>span:nth-child(2){border-top:3px solid #cc954c}
    #sheet .ofp-root .ofp-assigned-macros>span:nth-child(3){border-top:3px solid #429a87}
    #sheet .ofp-root .ofp-assigned-macros b{font-size:16px;white-space:nowrap;font-variant-numeric:tabular-nums}
    html body #sheet .ofp-root .ofp-chart .ofp-point-pill{fill:var(--panel);stroke:var(--line)}
    html body #sheet .ofp-root .ofp-chart .ofp-point-value{fill:var(--text)!important}
    html body #sheet .ofp-root .ofp-chart .ofp-graph-point.on .ofp-point-pill,html body #sheet .ofp-root .ofp-chart .ofp-graph-point:focus .ofp-point-pill{fill:var(--action)!important;stroke:var(--action)!important}
    html body #sheet .ofp-root .ofp-chart .ofp-graph-point.on .ofp-point-value,html body #sheet .ofp-root .ofp-chart .ofp-graph-point:focus .ofp-point-value{fill:var(--action-text)!important}
    html body #sheet .ofp-root .ofp-chart .ofp-point-dot{fill:var(--accent-ink);stroke:var(--panel);stroke-width:2}
    html body #sheet .ofp-root .ofp-chart .ofp-graph-point.on .ofp-point-dot{fill:var(--panel);stroke:var(--accent-ink);stroke-width:3}
    html body #sheet .ofp-root .ofp-chart .ofp-x-label{fill:var(--muted)}
    #sheet .ofp-root .ofp-chart-canvas{padding:2px 0 4px;box-sizing:border-box}
    #sheet .ofp-root .ofp-chart-focus{padding:8px 0;border:0;background:transparent;border-radius:0;gap:6px;border-bottom:1px solid var(--line)}
    #sheet .ofp-root .ofp-chart-focus b{font-size:16px}#sheet .ofp-root .ofp-chart-focus-side{gap:3px}
    #sheet .ofp-root .ofp-chart-canvas{display:block;direction:ltr;width:100%;max-width:100%;overflow-x:auto;min-width:0}
    #sheet .ofp-root .ofp-chart-canvas svg{display:block;max-width:none!important;height:156px!important;flex-shrink:0}
    #sheet .ofp-root .ofp-point-scroll{display:flex;gap:6px;max-width:100%;overflow-x:auto}
    #sheet .ofp-root .ofp-point-chip{flex:0 0 102px;min-width:102px;padding:8px;border-radius:10px}
    #sheet .ofp-root .ofp-goal{background:var(--panel)!important;color:var(--muted)!important;border:1px solid var(--line)}
    #sheet .ofp-root .ofp-goal b{color:var(--text)!important}
    #sheet .ofp-root .ofp-empty{padding:13px;background:transparent;color:var(--muted);border-color:var(--line)}
    #sheet .ofp-root .ofp-empty b{font-size:14px;color:var(--text)}
    #sheet .ofp-root .ofp-strength{padding:12px}
    #sheet .ofp-root .ofp-strength-head b{font-size:14px;line-height:1.35;overflow-wrap:anywhere}
    #sheet .ofp-root .ofp-strength-head span{font-size:11px}
    #sheet .ofp-share-option{width:100%;min-height:58px;display:flex;align-items:center;gap:10px;text-align:left;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:10px}
    #sheet .ofp-share-option>span:nth-child(2){flex:1;min-width:0}
    #sheet .ofp-share-option b,#sheet .ofp-share-option small{display:block}
    #sheet .ofp-share-option small{color:var(--muted);font-size:11px;margin-top:3px}
    #sheet .ofp-share-symbol{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--panel);font-size:20px;flex-shrink:0}
    #sheet .ofp-share-manage summary{min-height:44px;display:flex;align-items:center;color:var(--muted);font-size:13px;font-weight:650;cursor:pointer}
    #sheet .ofp-share-manage .btn{margin-bottom:7px}
    /* Trainer table: weight, sets x reps, target effort in one compact cell. */
    .ofp-weekly-table{table-layout:fixed;width:100%}
    .ofp-weekly-table th,.ofp-weekly-table td{padding:10px 5px;vertical-align:middle;overflow-wrap:anywhere}
    .ofp-weekly-table th:nth-child(1){width:30%}
    .ofp-weekly-table th:nth-child(2){width:17%}
    .ofp-weekly-table th:nth-child(3){width:24%}
    .ofp-weekly-table th:nth-child(4){width:29%}
    .ofp-weekly-table small{min-width:0;max-width:none;margin-top:4px;font-size:10px;line-height:1.3}
    .ofp-weekly-percent{font-variant-numeric:tabular-nums}
    .ofp-weekly-range{font-size:12px;font-variant-numeric:tabular-nums}
    .ofp-weekly-plan strong{display:block;font-size:16px;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.4px}
    .ofp-weekly-plan span{display:block;margin-top:4px;font-size:11px;line-height:1.25;color:var(--muted,#8e8e93)}
    .ofp-weekly-plan small{font-size:10px;line-height:1.3}
    .ofp-weekly-no-load{color:var(--muted,#8e8e93);font-size:12px}
    @media(max-width:380px){.ofp-weekly-table th,.ofp-weekly-table td{padding:9px 4px}.ofp-weekly-table{font-size:12px}.ofp-weekly-plan strong{font-size:14px}.ofp-weekly-plan span{font-size:10px}}
  `;D.head.appendChild(entryStyle);

  function install(){
    W.offlineClientDetail=openDetail;W.offlineCustomStrengthSheet=customStrength;W.offlineEditClientSheet=editClient;W.offlineSaveClientEdit=saveClientEditV334;W.offlineMeasurementSheet=measurementSheet;W.offlineSaveMeasurement=saveMeasurement;W.offlineStrengthSheet=strengthSheet;W.offlineSaveStrength=saveStrength;W.offlineStrengthHistory=strengthHistory;
    try{offlineClientDetail=openDetail;offlineCustomStrengthSheet=customStrength;offlineEditClientSheet=editClient;offlineSaveClientEdit=saveClientEditV334;offlineMeasurementSheet=measurementSheet;offlineSaveMeasurement=saveMeasurement;offlineStrengthSheet=strengthSheet;offlineSaveStrength=saveStrength;offlineStrengthHistory=strengthHistory}catch(_){ }
  }
  install();
})();
