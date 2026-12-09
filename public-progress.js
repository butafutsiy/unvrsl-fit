'use strict';
(()=>{
  const W=window,D=document,root=D.getElementById('progressRoot');
  const MEASURES=[['chest','Грудь'],['waist','Талия'],['abdomen','Живот'],['hips','Ягодицы'],['thigh','Бедро'],['arm','Рука'],['calf','Икра']];
  const telegramView=new URLSearchParams(W.location.search).get('view')==='telegram',websiteView=new URLSearchParams(W.location.search).get('view')==='website',readOnly=telegramView||websiteView;
  let notifyEnabled=false,launch='',initData='',viewBusy=false,entrySaving=false,entryRequest=null;
  if(readOnly)D.documentElement.dataset.offlinePortal='true';
  let mealState=null,mealStorageKey='',data=null,measureKey='waist',chartId=0,nutritionGoalKey='maintain',nutritionDraft=null,nutritionSettingsOpen=false,personalNutrition=null,personalPreview=null,personalCalcGoal='maintain',api=null,shareHash='',entryMode='measurement',entryOpen=false,profileOpen=false,actorSource='client',flash='';
  const A=v=>Array.isArray(v)?v:[];
  const N=v=>{if(v===''||v==null)return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
  const E=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt=(v,d=1)=>{const n=N(v);return n==null?'—':n.toFixed(d).replace(/\.0$/,'').replace('.',',')};
  const day=v=>{const p=String(v||'').slice(0,10).split('-');return p.length===3?`${p[2]}.${p[1]}.${p[0]}`:String(v||'')};
  const shortDay=v=>{const p=String(v||'').slice(0,10).split('-');return p.length===3?`${p[2]}.${p[1]}`:String(v||'')};
  const today=()=>{const n=new Date(),local=new Date(n.getTime()-n.getTimezoneOffset()*60000);return local.toISOString().slice(0,10)};
  const age=v=>{if(!v)return null;const d=new Date(`${String(v).slice(0,10)}T12:00:00`);if(Number.isNaN(d.getTime()))return null;const now=new Date();let n=now.getFullYear()-d.getFullYear();if(now<new Date(now.getFullYear(),d.getMonth(),d.getDate()))n--;return n>=14&&n<=100?n:null};
  const sorted=(rows,key)=>A(rows).slice().sort((a,b)=>String(a?.[key]||'').localeCompare(String(b?.[key]||'')));
  const change=points=>points.length<2?null:+(points[points.length-1].value-points[0].value).toFixed(1);
  const signed=(value,unit)=>`${value>0?'+':''}${String(value).replace('.',',')} ${unit}`;
  const sourceKey=v=>v==='client'?'client':'trainer';
  const sourceName=v=>sourceKey(v)==='client'?'Клиент':'Тренер';
  const sourceBadge=v=>`<span class="pp-source ${sourceKey(v)}">${sourceName(v)}</span>`;
  const e1rm=(weight,reps)=>{const w=N(weight),r=N(reps);return w>0&&r>=1&&r<=30?+(r===1?w:w*(1+r/30)).toFixed(1):null};

  function chart(points,{color='#bf5af2',unit='',label='Динамика',detailed=false}={}){
    const clean=A(points).map(x=>({date:String(x.date||''),value:N(x.value),source:sourceKey(x.source),note:String(x.note||'')})).filter(x=>x.date&&x.value!=null).slice(-80);
    if(!clean.length)return'<div class="pp-empty">Пока нет данных для графика</div>';
    const w=360,h=detailed?166:150,px=detailed?24:18,top=detailed?28:18,bottom=18,vals=clean.map(x=>x.value),min0=Math.min(...vals),max0=Math.max(...vals),span=Math.max(1,max0-min0),min=min0-span*.12,max=max0+span*.12,range=max-min;
    const xy=clean.map((x,i)=>({x:clean.length===1?w/2:px+i*(w-px*2)/(clean.length-1),y:h-bottom-(x.value-min)/range*(h-top-bottom),...x}));
    const path=xy.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),area=`M ${xy[0].x.toFixed(1)} ${h-bottom} ${path.replace(/^M/,'L')} L ${xy[xy.length-1].x.toFixed(1)} ${h-bottom} Z`,index=++chartId,id=`pp-gradient-${index}`,graphId=`pp-chart-${index}`,lastIndex=xy.length-1;
    const dots=xy.map((p,i)=>`<circle class="${detailed?'pp-chart-dot ':''}${i===lastIndex?'is-selected':''}" data-pp-dot="${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${i===lastIndex?5:3.5}" fill="${color}" stroke="#17171a" stroke-width="2" vector-effect="non-scaling-stroke"${detailed?` role="button" tabindex="0" aria-label="${E(day(p.date))}, ${E(fmt(p.value))} ${E(unit)}" onclick="publicProgressChartPointV326('${graphId}',${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();publicProgressChartPointV326('${graphId}',${i})}"`:''}><title>${E(day(p.date))}: ${E(fmt(p.value))} ${E(unit)}</title></circle>`).join('');
    const valueLabels=detailed?xy.map((p,i)=>`<text class="pp-dot-value ${clean.length>6?'is-sparse ':''}${i===lastIndex?'is-selected':''}" data-pp-value="${i}" x="${p.x.toFixed(1)}" y="${Math.max(13,p.y-10).toFixed(1)}" text-anchor="middle">${E(fmt(p.value))}</text>`).join(''):'';
    const focus=detailed?`<div class="pp-chart-focus"><span>Выбранная запись</span><b data-pp-focus>${E(day(clean[lastIndex].date))} · ${E(fmt(clean[lastIndex].value))} ${E(unit)}</b></div>`:'';
    const history=detailed?`<div class="pp-point-scroll" aria-label="Вес по датам">${clean.map((p,i)=>{const text=`${day(p.date)} · ${fmt(p.value)} ${unit}`;return`<button type="button" class="pp-point-chip ${i===lastIndex?'on':''}" data-pp-chip="${i}" data-pp-label="${E(text)}" aria-pressed="${i===lastIndex?'true':'false'}" onclick="publicProgressChartPointV326('${graphId}',${i})"><b>${E(fmt(p.value))} ${E(unit)}</b><span>${E(day(p.date))}</span></button>`}).join('')}</div>`:'';
    return `<div id="${graphId}" class="pp-chart ${detailed?'pp-chart-detailed':''}" style="--pp-series:${E(color)}" role="${detailed?'group':'img'}" aria-label="${E(label)}">${focus}<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="${detailed?'xMidYMid meet':'none'}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><line x1="${px}" y1="${h-bottom}" x2="${w-px}" y2="${h-bottom}" stroke="#34343a"/><line x1="${px}" y1="${h/2}" x2="${w-px}" y2="${h/2}" stroke="#29292e" stroke-dasharray="4 5"/><path d="${area}" fill="url(#${id})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${valueLabels}${dots}</svg><div class="pp-axis"><span>${E(shortDay(clean[0].date))}</span><span>${clean.length===1?'Нужна ещё одна запись':E(shortDay(clean[lastIndex].date))}</span></div>${history}</div>`
  }

  const deltaText=(value,unit='кг')=>{const n=N(value);return n==null?'—':`${n>0?'+':n<0?'−':''}${fmt(Math.abs(n))} ${unit}`};
  const daysBetween=(from,to)=>{const a=Date.parse(`${String(from).slice(0,10)}T12:00:00Z`),b=Date.parse(`${String(to).slice(0,10)}T12:00:00Z`);return Number.isFinite(a)&&Number.isFinite(b)?Math.max(0,Math.round((b-a)/86400000)):null};
  function detailedWeightChart(points,target=null){
    const candidate=N(target),goal=candidate>=20&&candidate<=400?candidate:null;
    const clean=A(points).map(x=>({date:String(x.date||''),value:N(x.value),source:sourceKey(x.source),note:String(x.note||'')})).filter(x=>x.date&&x.value!=null).slice(-80);
    if(!clean.length)return'<div class="pp-empty">Пока нет данных для графика</div>';
    const index=++chartId,graphId=`pp-weight-${index}`,gradientId=`pp-weight-gradient-${index}`,count=clean.length,w=Math.max(360,84+Math.max(0,count-1)*82),h=224,L=45,R=18,T=39,B=37,vals=clean.map(x=>x.value),min0=Math.min(...vals),max0=Math.max(...vals),scaleMin=Math.min(min0,goal??min0),scaleMax=Math.max(max0,goal??max0),pad=Math.max(1,(scaleMax-scaleMin)*.16),min=Math.max(0,Math.floor((scaleMin-pad)*2)/2),max=Math.ceil((scaleMax+pad)*2)/2,range=Math.max(1,max-min),plotBottom=h-B;
    const xy=clean.map((p,i)=>({...p,x:count===1?w/2:L+i*(w-L-R)/(count-1),y:T+(max-p.value)/range*(plotBottom-T)}));
    const path=xy.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),area=`M ${xy[0].x.toFixed(1)} ${plotBottom} ${path.replace(/^M/,'L')} L ${xy.at(-1).x.toFixed(1)} ${plotBottom} Z`,ticks=[0,.333,.666,1].map(q=>+(max-range*q).toFixed(1)),first=clean[0];
    const meta=clean.map((p,i)=>{const prev=clean[i-1],prevDelta=prev?+(p.value-prev.value).toFixed(1):null,startDelta=+(p.value-first.value).toFixed(1),days=prev?daysBetween(prev.date,p.date):null;return{date:day(p.date),value:`${fmt(p.value)} кг`,prev:prev?deltaText(prevDelta):'Первая запись',start:deltaText(startDelta),days:days==null?'Старт':`${days} дн.`,source:p.source,note:p.note}}),selected=count-1,selectedMeta=meta[selected],average=vals.reduce((sum,x)=>sum+x,0)/count;
    const grid=ticks.map(v=>{const y=T+(max-v)/range*(plotBottom-T);return`<line class="pp-weight-grid" x1="${L}" y1="${y.toFixed(1)}" x2="${w-R}" y2="${y.toFixed(1)}"/><text class="pp-y-label" x="${L-7}" y="${(y+3).toFixed(1)}" text-anchor="end">${E(fmt(v))}</text>`}).join('');
    const markers=xy.map((p,i)=>{const label=`${fmt(p.value)} кг`,pillWidth=Math.max(48,label.length*6.7+14),pillY=Math.max(4,p.y-31);return`<g class="pp-weight-marker ${i===selected?'is-selected':''}" data-pp-marker="${i}" data-pp-x="${p.x.toFixed(1)}" role="button" tabindex="0" aria-label="${E(meta[i].date)}, вес ${E(label)}" onclick="publicProgressWeightPointV327('${graphId}',${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();publicProgressWeightPointV327('${graphId}',${i})}"><circle class="pp-marker-hit" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="22"/><line class="pp-marker-stem" x1="${p.x.toFixed(1)}" y1="${(pillY+21).toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${(p.y-5).toFixed(1)}"/><rect class="pp-marker-pill" x="${(p.x-pillWidth/2).toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillWidth.toFixed(1)}" height="21" rx="9"/><text class="pp-marker-value" x="${p.x.toFixed(1)}" y="${(pillY+14.5).toFixed(1)}" text-anchor="middle">${E(label)}</text><circle class="pp-marker-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5"/></g>`}).join('');
    const goalY=goal==null?null:T+(max-goal)/range*(plotBottom-T);
    const goalLabelY=goalY==null?0:Math.max(T+12,Math.min(plotBottom-6,Math.abs(xy.at(-1).y-goalY)<24?goalY+15:goalY-7));
    const goalLine=goal==null?'':`<g class="pp-weight-target" role="img" aria-label="Цель по весу: ${E(fmt(goal))} кг"><title>Цель: ${E(fmt(goal))} кг</title><line x1="${L}" x2="${w-R}" y1="${goalY.toFixed(1)}" y2="${goalY.toFixed(1)}" stroke="var(--warning,#ff9f0a)" stroke-width="2" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/><text class="pp-weight-target-label" x="${w-R-6}" y="${goalLabelY.toFixed(1)}" text-anchor="end">Цель ${E(fmt(goal))} кг</text></g>`;
    const dates=xy.map((p,i)=>`<text class="pp-x-label" x="${p.x.toFixed(1)}" y="${h-11}" text-anchor="middle">${E(shortDay(clean[i].date))}</text>`).join('');
    const chips=clean.map((p,i)=>`<button type="button" class="pp-point-chip ${i===selected?'on':''}" data-pp-chip="${i}" data-pp-date="${E(meta[i].date)}" data-pp-value="${E(meta[i].value)}" data-pp-prev="${E(meta[i].prev)}" data-pp-start="${E(meta[i].start)}" data-pp-days="${E(meta[i].days)}" data-pp-source="${E(meta[i].source)}" data-pp-note="${E(meta[i].note)}" aria-pressed="${i===selected?'true':'false'}" onclick="publicProgressWeightPointV327('${graphId}',${i})"><b>${E(meta[i].value)}</b><span>${E(meta[i].date)}</span><small>${sourceName(meta[i].source)}</small></button>`).join('');
    return `<div id="${graphId}" class="pp-chart pp-weight-detail" role="group" aria-label="Подробная динамика веса"><div class="pp-chart-focus"><div class="pp-focus-top"><div><span>Выбранная точка</span><b data-pp-focus-value>${E(selectedMeta.value)}</b></div><div class="pp-focus-side"><strong data-pp-focus-date>${E(selectedMeta.date)}</strong><span data-pp-focus-source class="pp-source ${E(selectedMeta.source)}">${E(sourceName(selectedMeta.source))}</span></div></div><div class="pp-focus-grid"><div><span>К прошлой</span><b data-pp-focus-prev>${E(selectedMeta.prev)}</b></div><div><span>От начала</span><b data-pp-focus-start>${E(selectedMeta.start)}</b></div><div><span>После прошлой</span><b data-pp-focus-days>${E(selectedMeta.days)}</b></div></div><p data-pp-focus-note class="pp-focus-note"${selectedMeta.note?'':' hidden'}>${E(selectedMeta.note)}</p></div><div class="pp-weight-stats"><div><span>Минимум</span><b>${E(fmt(min0))} кг</b></div><div><span>Максимум</span><b>${E(fmt(max0))} кг</b></div><div><span>Среднее</span><b>${E(fmt(average))} кг</b></div><div><span>Записей</span><b>${count}</b></div></div><div class="pp-chart-canvas" data-pp-canvas data-pp-scroll-end><svg class="pp-weight-svg" viewBox="0 0 ${w} ${h}" style="width:${w}px;min-width:${w}px" aria-label="График веса с ${count} точками"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bf5af2" stop-opacity=".28"/><stop offset="1" stop-color="#bf5af2" stop-opacity="0"/></linearGradient></defs><text class="pp-y-unit" x="4" y="14">кг</text>${grid}<path d="${area}" fill="url(#${gradientId})"/><path class="pp-weight-line" d="${path}"/>${goalLine}${markers}${dates}</svg></div><div class="pp-point-head"><span>Все точки</span><small>Нажми на вес или точку</small></div><div class="pp-point-scroll" data-pp-scroll-end aria-label="Все записи веса">${chips}</div></div>`
  }

  function weightPoints(){return sorted(data?.measurements,'date').map(x=>({date:x.date,value:N(x.weight),source:x.source,note:x.note})).filter(x=>x.value!=null&&x.value>0)}
  function measures(){return MEASURES.map(([key,name])=>({key,name,points:sorted(data?.measurements,'date').map(x=>({date:x.date,value:N(x.measurements?.[key]),source:x.source,note:x.note})).filter(x=>x.value!=null&&x.value>0)})).filter(x=>x.points.length)}
  function groups(){const map=new Map();A(data?.strengths).forEach(x=>{const key=String(x.key||x.name||'');if(!key)return;if(!map.has(key))map.set(key,{key,name:x.name||'Упражнение',rows:[]});map.get(key).rows.push(x)});return[...map.values()].sort((a,b)=>String(b.rows[b.rows.length-1]?.date||'').localeCompare(String(a.rows[a.rows.length-1]?.date||'')))}
  function graphE1rm(row){
    if(!row?.isDeload)return N(row?.e1rm);
    const weight=N(row.weight),reps=N(row.reps),effort=N(row.rpe)??(N(row.rir)!=null?10-N(row.rir):null);
    if(!(weight>0)||!Number.isInteger(reps)||reps<1||reps>30)return null;
    return +(weight*(1+(reps+(effort!=null&&effort>=4&&effort<=10?10-effort:0))/30)).toFixed(1);
  }
  function strengthSeries(rows){const list=sorted(rows,'date'),mode=list.some(x=>graphE1rm(x)>0)?'e1rm':list.some(x=>N(x.weight)>0)?'weight':'reps',label=mode==='e1rm'?'Расчётный 1ПМ':mode==='weight'?'Рабочий вес':'Повторения',unit=mode==='reps'?'повт.':'кг',points=list.map(x=>({date:x.date,value:mode==='e1rm'?graphE1rm(x):N(x[mode]),source:x.source,note:x.isDeload?['Разгрузка, только график',x.note].filter(Boolean).join(' · '):x.note})).filter(x=>x.value!=null);return{label,unit,points}}
  function strengthSummary(row){const out=[];if(N(row?.weight)!=null)out.push(`${fmt(row.weight)} кг`);if(N(row?.reps)!=null)out.push(`${fmt(row.reps,0)} повт.`);if(N(row?.rpe)!=null)out.push(`RPE ${fmt(row.rpe)}`);if(N(row?.rir)!=null)out.push(`RIR ${fmt(row.rir)}`);if(row?.isDeload)out.push('Разгрузка');if(N(row?.e1rm)!=null)out.push(`1ПМ ≈ ${fmt(row.e1rm)} кг`);return out.join(' · ')||'Нет данных'}
  const whole=value=>{const n=N(value);return n==null?'—':Math.round(n).toLocaleString('ru-RU')};
  const range=(values,unit='')=>Array.isArray(values)&&values.length===2?`${whole(values[0])}–${whole(values[1])}${unit}`:'—';

  function exerciseCatalog(){
    const values=[...A(data?.exerciseCatalog).map(x=>typeof x==='string'?x:x?.name),...A(data?.strengths).map(x=>x?.name)].map(x=>String(x||'').trim()).filter(Boolean);
    return W.UNVRSL_EXERCISE_PICKER_V331?.list(values)||[...new Map(values.map(x=>[x.toLocaleLowerCase('ru'),x])).values()].sort((a,b)=>a.localeCompare(b,'ru'))
  }
  function entryPanel(){
    const isMeasure=entryMode==='measurement',catalog=exerciseCatalog();
    const measureFields=MEASURES.map(([key,name])=>`<label><span>${E(name)}, см</span><input id="ppEntry${key}" type="number" inputmode="decimal" min="10" max="400" step="0.1" placeholder="—"></label>`).join('');
    const body=isMeasure?`<div class="pp-form-grid"><label><span>Дата</span><input id="ppEntryDate" type="date" value="${today()}"></label><label><span>Вес, кг</span><input id="ppEntryWeight" type="number" inputmode="decimal" min="20" max="400" step="0.1" placeholder="Например, 82,4"></label>${measureFields}</div><label class="pp-form-wide"><span>Заметка</span><textarea id="ppEntryNote" maxlength="500" rows="3" placeholder="Например, утром натощак"></textarea></label><button id="ppEntrySubmit" type="button" class="pp-primary" onclick="publicProgressSubmitV328('measurement')">Сохранить вес и замеры</button>`:`<div class="pp-form-grid"><label class="pp-form-wide"><span>Упражнение из базы</span><select id="ppEntryExercise"><option value="">Выбрать упражнение</option>${catalog.map(name=>`<option value="${E(name)}">${E(name)}</option>`).join('')}</select></label><label class="pp-form-wide"><span>Тренажёр или вариант</span><input id="ppEntryVariant" maxlength="80" placeholder="Например, Matrix или Technogym"></label><label><span>Дата</span><input id="ppEntryDate" type="date" value="${today()}"></label><label><span>Рабочий вес, кг</span><input id="ppEntryWeight" type="number" inputmode="decimal" min="0.1" max="999" step="0.1" placeholder="Например, 80" oninput="publicProgressE1rmV328()"></label><label><span>Повторения</span><input id="ppEntryReps" type="number" inputmode="numeric" min="1" max="30" step="1" placeholder="Например, 8" oninput="publicProgressE1rmV328()"></label><div class="pp-e1rm"><span>Расчётный 1ПМ</span><b id="ppEntryE1rm">—</b><small>Формула Эпли</small></div></div><label class="pp-form-wide"><span>Заметка</span><textarea id="ppEntryNote" maxlength="500" rows="3" placeholder="Техника, самочувствие, особенности тренажёра"></textarea></label>${catalog.length?'<button id="ppEntrySubmit" type="button" class="pp-primary" onclick="publicProgressSubmitV328(\'strength\')">Сохранить силовой показатель</button>':'<div class="pp-entry-unavailable">Список упражнений ещё не загрузился. Попроси тренера обновить личную ссылку.</div>'}`;
    return `<section id="publicEntryPanel" class="pp-panel pp-entry"><div class="pp-entry-head"><div><div class="pp-kicker">ЗАПИСАТЬ ПРОГРЕСС</div><h2>Новая запись</h2><p>Запись добавит ${sourceBadge(actorSource)}</p></div><button type="button" class="pp-close" onclick="publicProgressCloseEntryV333()" aria-label="Закрыть">×</button></div>${flash?`<div class="pp-flash">${E(flash)}</div>`:''}<div class="pp-entry-tabs"><button type="button" class="${isMeasure?'on':''}" onclick="publicProgressEntryModeV328('measurement')">Вес и обхваты</button><button type="button" class="${!isMeasure?'on':''}" onclick="publicProgressEntryModeV328('strength')">Силовой показатель</button></div><div class="pp-form">${body}</div><p class="pp-entry-hint">В истории будет видно, кто добавил запись – клиент или тренер.</p></section>`
  }
  function profilePanel(){
    if(!profileOpen)return'';const c=data?.client||{},sex=['female','male','other'].includes(c.sex)?c.sex:'other',selected=value=>sex===value?' selected':'';
    return `<section id="publicProfilePanel" class="pp-panel pp-profile-edit"><div class="pp-entry-head"><div><div class="pp-kicker">ПРОФИЛЬ</div><h2>Редактировать данные</h2><p>Оплаченные занятия и заметка тренера здесь не меняются</p></div><button type="button" class="pp-close" onclick="publicProgressProfileV333(false)" aria-label="Закрыть">×</button></div><div class="pp-form pp-form-grid"><label class="pp-form-wide"><span>Имя</span><input id="ppProfileName" maxlength="100" value="${E(c.name||'')}" autocomplete="name"></label><label><span>Пол</span><select id="ppProfileSex"><option value="female"${selected('female')}>Женский</option><option value="male"${selected('male')}>Мужской</option><option value="other"${selected('other')}>Другой</option></select></label><label><span>Рост, см</span><input id="ppProfileHeight" type="number" inputmode="decimal" min="100" max="250" step="0.5" value="${E(c.height??'')}"></label><label><span>Цель по весу, кг</span><input id="ppProfileTargetWeight" type="number" inputmode="decimal" min="20" max="400" step="0.1" value="${E(c.targetWeight??'')}" placeholder="Не задана"></label><label><span>Дата рождения</span><input id="ppProfileBirth" type="date" value="${E(String(c.birthDate||'').slice(0,10))}"></label></div><button id="ppProfileSave" type="button" class="pp-primary" onclick="publicProgressSaveProfileV334()">Сохранить данные</button></section>`
  }
  function actionPanel(){return `<div class="pp-record-label">ОТСЛЕЖИВАНИЕ ПРОГРЕССА</div><div class="pp-main-actions pp-record-actions"><button type="button" class="pp-action-primary pp-record-action" onclick="publicProgressOpenEntryV333('measurement')"><span class="pp-record-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v4m4-4v3m4-3v4m4-4v3"/></svg></span><span class="pp-record-copy"><b>Добавить замеры</b><small>Вес и обхваты тела</small></span><svg class="pp-record-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="pp-action-secondary pp-record-action" onclick="publicProgressOpenEntryV333('strength')"><span class="pp-record-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="4" height="12" rx="1"/><rect x="17" y="6" width="4" height="12" rx="1"/><path d="M7 12h10M1 12h2m18 0h2"/></svg></span><span class="pp-record-copy"><b>Добавить силовой показатель</b><small>Упражнение, вес, повторения</small></span><svg class="pp-record-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>`}
  function measurementJournal(){
    const rows=sorted(data?.measurements,'date').reverse();if(!rows.length)return'';
    return `<details class="pp-journal"><summary><span>История записей</span><small>${rows.length}</small></summary><div class="pp-journal-list">${rows.map(row=>{const values=[];if(N(row.weight)>0)values.push(`Вес ${fmt(row.weight)} кг`);MEASURES.forEach(([key,name])=>{if(N(row.measurements?.[key])>0)values.push(`${name} ${fmt(row.measurements[key])} см`)});const canDelete=!readOnly&&(actorSource==='trainer'||sourceKey(row.source)==='client');return`<article><div class="pp-journal-head"><b>${E(day(row.date))}</b><div class="pp-journal-tools">${sourceBadge(row.source)}${canDelete&&row.id?`<button type="button" class="pp-delete" onclick="publicProgressDeleteMeasurementV334('${E(row.id)}')">Удалить</button>`:''}</div></div><p>${E(values.join(' · '))}</p>${row.note?`<blockquote>${E(row.note)}</blockquote>`:''}</article>`}).join('')}</div></details>`
  }

  function activeNutrition(){return personalNutrition?.result?{...personalNutrition.result,bmr:personalNutrition.result.bmr.value,formula:personalNutrition.result.bmr.formula,activityFactor:personalNutrition.result.activity.factor,updatedAt:personalNutrition.updatedAt}:data?.nutrition}
  function mealContext(){
    if(!data||!shareHash)return;
    const key='unvrsl-meals-share-v1:'+shareHash;
    if(mealStorageKey!==key){mealStorageKey=key;let saved=null;try{saved=JSON.parse(W.localStorage.getItem(key)||'null')}catch(_){}
      mealState={accountOwnerId:'share:'+shareHash,mealNutritionV1:saved?.version===1&&saved.days&&saved.preferences?saved:null};
      personalNutrition=null;try{const own=JSON.parse(W.localStorage.getItem(key+':calculation')||'null');if(own?.result?.goals&&own.result.inputs&&own.result.bmr&&own.result.activity)personalNutrition=own}catch(_){}const savedKey=mealState.mealNutritionV1?.protocol,assigned=assignedGoalKey();nutritionGoalKey=['cut','maintain','gain'].includes(savedKey)?savedKey:['cut','maintain','gain'].includes(assigned)?assigned:'maintain';nutritionDraft=null;
    }
    if(!personalNutrition&&!mealState.mealNutritionV1?.protocol&&assignedGoalKey())nutritionGoalKey=assignedGoalKey();
    mealState.nutritionPlannerV311=activeNutrition()?.goals?{result:{goals:activeNutrition().goals}}:null;
    W.UNVRSLMealContext={getState:()=>mealState,save:()=>{try{W.localStorage.setItem(mealStorageKey,JSON.stringify(mealState.mealNutritionV1));const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel();return true}catch(_){return false}},onProtocolChange:key=>{nutritionGoalKey=key;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel()},calculator:()=>{W.closeModal();W.publicNutritionCalculatorV698()}};
    W.modal=html=>{W.closeModal();const layer=D.createElement('div');layer.id='mpPublicModal';layer.className='mp-public-modal';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-labelledby','mpPublicTitle');layer.innerHTML=`<div class="mp-public-dialog"><header><h2 id="mpPublicTitle">Питание</h2><button type="button" aria-label="Закрыть питание" onclick="closeModal()">✕</button></header><div id="sheet" class="mp-public-sheet">${html}</div></div>`;D.body.append(layer);D.body.classList.add('mp-public-open');layer.addEventListener('click',e=>{if(e.target===layer)W.closeModal()});};
    W.closeModal=()=>{D.getElementById('mpPublicModal')?.remove();D.body.classList.remove('mp-public-open')};
    W.refreshModalHeader=()=>{const title=D.getElementById('mpPublicTitle'),source=D.querySelector('#mealPlannerRoot .mp-title-source');if(title&&source)title.textContent=source.textContent;};
    W.toast=message=>{const el=D.createElement('div');el.className='pp-meal-toast';el.setAttribute('role','alert');el.textContent=message;D.body.append(el);setTimeout(()=>el.remove(),4000)};
  }
  W.publicProgressMealMenuV480=()=>{try{mealContext();if(!mealState?.nutritionPlannerV311?.result)throw Error('Сначала рассчитай КБЖУ');if(mealState.mealNutritionV1?.protocol!=='manual')W.UNVRSLMealUI.selectProtocol(nutritionGoalKey,mealState.nutritionPlannerV311.result);W.openMealPlanner();}catch(error){W.toast?.(error.message)}};
  D.addEventListener('keydown',e=>{if(e.key==='Escape'&&D.getElementById('mpPublicModal'))W.closeModal()});
  const NUTRITION_GOALS=[['cut','Сушка'],['maintain','Поддержание'],['gain','Набор']];
  function assignedGoalKey(){const n=data?.nutrition,key=n?.selectedGoal||data?.nutritionGoal;return NUTRITION_GOALS.some(([k])=>k===key)&&n?.goals?.[key]?key:null}
  function dailyTarget(goal){
    if(!['calories','protein','fat'].every(key=>Array.isArray(goal?.[key])&&goal[key].length===2&&goal[key].every(v=>N(v)!=null)))return null;
    const midpoint=(goal.calories[0]+goal.calories[1])/2,p=Math.round((goal.protein[0]+goal.protein[1])/2),f=Math.round((goal.fat[0]+goal.fat[1])/2),c=Math.max(0,Math.round((midpoint-p*4-f*9)/4));return{k:p*4+f*9+c*4,p,f,c}
  }
  function nutritionMacros(target){return `<div class="pp-assigned-macros"><span><small>Белки</small><b>${E(whole(target.p))} г</b></span><span><small>Жиры</small><b>${E(whole(target.f))} г</b></span><span><small>Углеводы</small><b>${E(whole(target.c))} г</b></span></div>`}
  function nutritionSummary(goal,title,label,stale=false,target=dailyTarget(goal)){
    if(!target)return'';
    return `<div class="pp-nutrition-summary"><div class="pp-record-label">${E(label)}</div><h2>${E(title)}</h2><p class="pp-nutrition-status">${stale?'Данные изменились · уточни расчёт с тренером':'КБЖУ · сохранено'}</p><div class="pp-assigned-calories"><b>${E(whole(target.k))}</b><span>ккал / день</span></div><p class="pp-nutrition-status">Диапазон ${E(range(goal.calories))} ккал</p>${nutritionMacros(target)}</div>`
  }
  function nutritionPanel(){
    const assigned=assignedGoalKey(),assignedData=data?.nutrition,assignedTitle=NUTRITION_GOALS.find(([k])=>k===assigned)?.[1],n=activeNutrition(),available=NUTRITION_GOALS.filter(([k])=>n?.goals?.[k]);
    if(available.length&&!available.some(([k])=>k===nutritionGoalKey))nutritionGoalKey=assigned||available[0][0];if(nutritionDraft&&!available.some(([k])=>k===nutritionDraft))nutritionDraft=null;
    const previewKey=nutritionDraft||nutritionGoalKey,personalGoal=n?.goals?.[previewKey],personalTitle=NUTRITION_GOALS.find(([k])=>k===previewKey)?.[1]||'Цель',localProtocol=mealState?.mealNutritionV1?.protocol,localTarget=mealState?.mealNutritionV1?.target,manual=!nutritionDraft&&localProtocol==='manual'&&localTarget;
    const personalSaved=!!personalNutrition||!!localProtocol,showOwn=personalSaved&&!nutritionDraft&&(manual||!!personalNutrition||localProtocol!==assigned),ownGoal=manual?{calories:[localTarget.k,localTarget.k]}:personalGoal,ownTarget=manual?localTarget:dailyTarget(personalGoal);
    const trainerSummary=assigned?nutritionSummary(assignedData.goals[assigned],assignedTitle,'ПИТАНИЕ · ЦЕЛЬ ТРЕНЕРА',assignedData.stale===true):`<div class="pp-record-label">ПИТАНИЕ</div><h2>КБЖУ</h2><p class="pp-nutrition-status">Тренер пока не назначил цель</p>`;
    return `<section id="publicNutritionPanel" class="pp-panel pp-nutrition pp-nutrition-unified">${trainerSummary}${showOwn?nutritionSummary(ownGoal,manual?'Свои КБЖУ':personalTitle,'МОЯ ЦЕЛЬ',false,ownTarget):''}<div class="pp-nutrition-buttons"><button type="button" class="pp-nutrition-recalc" onclick="publicNutritionSettingsV699()">${nutritionSettingsOpen?'Свернуть настройки':'Настроить КБЖУ'} <span>${nutritionSettingsOpen?'−':'›'}</span></button>${available.length?'<button type="button" class="pp-nutrition-recalc" onclick="publicProgressMealMenuV480()">Меню и дневник питания <span>›</span></button>':''}</div>${nutritionSettingsOpen?`<div class="pp-personal-goal"><b>Моя цель питания</b>${available.length?`<div class="mp-protocol-options">${available.map(([key,title])=>`<button type="button" aria-pressed="${!manual&&previewKey===key}" onclick="publicProgressNutritionGoalV325('${key}')">${E(title)}</button>`).join('')}</div>${personalGoal&&dailyTarget(personalGoal)?`<div class="pp-assigned-calories"><b>${E(whole(dailyTarget(personalGoal).k))}</b><span>ккал / день</span></div>${nutritionMacros(dailyTarget(personalGoal))}`:''}<button type="button" class="pp-primary pp-goal-save" onclick="publicProgressSaveNutritionV697()">Сохранить цель: ${E(personalTitle)}</button>`:''}<button type="button" class="pp-nutrition-recalc" onclick="publicNutritionCalculatorV698()">Рассчитать КБЖУ самостоятельно <span>›</span></button><small role="status">${nutritionDraft?'Предпросмотр · сохрани, чтобы применить к дневнику':'Личная цель сохраняется на этом устройстве. Назначение тренера не изменяется.'}</small></div>`:''}</section>`
  }
  W.publicNutritionSettingsV699=function(){nutritionSettingsOpen=!nutritionSettingsOpen;if(!nutritionSettingsOpen)nutritionDraft=null;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel()};
  function weightPanel(){const points=weightPoints(),last=points[points.length-1],delta=change(points),target=(()=>{const v=N(data?.client?.targetWeight);return v>=20&&v<=400?v:null})(),gap=last&&target!=null?+(target-last.value).toFixed(1):null;return `<section class="pp-panel"><div class="pp-head"><div><div class="pp-kicker">ВЕС</div><div class="pp-value">${last?`${fmt(last.value)} <small>кг</small>`:'Нет записей'}</div></div><div class="pp-weight-side">${target!=null?`<div class="pp-weight-goal"><span>Цель</span><b>${fmt(target)} кг</b><small>${gap===0?'Достигнута':`${fmt(Math.abs(gap))} кг ${gap>0?'набрать':'снизить'}`}</small></div>`:''}${delta==null?'':`<div class="pp-change">${E(deltaText(delta))}<small>за период</small></div>`}</div></div>${detailedWeightChart(points,target)}</section>`}
  function measurePanel(){
    const list=measures();if(!list.length)return`<section class="pp-panel"><div class="pp-kicker">ЗАМЕРЫ</div><div class="pp-empty">Обхватов пока нет</div>${measurementJournal()}</section>`;
    if(!list.some(x=>x.key===measureKey))measureKey=list[0].key;const current=list.find(x=>x.key===measureKey)||list[0],last=current.points[current.points.length-1],delta=change(current.points);
    return `<section id="publicMeasurePanel" class="pp-panel"><div class="pp-head"><div><div class="pp-kicker">ЗАМЕРЫ</div><div class="pp-value">${fmt(last.value)} <small>см</small></div></div>${delta==null?'':`<div class="pp-change">${E(signed(delta,'см'))}<small>за период</small></div>`}</div><div class="pp-tabs">${list.map(x=>`<button class="${x.key===current.key?'on':''}" onclick="publicProgressMetricV321('${E(x.key)}')">${E(x.name)}</button>`).join('')}</div>${chart(current.points,{color:'#64d2ff',unit:'см',label:`Динамика: ${current.name}`})}${measurementJournal()}</section>`
  }
  function strengthCards(){const list=groups();if(!list.length)return'<div class="pp-panel pp-empty">Силовых показателей пока нет</div>';return `<div class="pp-strength-grid">${list.map(group=>{const rows=sorted(group.rows,'date'),latest=rows[rows.length-1],series=strengthSeries(rows),delta=change(series.points),history=rows.slice().reverse();return `<article class="pp-strength"><div class="pp-strength-head"><h3>${E(group.name)}</h3>${sourceBadge(latest?.source)}</div><div class="pp-meta">${E(strengthSummary(latest))} · ${E(day(latest?.date))}</div><div class="pp-strength-label"><span>${E(series.label)}</span>${delta==null?'':`<b>${E(signed(delta,series.unit))}</b>`}</div>${chart(series.points,{color:'#30d158',unit:series.unit,label:`${group.name}: ${series.label}`})}<details class="pp-journal"><summary><span>Все записи</span><small>${history.length}</small></summary><div class="pp-journal-list">${history.map(row=>`<article><div class="pp-journal-head"><b>${E(day(row.date))}</b>${sourceBadge(row.source)}</div><p>${E(strengthSummary(row))}</p>${row.note?`<blockquote>${E(row.note)}</blockquote>`:''}</article>`).join('')}</div></details></article>`}).join('')}</div>`}

  W.publicProgressStrengthRowsV660=()=>data?A(data.strengths):null;
  function nutritionShortcut(){
    const n=activeNutrition(),goal=n?.goals?.[nutritionGoalKey],title=NUTRITION_GOALS.find(([key])=>key===nutritionGoalKey)?.[1];
    return `<button type="button" class="pp-nutrition-shortcut" onclick="publicNutritionShortcutV698()"><span class="pp-nutrition-shortcut-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2"/></svg></span><span><b>Настроить КБЖУ</b><small>${goal?E(title+' · '+range(goal.calories)+' ккал'):'Рассчитать питание и выбрать цель'}</small></span><span aria-hidden="true">›</span></button>`
  }
  W.publicNutritionShortcutV698=()=>{if(!activeNutrition()?.goals)return W.publicNutritionCalculatorV698();D.querySelector('#publicNutritionPanel .pp-personal-goal')?.scrollIntoView?.({block:'start',behavior:'smooth'})};
  W.publicNutritionCalculatorV698=function(){
    try{mealContext();const core=W.unvrslNutritionPlannerV311;if(!core||!W.modal)throw Error('Калькулятор ещё загружается');const c=data?.client||{},weights=weightPoints(),saved=personalNutrition?.result?.inputs||{};
      const inputs={sex:['male','female'].includes(c.sex)?c.sex:saved.sex||'',age:c.age??age(c.birthDate)??saved.age??'',height:N(c.height)??saved.height??'',weight:weights[weights.length-1]?.value??saved.weight??'',overweight:saved.overweight===true,steps:saved.steps??8000,strengthSessions:saved.strengthSessions??3,workType:saved.workType||'sedentary',dailyActivity:saved.dailyActivity||'moderate',trainingIntensity:saved.trainingIntensity||'moderate',cardioSessions:saved.cardioSessions??0,cardioMinutes:saved.cardioMinutes??30,activityFactor:saved.activityFactor??''};
      personalPreview=null;personalCalcGoal=['cut','maintain','gain'].includes(nutritionGoalKey)?nutritionGoalKey:'maintain';core.ensureStyle();W.modal(core.formHtml(inputs,null,{offline:true,goal:personalCalcGoal,name:'Мои КБЖУ'}));W.offlineNutritionRefreshV322(false);
    }catch(error){W.toast?.(error.message)}
  };
  W.offlineNutritionRefreshV322=function(dirty=false){
    const core=W.unvrslNutritionPlannerV311,select=D.getElementById('np311Factor');if(!core||!select)return;const inputs=core.readInputs(),auto=core.recommendedActivityFactor(inputs),option=select.querySelector('option[value=""]');if(option)option.textContent='Авто – ×'+String(auto.factor).replace('.',',');const hint=D.getElementById('np311FactorHint');if(hint)hint.textContent=select.value?'Выбран вручную: ×'+select.value:'Авто: ×'+auto.factor+'. '+auto.reason;const duration=D.getElementById('np600CardioDuration');if(duration)duration.hidden=!(Number(inputs.cardioSessions)>0);
    if(dirty){personalPreview=null;const out=D.getElementById('np311Result');if(out)out.innerHTML='<div class="np311-empty">Параметры изменились. Рассчитай заново.</div>';}
    const save=D.getElementById('np612Save');if(save){save.disabled=!personalPreview;save.textContent='Сохранить цель: '+NUTRITION_GOALS.find(([k])=>k===personalCalcGoal)[1]}
  };
  W.offlineNutritionPreviewV697=function(){const core=W.unvrslNutritionPlannerV311,out=D.getElementById('np311Result');if(!out)return;try{personalPreview=core.calculate(core.readInputs());out.innerHTML=core.resultHtml(personalPreview,{offline:true,goal:personalCalcGoal});W.offlineNutritionRefreshV322();out.scrollIntoView?.({block:'start',behavior:'smooth'})}catch(error){personalPreview=null;out.innerHTML='<div class="np311-empty">'+E(error.message)+'</div>';W.offlineNutritionRefreshV322()}};
  W.offlineNutritionGoalV612=function(key){if(!personalPreview||!personalPreview.goals[key])return;personalCalcGoal=key;const out=D.getElementById('np311Result');if(out)out.innerHTML=W.unvrslNutritionPlannerV311.resultHtml(personalPreview,{offline:true,goal:key});W.offlineNutritionRefreshV322()};
  W.offlineNutritionCalculateV322=function(){if(!personalPreview||!mealState)return;const previous=personalNutrition,record={result:personalPreview,updatedAt:new Date().toISOString()};try{if(!W.UNVRSLMealUI?.selectProtocol)throw Error('Дневник ещё загружается');personalNutrition=record;W.localStorage.setItem(mealStorageKey+':calculation',JSON.stringify(record));mealContext();W.UNVRSLMealUI.selectProtocol(personalCalcGoal,mealState.nutritionPlannerV311.result);nutritionGoalKey=personalCalcGoal;nutritionDraft=null;W.closeModal();render();W.toast?.('Личная цель и КБЖУ сохранены')}catch(error){personalNutrition=previous;try{if(previous)W.localStorage.setItem(mealStorageKey+':calculation',JSON.stringify(previous));else W.localStorage.removeItem(mealStorageKey+':calculation')}catch(_){}mealContext();W.toast?.(error.message)}};
  function render(updatedAt){
    const client=data?.client||{},name=client.name||'Клиент',weights=weightPoints(),lastWeight=weights[weights.length-1]?.value,clientAge=client.age??age(client.birthDate),initial=String(name).trim().charAt(0).toUpperCase()||'К';
    mealContext();
    D.title=`Прогресс ${name} · UNVRSL FIT`;
    root.innerHTML=`<header class="pp-client-hero"><div class="pp-avatar">${W.UNVRSLClientAvatars?.glyph(client.avatarKey,name)||E(initial)}</div><div class="pp-client-name"><div class="pp-eyebrow">ПРОГРЕСС КЛИЕНТА</div><h1>${E(name)}</h1><p>Обновлено ${E(day(updatedAt||data?.generatedAt))}</p></div>${readOnly?'':'<button type="button" class="pp-edit" onclick="publicProgressProfileV333(true)">Изменить</button>'}</header><div class="pp-facts"><div class="pp-fact"><span>Рост</span><b>${N(client.height)>0?`${fmt(client.height)} см`:'—'}</b></div><div class="pp-fact"><span>Вес</span><b>${lastWeight?`${fmt(lastWeight)} кг`:'—'}</b></div><div class="pp-fact"><span>Возраст</span><b>${clientAge==null?'—':`${clientAge} лет`}</b></div></div>${websiteView?'':actionPanel()+(readOnly?'':profilePanel())+(entryOpen?entryPanel():'')}<div class="pp-record-label">ПРОГРЕСС И ПИТАНИЕ</div>${nutritionPanel()}${weightPanel()}${measurePanel()}<div class="pp-section-head"><div class="pp-record-label">СИЛОВЫЕ</div><h2>Выбранные упражнения</h2></div>${strengthCards()}${readOnly?viewControls():''}<footer class="pp-footer">Личный кабинет · у каждой записи указан автор.</footer>`;
    requestAnimationFrame(()=>root.querySelectorAll('[data-pp-scroll-end]').forEach(x=>{x.scrollLeft=x.scrollWidth}))
  }
  function fail(message,invalid=false){
    W.__unvrslProgressFinish?.();
    const missing=invalid||!message;
    const title=missing?'Прогресс не найден':'Не удалось загрузить прогресс';
    const detail=message||(missing?'Ссылка неверна, устарела или была обновлена тренером.':'Не удалось получить данные. Проверь интернет и повтори попытку.');
    root.innerHTML=`<div class="pp-error" role="alert"><b>${E(title)}</b><span>${E(detail)}</span><button type="button" class="pp-retry" onclick="window.location.reload()">Повторить</button></div>`;
  }
  // Supabase can hang while restoring an old session in iOS WebKit.
  // A shared client link is also available to an anonymous caller; do not
  // block it indefinitely on a stale local session or stalled network RPC.
  function bounded(promise,ms=9000){
    let timer;
    return Promise.race([
      Promise.resolve(promise),
      new Promise((_,reject)=>{timer=W.setTimeout(()=>reject(new Error('Превышено время ожидания загрузки')),ms)})
    ]).finally(()=>W.clearTimeout(timer));
  }
  async function hash(token){const bytes=new TextEncoder().encode(token),out=await crypto.subtle.digest('SHA-256',bytes);return[...new Uint8Array(out)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  W.publicProgressMetricV321=function(key){measureKey=String(key||'');const panel=D.getElementById('publicMeasurePanel');if(panel)panel.outerHTML=measurePanel()};
  W.publicProgressNutritionGoalV325=function(key){if(!NUTRITION_GOALS.some(([value])=>value===key)||!activeNutrition()?.goals?.[key])return;nutritionDraft=key;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel();};
  W.publicProgressSaveNutritionV697=function(){const key=nutritionDraft||nutritionGoalKey;try{mealContext();if(!mealState||!W.UNVRSLMealUI?.selectProtocol)throw Error('Дневник ещё загружается');W.UNVRSLMealUI.selectProtocol(key,mealState.nutritionPlannerV311.result);nutritionGoalKey=key;nutritionDraft=null;nutritionSettingsOpen=false;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel();W.toast?.('Личная цель и КБЖУ сохранены');}catch(error){W.toast?.(error.message);}};

  W.publicProgressEntryModeV328=function(mode){if(entrySaving)return;entryMode=mode==='strength'?'strength':'measurement';flash='';const panel=D.getElementById('publicEntryPanel');if(panel)panel.outerHTML=entryPanel()};
  W.publicProgressOpenEntryV333=function(mode){if(websiteView||entrySaving)return;entryMode=mode==='strength'?'strength':'measurement';entryOpen=true;profileOpen=false;flash='';render();requestAnimationFrame(()=>D.getElementById('publicEntryPanel')?.scrollIntoView?.({block:'start',behavior:'smooth'}))};
  W.publicProgressCloseEntryV333=function(){if(entrySaving)return;entryOpen=false;flash='';render()};
  W.publicProgressProfileV333=function(open){profileOpen=!!open;entryOpen=false;flash='';render();if(profileOpen)requestAnimationFrame(()=>D.getElementById('publicProfilePanel')?.scrollIntoView?.({block:'start',behavior:'smooth'}))};
  W.publicProgressSaveProfileV334=async function(){
    if(readOnly)return;
    const button=D.getElementById('ppProfileSave'),value=id=>String(D.getElementById(id)?.value||'').trim();try{
      if(!api||!shareHash)throw new Error('Сервис записи ещё загружается');const payload={name:value('ppProfileName'),sex:value('ppProfileSex'),height:value('ppProfileHeight'),birthDate:value('ppProfileBirth'),targetWeight:value('ppProfileTargetWeight')};if(!payload.name)throw new Error('Укажи имя');
      if(button){button.disabled=true;button.textContent='Сохраняю…'}const result=await api.rpc('update_offline_progress_profile_v334',{p_token_hash:shareHash,p_payload:payload});if(result.error)throw result.error;if(!result.data?.data)throw new Error('Не удалось обновить профиль');data=result.data.data;actorSource=sourceKey(result.data.viewer_source);profileOpen=false;render(result.data.updated_at)
    }catch(error){if(button){button.disabled=false;button.textContent='Сохранить данные'}const message=String(error?.message||'Не удалось сохранить данные').replace(/^.*?:\s*/,'');W.alert?W.alert(message):alert(message)}
  };
  W.publicProgressSaveProfileV333=W.publicProgressSaveProfileV334;
  W.publicProgressDeleteMeasurementV334=async function(entryId){
    if(readOnly)return;
    if(!entryId||!api||!shareHash)return;if(!W.confirm('Удалить запись?\n\nВес, обхваты и заметка этой даты будут удалены.'))return;
    try{const result=await api.rpc('delete_offline_progress_measurement_v334',{p_token_hash:shareHash,p_entry_id:entryId});if(result.error)throw result.error;if(!result.data?.data)throw new Error('Не удалось удалить запись');data=result.data.data;actorSource=sourceKey(result.data.viewer_source);render(result.data.updated_at)}catch(error){const message=String(error?.message||'Не удалось удалить запись').replace(/^.*?:\s*/,'');W.alert?W.alert(message):alert(message)}
  };
  W.publicProgressE1rmV328=function(){const value=e1rm(D.getElementById('ppEntryWeight')?.value,D.getElementById('ppEntryReps')?.value),out=D.getElementById('ppEntryE1rm');if(out)out.textContent=value==null?'—':`≈ ${fmt(value)} кг`};
  W.publicProgressSubmitV328=async function(kind){
    if(websiteView||entrySaving||viewBusy||!data)return;entrySaving=true;
    const button=D.getElementById('ppEntrySubmit');try{
      if((!telegramView&&!api)||!shareHash)throw new Error('Сервис записи ещё загружается');
      const value=id=>String(D.getElementById(id)?.value||'').trim(),date=value('ppEntryDate')||today(),note=value('ppEntryNote');let payload;
      if(kind==='measurement'){
        const measurements={};MEASURES.forEach(([key])=>{const raw=value(`ppEntry${key}`);if(raw)measurements[key]=raw});
        payload={date,weight:value('ppEntryWeight'),measurements,note};if(!payload.weight&&!Object.keys(measurements).length)throw new Error('Добавь вес или хотя бы один обхват')
      }else{
        const base=value('ppEntryExercise'),variant=value('ppEntryVariant'),match=exerciseCatalog().find(name=>name.toLocaleLowerCase('ru')===base.toLocaleLowerCase('ru'));
        if(!match)throw new Error('Выбери упражнение из списка');payload={date,exerciseName:variant?`${match} · ${variant}`:match,weight:value('ppEntryWeight'),reps:value('ppEntryReps'),note};if(e1rm(payload.weight,payload.reps)==null)throw new Error('Укажи рабочий вес и от 1 до 30 повторений')
      }
      if(button){button.disabled=true;button.textContent='Сохраняю…'}
      let result;
      if(telegramView){
        const signature=JSON.stringify([kind,payload]);if(!entryRequest||entryRequest.signature!==signature)entryRequest={signature,id:W.crypto.randomUUID()};
        const r=await bounded(fetch('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'submit',launch,initData,kind,payload,requestId:entryRequest.id})}),12000);
        const b=await r.json();if(!r.ok||!b.data){const errors={invalid_entry:'Проверь данные записи',rate_limited:'Слишком много записей за час',invalid_telegram_proof:'Закрой и заново открой ссылку в Telegram',link_invalid:'Доступ закрыт тренером'};throw new Error(errors[b.error]||'Не удалось сохранить запись. Попробуй ещё раз.')}
        result={data:b};entryRequest=null;
      }else result=await api.rpc('submit_offline_progress_entry_v333',{p_token_hash:shareHash,p_kind:kind,p_payload:payload});
      if(result.error)throw result.error;if(!result.data?.data)throw new Error('Не удалось обновить прогресс');
      data=result.data.data;actorSource=sourceKey(result.data.viewer_source);entryMode=kind;flash=kind==='measurement'?'Вес и замеры сохранены.':'Силовой показатель и расчётный 1ПМ сохранены.';render(result.data.updated_at);requestAnimationFrame(()=>D.getElementById('publicEntryPanel')?.scrollIntoView?.({block:'start',behavior:'smooth'}))
    }catch(error){flash='';if(button){button.disabled=false;button.textContent=kind==='measurement'?'Сохранить вес и замеры':'Сохранить силовой показатель'};const message=String(error?.message||'Не удалось сохранить запись').replace(/^.*?:\s*/,'');W.alert?W.alert(message):alert(message)}finally{entrySaving=false}
  };
  W.publicProgressWeightPointV327=function(id,index){
    const graph=D.getElementById(String(id||'')),i=Number(index);if(!graph||!Number.isInteger(i))return;
    graph.querySelectorAll('[data-pp-marker]').forEach(x=>x.classList.toggle('is-selected',Number(x.dataset.ppMarker)===i));
    graph.querySelectorAll('[data-pp-chip]').forEach(x=>{const on=Number(x.dataset.ppChip)===i;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))});
    const chip=graph.querySelector(`[data-pp-chip="${i}"]`),marker=graph.querySelector(`[data-pp-marker="${i}"]`),canvas=graph.querySelector('[data-pp-canvas]'),scroller=graph.querySelector('.pp-point-scroll');if(!chip)return;
    const set=(selector,value)=>{const el=graph.querySelector(selector);if(el)el.textContent=value||'—'};set('[data-pp-focus-date]',chip.dataset.ppDate);set('[data-pp-focus-value]',chip.dataset.ppValue);set('[data-pp-focus-prev]',chip.dataset.ppPrev);set('[data-pp-focus-start]',chip.dataset.ppStart);set('[data-pp-focus-days]',chip.dataset.ppDays);const source=sourceKey(chip.dataset.ppSource),sourceEl=graph.querySelector('[data-pp-focus-source]'),noteEl=graph.querySelector('[data-pp-focus-note]');if(sourceEl){sourceEl.className=`pp-source ${source}`;sourceEl.textContent=sourceName(source)}if(noteEl){noteEl.textContent=chip.dataset.ppNote||'';noteEl.hidden=!chip.dataset.ppNote}
    if(marker&&canvas){const left=Number(marker.dataset.ppX)-canvas.clientWidth/2;canvas.scrollTo({left:Math.max(0,left),behavior:'smooth'})}if(scroller){const left=chip.offsetLeft-(scroller.clientWidth-chip.offsetWidth)/2;scroller.scrollTo({left:Math.max(0,left),behavior:'smooth'})}
  };
  W.publicProgressChartPointV326=W.publicProgressWeightPointV327;

  function viewControls(){return `<details class="pp-cabinet-settings"><summary>Настройки кабинета <span>⌄</span></summary>${websiteView?'<div class="pp-view-tools"><div><b>Личный доступ</b><small>Для уведомлений попроси тренера отправить Telegram-ссылку.</small></div><button type="button" onclick="window.location.reload()">Обновить</button></div>':`<div class="pp-view-tools"><div><b>Уведомления</b><small>${notifyEnabled?'Новые записи приходят в Telegram':'Новые записи без уведомлений'}</small></div><button type="button" onclick="publicProgressViewSettings()">${notifyEnabled?'Выключить':'Включить'}</button></div><div class="pp-view-links"><button type="button" onclick="publicProgressRefresh()">Обновить</button><a href="https://t.me/unvrsl_fit_bot?startapp" onclick="return publicProgressFullApp(event)">Полная версия ›</a></div>`}</details>`;}
  W.publicProgressSection=(e,id)=>{e.preventDefault();D.getElementById(id)?.scrollIntoView?.({behavior:'smooth',block:'start'});return false};
  W.publicProgressFullApp=e=>{if(W.Telegram?.WebApp?.initData){e.preventDefault();const u=new URL('index.html',W.location.href);u.search='?telegram=1&full=1';u.hash='';W.location.assign(u.href);return false}return true};
  async function viewRequest(action,notify=false){
    if(viewBusy||entrySaving)return;viewBusy=true;
    try{
      const r=await bounded(fetch('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,launch,initData,notify,consent:action==='activate'})}),12000);
      const b=await r.json();if(!r.ok||b.error)throw Error(b.error||'service_unavailable');
      if(b.activation_required){root.innerHTML='<section class="pp-panel pp-view-activate"><div class="pp-kicker">UNVRSL FIT</div><h2>Твой личный прогресс</h2><p>Привяжи этот Telegram-аккаунт к карточке, чтобы смотреть результаты тренера и добавлять свои записи. Записи тренера остаются защищёнными.</p><label><input id="ppNotifyConsent" type="checkbox"> Получать уведомления о новых силовых результатах, весе и замерах в Telegram</label><button class="pp-primary" onclick="publicProgressActivate()">Открыть личный кабинет</button></section>';return}
      if(!b.data)throw Error('link_invalid');
      data=b.data;notifyEnabled=b.notify_enabled===true;shareHash='telegram:'+launch;render(b.updated_at);
    }catch(e){data=null;fail(e.message==='link_invalid'?'Ссылка отозвана или уже привязана к другому Telegram.':e.message==='invalid_telegram_proof'?'Закрой и заново открой ссылку в Telegram.':'Не удалось загрузить прогресс. Проверь подключение.',e.message==='link_invalid')}
    finally{viewBusy=false;W.__unvrslProgressFinish?.()}
  }
  async function requestNotificationPermission(wanted){if(!wanted)return false;const app=W.Telegram?.WebApp;if(app?.initDataUnsafe?.user?.allows_write_to_pm===true)return true;if(!app?.requestWriteAccess)return false;return new Promise(resolve=>{let done=false;const finish=v=>{if(done)return;done=true;W.clearTimeout(timer);resolve(v===true)};const timer=W.setTimeout(()=>finish(false),30000);try{app.requestWriteAccess(finish)}catch{finish(false)}})}
  W.publicProgressActivate=async()=>{const wanted=!!D.getElementById('ppNotifyConsent')?.checked;const notify=await requestNotificationPermission(wanted);await viewRequest('activate',notify)};
  W.publicProgressViewSettings=async()=>{const notify=await requestNotificationPermission(!notifyEnabled);await viewRequest('settings',notify)};
  W.publicProgressRefresh=()=>viewRequest('read');
  function telegramCredentials(){
    const p=new URLSearchParams(W.location.search),h=new URLSearchParams(W.location.hash.replace(/^#/,''));initData=W.Telegram?.WebApp?.initData||h.get('tgWebAppData')||p.get('tgWebAppData')||'';launch=new URLSearchParams(initData).get('start_param')||'';
    return /^ufp_[A-Za-z0-9_-]{43}$|^ufpv_[a-f0-9]{32}$/.test(launch);
  }
  (async()=>{
    try{
      if(websiteView){
        const token=new URLSearchParams(W.location.hash.slice(1)).get('w')||'';
        if(!/^[A-Za-z0-9_-]{43}$/.test(token))return fail('Ссылка недействительна.',true);
        const r=await bounded(fetch('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'web_read',token})}),12000);
        const b=await r.json();if(!r.ok||!b.data)return fail(r.status===404?'Доступ закрыт или ссылка истекла.':'Не удалось загрузить прогресс.',r.status===404);
        data=b.data;shareHash='website:'+await hash(token);render(b.updated_at);W.__unvrslProgressFinish?.();return;
      }
      if(telegramView){
        if(!telegramCredentials())return fail('Открой персональную ссылку непосредственно в Telegram.',true);
        W.Telegram?.WebApp?.ready?.();W.Telegram?.WebApp?.expand?.();
        return await viewRequest('read');
      }
      const token=new URLSearchParams(W.location.hash.replace(/^#/, '')).get('t')||'';
      if(!/^[A-Za-z0-9_-]{40,80}$/.test(token))return fail();
      if(W.UNVRSL_PUBLIC_SUPABASE_READY)await bounded(W.UNVRSL_PUBLIC_SUPABASE_READY,14000);
      if(!W.supabase?.createClient||!W.UNVRSL_CLOUD?.url||!W.UNVRSL_CLOUD?.anonKey)throw new Error('Сервис временно недоступен. Проверь подключение и повтори попытку.');
      shareHash=await bounded(hash(token),3000);
      api=W.supabase.createClient(W.UNVRSL_CLOUD.url,W.UNVRSL_CLOUD.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
      let result;
      try{
        // RPC resolves the existing session itself; an extra getSession()
        // could wait forever on a locked Safari storage refresh.
        result=await bounded(api.rpc('get_offline_progress_share_v334',{p_token_hash:shareHash}));
        if(result.error)throw result.error;
      }catch(firstError){
        console.warn('UNVRSL public progress: retrying without session',firstError?.code||firstError?.name||'request failed');
        const guest=W.supabase.createClient(W.UNVRSL_CLOUD.url,W.UNVRSL_CLOUD.anonKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
        const fallback=await bounded(guest.rpc('get_offline_progress_share_v334',{p_token_hash:shareHash}));
        if(fallback.error)throw fallback.error;
        result=fallback;
        api=guest;
      }
      if(!result.data?.data)return fail();
      data=result.data.data;
      actorSource=sourceKey(result.data.viewer_source);
      render(result.data.updated_at);
      W.__unvrslProgressFinish?.();
    }catch(e){
      console.warn('UNVRSL public progress',e?.code||e?.name||'load failed');
      fail('Не получилось получить данные клиента. Проверь подключение и нажми «Повторить».');
    }
  })();
})();

