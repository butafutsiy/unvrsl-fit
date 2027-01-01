'use strict';
(()=>{
  const W=window,D=document,root=D.getElementById('progressRoot'),PUBLIC_RELEASE='v902';
  W.__unvrslPublicRelease=PUBLIC_RELEASE;
  const MEASURES=[['chest','Грудь'],['waist','Талия'],['abdomen','Живот'],['hips','Ягодицы'],['thigh','Бедро'],['arm','Рука'],['calf','Икра']];
  const telegramView=new URLSearchParams(W.location.search).get('view')==='telegram',websiteView=new URLSearchParams(W.location.search).get('view')==='website',previewView=new URLSearchParams(W.location.search).get('view')==='preview',readOnly=telegramView||websiteView||previewView;
  let feedbackRows=null,feedbackStatus='idle',feedbackReadPromise=null;
  let notifyEnabled=false,launch='',initData='',viewBusy=false,entrySaving=false,entryRequest=null;
  if(readOnly)D.documentElement.dataset.offlinePortal='true';
  if(previewView)D.documentElement.dataset.trainerPreview='true';
  let mealState=null,mealStorageKey='',data=null,measureKey='waist',chartId=0,nutritionGoalKey='maintain',nutritionDraft=null,nutritionSettingsOpen=false,api=null,shareHash='',entryMode='measurement',entryOpen=false,profileOpen=false,actorSource='client',flash='';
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

  function chart(points,{color='var(--text)',unit='',label='Динамика'}={}){
    const clean=A(points).map(x=>({date:String(x.date||''),value:N(x.value),source:sourceKey(x.source),note:String(x.note||'')})).filter(x=>x.date&&x.value!=null).slice(-80);
    if(!clean.length)return'<div class="pp701-chart-empty">Пока нет данных для графика</div>';
    const count=clean.length,w=Math.max(270,104+Math.max(0,count-1)*48),h=156,L=52,R=52,T=34,B=30,vals=clean.map(x=>x.value),lo0=Math.min(...vals),hi0=Math.max(...vals),span=Math.max(1,hi0-lo0),lo=lo0-span*.14,hi=hi0+span*.14,range=hi-lo,selected=count-1,graphId=`pp701-chart-${++chartId}`,gradientId=`pp701-grad-${chartId}`;
    const first=Date.parse(clean[0].date),lastDate=Date.parse(clean[count-1].date),dateRange=lastDate-first;
    const xy=clean.map((x,i)=>({x:count===1?w/2:L+(dateRange>0?(Date.parse(x.date)-first)/dateRange:i/(count-1))*(w-L-R),y:h-B-(x.value-lo)/range*(h-T-B),...x})),path=xy.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),area=`M ${xy[0].x.toFixed(1)} ${h-B} ${path.replace(/^M/,'L')} L ${xy[count-1].x.toFixed(1)} ${h-B} Z`,last=clean[selected];
    const pointsHtml=xy.map((p,i)=>{const text=`${fmt(p.value)} ${unit}`,pw=Math.min(100,Math.max(45,text.length*6+12)),py=Math.max(4,p.y-28);return`<g class="pp701-graph-point ${i===selected?'on':''}" data-pp701-point="${i}" data-pp701-x="${p.x.toFixed(1)}" role="button" tabindex="0" aria-label="${E(day(p.date))}, ${E(text)}" onclick="publicProgressWeightPointV327('${graphId}',${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();publicProgressWeightPointV327('${graphId}',${i})}"><circle class="pp701-point-hit" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="21"/><rect class="pp701-point-pill" x="${(p.x-pw/2).toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="20" rx="8"/><text class="pp701-point-value" x="${p.x.toFixed(1)}" y="${(py+14).toFixed(1)}" text-anchor="middle">${E(text)}</text><circle class="pp701-point-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"/></g>`}).join('');
    const chips=clean.map((p,i)=>`<button type="button" class="pp701-point-chip ${i===selected?'on':''}" aria-pressed="${i===selected}" data-pp701-chip="${i}" data-date="${E(day(p.date))}" data-value="${E(`${fmt(p.value)} ${unit}`)}" data-source="${E(p.source)}" data-note="${E(p.note)}" onclick="publicProgressWeightPointV327('${graphId}',${i})"><b>${E(fmt(p.value))} ${E(unit)}</b><span>${E(day(p.date))}</span><small>${E(sourceName(p.source))}</small></button>`).join('');
    return `<div id="${graphId}" class="pp701-chart" role="group" aria-label="${E(label)}"><div class="pp701-chart-focus"><div><span>Выбранная точка</span><b data-pp701-focus-value>${E(fmt(last.value))} ${E(unit)}</b></div><div class="pp701-chart-focus-side"><strong data-pp701-focus-date>${E(day(last.date))}</strong><span data-pp701-focus-source class="pp701-source ${E(last.source)}">${E(sourceName(last.source))}</span></div><p data-pp701-focus-note${last.note?'':' hidden'}>${E(last.note)}</p></div><div class="pp701-chart-canvas" data-pp701-canvas data-pp-scroll-end><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMinYMid meet" width="${w}" height="${h}" style="width:${w}px;min-width:${w}px;height:${h}px;flex-shrink:0"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><line x1="${L}" y1="${h-B}" x2="${w-R}" y2="${h-B}" stroke="var(--line)"/><line x1="${L}" y1="${h/2}" x2="${w-R}" y2="${h/2}" stroke="var(--muted)" stroke-opacity=".45" stroke-dasharray="4 5"/><path d="${area}" fill="url(#${gradientId})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${pointsHtml}${xy.filter((p,i)=>i===0||i===xy.length-1||p.x-xy[i-1].x>56&&xy[xy.length-1].x-p.x>48).map(p=>`<text class="pp701-x-label" x="${p.x.toFixed(1)}" y="${h-8}" text-anchor="middle">${E(shortDay(p.date))}</text>`).join('')}</svg></div><div class="pp701-point-scroll" data-pp-scroll-end>${chips}</div></div>`
  }

  const deltaText=(value,unit='кг')=>{const n=N(value);return n==null?'—':`${n>0?'+':n<0?'−':''}${fmt(Math.abs(n))} ${unit}`};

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
  function measurementJournal(metric){
    const rows=sorted(data?.measurements,'date').filter(row=>!metric?true:metric==='weight'?N(row.weight)>0:N(row.measurements?.[metric])>0).reverse();if(!rows.length)return'';
    return `<details class="pp-journal"><summary class="pp701-history">Все записи · ${rows.length}<span>⌄</span></summary><div class="pp-journal-list">${rows.map(row=>{const values=[];if(N(row.weight)>0)values.push(`Вес ${fmt(row.weight)} кг`);MEASURES.forEach(([key,name])=>{if(N(row.measurements?.[key])>0)values.push(`${name} ${fmt(row.measurements[key])} см`)});const canDelete=!readOnly&&(actorSource==='trainer'||sourceKey(row.source)==='client');return`<article><div class="pp-journal-head"><b>${E(day(row.date))}</b><div class="pp-journal-tools">${sourceBadge(row.source)}${canDelete&&row.id?`<button type="button" class="pp-delete" onclick="publicProgressDeleteMeasurementV334('${E(row.id)}')">Удалить</button>`:''}</div></div><p>${E(values.join(' · '))}</p>${row.note?`<blockquote>${E(row.note)}</blockquote>`:''}</article>`}).join('')}</div></details>`
  }

  function activeNutrition(){return data?.nutrition}
  function mealContext(){
    if(!data||!shareHash)return;
    const key='unvrsl-meals-share-v1:'+shareHash;
    if(mealStorageKey!==key){mealStorageKey=key;let saved=null;try{if(!previewView)saved=JSON.parse(W.localStorage.getItem(key)||'null')}catch(_){}
      mealState={accountOwnerId:'share:'+shareHash,mealNutritionV1:saved?.version===1&&saved.days&&saved.preferences?saved:null};
      const savedKey=mealState.mealNutritionV1?.protocol,assigned=assignedGoalKey();nutritionGoalKey=['cut','maintain','gain'].includes(savedKey)?savedKey:assigned||'maintain';nutritionDraft=null;
    }
    if(!['cut','maintain','gain'].includes(mealState.mealNutritionV1?.protocol)&&assignedGoalKey())nutritionGoalKey=assignedGoalKey();
    mealState.nutritionPlannerV311=activeNutrition()?.goals?{result:{goals:activeNutrition().goals}}:null;
    W.UNVRSLMealContext={trainerGoalsOnly:true,getState:()=>mealState,save:()=>{try{if(!previewView)W.localStorage.setItem(mealStorageKey,JSON.stringify(mealState.mealNutritionV1));const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel();return true}catch(_){return false}},onProtocolChange:key=>{nutritionGoalKey=key;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel()},calculator:()=>{W.closeModal();nutritionSettingsOpen=true;const panel=D.getElementById('publicNutritionPanel');if(panel){panel.outerHTML=nutritionPanel();D.getElementById('publicNutritionPanel')?.scrollIntoView?.({block:'start',behavior:'smooth'})}}};
    W.modal=html=>{W.closeModal();const layer=D.createElement('div');layer.id='mpPublicModal';layer.className='mp-public-modal';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-labelledby','mpPublicTitle');layer.innerHTML=`<div class="mp-public-dialog"><header><h2 id="mpPublicTitle">Питание</h2><button type="button" aria-label="Закрыть питание" onclick="closeModal()">✕</button></header><div id="sheet" class="mp-public-sheet">${html}</div></div>`;D.body.append(layer);D.body.classList.add('mp-public-open');layer.addEventListener('click',e=>{if(e.target===layer)W.closeModal()});};
    W.closeModal=()=>{D.getElementById('mpPublicModal')?.remove();D.body.classList.remove('mp-public-open')};
    W.refreshModalHeader=()=>{const title=D.getElementById('mpPublicTitle'),source=D.querySelector('#mealPlannerRoot .mp-title-source');if(title&&source)title.textContent=source.textContent;};
    W.toast=message=>{const el=D.createElement('div');el.className='pp-meal-toast';el.setAttribute('role','alert');el.textContent=message;D.body.append(el);setTimeout(()=>el.remove(),4000)};
  }
  W.publicProgressMealMenuV480=()=>{try{mealContext();if(!mealState?.nutritionPlannerV311?.result)throw Error('Попроси тренера рассчитать КБЖУ');W.UNVRSLMealUI.selectProtocol(nutritionGoalKey,mealState.nutritionPlannerV311.result);W.openMealPlanner();}catch(error){W.toast?.(error.message)}};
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
    const assigned=assignedGoalKey(),n=activeNutrition(),available=NUTRITION_GOALS.filter(([k])=>n?.goals?.[k]),assignedTitle=NUTRITION_GOALS.find(([k])=>k===assigned)?.[1];
    if(available.length&&!available.some(([k])=>k===nutritionGoalKey))nutritionGoalKey=assigned||available[0][0];if(nutritionDraft&&!available.some(([k])=>k===nutritionDraft))nutritionDraft=null;
    const savedKey=mealState?.mealNutritionV1?.protocol,chosen=available.some(([k])=>k===savedKey)?savedKey:assigned,chosenTitle=NUTRITION_GOALS.find(([k])=>k===chosen)?.[1];
    const previewKey=nutritionDraft||chosen||nutritionGoalKey,goal=n?.goals?.[previewKey],title=NUTRITION_GOALS.find(([k])=>k===previewKey)?.[1]||'Цель';
    const summary=chosen?nutritionSummary(n.goals[chosen],chosenTitle,chosen===assigned?'ПИТАНИЕ · ЦЕЛЬ ТРЕНЕРА':'ПИТАНИЕ · МОЯ ЦЕЛЬ',n.stale===true):`<div class="pp-record-label">ПИТАНИЕ</div><h2>КБЖУ</h2><p class="pp-nutrition-status">${available.length?'Выбери цель из расчёта тренера':'Тренер пока не рассчитал КБЖУ'}</p>`;
    return `<section id="publicNutritionPanel" class="pp-panel pp-nutrition pp-nutrition-unified">${summary}${assigned&&chosen!==assigned?`<p class="pp-nutrition-status">Рекомендация тренера: ${E(assignedTitle)}</p>`:''}${available.length?`<div class="pp-nutrition-buttons"><button type="button" class="pp-nutrition-recalc" onclick="publicNutritionSettingsV699()">${nutritionSettingsOpen?'Свернуть':'Выбрать цель'} <span>${nutritionSettingsOpen?'−':'›'}</span></button><button type="button" class="pp-nutrition-recalc" onclick="publicProgressMealMenuV480()">Меню и дневник питания <span>›</span></button></div>${nutritionSettingsOpen?`<div class="pp-personal-goal"><b>Цель питания</b><div class="mp-protocol-options">${available.map(([key,name])=>`<button type="button" aria-pressed="${previewKey===key}" onclick="publicProgressNutritionGoalV325('${key}')">${E(name)}</button>`).join('')}</div>${goal&&dailyTarget(goal)?`<div class="pp-assigned-calories"><b>${E(whole(dailyTarget(goal).k))}</b><span>ккал / день</span></div>${nutritionMacros(dailyTarget(goal))}`:''}<button type="button" class="pp-primary pp-goal-save" onclick="publicProgressSaveNutritionV697()">Сохранить цель: ${E(title)}</button><small>КБЖУ рассчитывает тренер. Ты выбираешь только цель.</small></div>`:''}`:''}</section>`
  }
  W.publicNutritionSettingsV699=function(){nutritionSettingsOpen=!nutritionSettingsOpen;if(!nutritionSettingsOpen)nutritionDraft=null;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel()};
  let weightPeriod='all';
  function weightPeriodPoints(points){if(weightPeriod==='all'||!points.length)return points;const now=new Date(String(points.at(-1).date).slice(0,10)+'T12:00:00'),date=now.getDate();now.setDate(1);now.setMonth(now.getMonth()-Number(weightPeriod));now.setDate(Math.min(date,new Date(now.getFullYear(),now.getMonth()+1,0).getDate()));const from=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');return points.filter(x=>String(x.date).slice(0,10)>=from)}
  function weightPeriodTabs(handler){return '<div class="pp722-periods" role="group" aria-label="Период веса">'+[['1','1М'],['3','3М'],['12','1Г'],['all','Все']].map(([value,label])=>'<button type="button" aria-pressed="'+(value===weightPeriod)+'" onclick="'+handler+'(\''+value+'\')">'+label+'</button>').join('')+'</div>'}
  W.publicWeightPeriodV722=function(value){if(!['1','3','12','all'].includes(value))return;weightPeriod=value;const panel=D.getElementById('publicWeightPanel');if(panel){panel.outerHTML=weightPanel();requestAnimationFrame(()=>D.getElementById('publicWeightPanel')?.querySelectorAll('[data-pp-scroll-end]').forEach(x=>{x.scrollLeft=x.scrollWidth}))}};
  function weightPanel(){const all=weightPoints(),points=weightPeriodPoints(all),last=all[all.length-1],delta=change(points),target=(()=>{const v=N(data?.client?.targetWeight);return v>=20&&v<=400?v:null})(),gap=last&&target!=null?+(target-last.value).toFixed(1):null;if(W.clientWeightCard)return W.clientWeightCard({trainer:false,all,points,goal:target,journal:measurementJournal('weight'),tabs:weightPeriodTabs('publicWeightPeriodV722'),day,sourceName,
      add:readOnly?'':`<button type="button" onclick="publicProgressOpenEntryV333('measurement')">＋ Записать</button>`});
    return `<section id="publicWeightPanel" class="pp-panel pp-weight-home"><div class="pp-head"><div><div class="pp-kicker">Вес тела</div><div class="pp-value">${last?`${fmt(last.value)} <small>кг</small>`:'Нет записей'}</div></div><div class="pp-weight-side">${websiteView?'':`<button class="pp725-add" type="button" onclick="publicProgressOpenEntryV333('measurement')">＋ Записать</button>`}${target!=null?`<div class="pp-weight-goal"><span>Цель</span><b>${fmt(target)} кг</b><small>${gap==null?'Нет замеров':gap===0?'Достигнута':`${fmt(Math.abs(gap))} кг ${gap>0?'набрать':'снизить'}`}</small></div>`:''}${delta==null?'':`<div class="pp-change">${E(deltaText(delta))}<small>за период</small></div>`}</div></div><div class="pp722-weight-date">${last?E(day(last.date)):''}</div><div class="pp722-history-title">История веса</div>${weightPeriodTabs('publicWeightPeriodV722')}${chart(points,{color:'var(--text)',unit:'кг',label:'Динамика веса'})}${measurementJournal('weight')}</section>`}
  function measurePanel(){
    const list=measures();if(!list.length)return`<section class="pp-panel"><div class="pp-kicker">ЗАМЕРЫ</div><div class="pp-empty">Обхватов пока нет</div></section>`;
    if(!list.some(x=>x.key===measureKey))measureKey=list[0].key;const current=list.find(x=>x.key===measureKey)||list[0],last=current.points[current.points.length-1],delta=change(current.points);
    return `<section id="publicMeasurePanel" class="pp-panel"><div class="pp-head"><div><div class="pp-kicker">ЗАМЕРЫ</div><div class="pp-value">${fmt(last.value)} <small>см</small></div></div>${delta==null?'':`<div class="pp-change">${E(signed(delta,'см'))}<small>за период</small></div>`}</div><div class="pp-tabs">${list.map(x=>`<button class="${x.key===current.key?'on':''}" onclick="publicProgressMetricV321('${E(x.key)}')">${E(x.name)}</button>`).join('')}</div>${chart(current.points,{color:'var(--text)',unit:'см',label:`Динамика: ${current.name}`})}${measurementJournal(current.key)}</section>`
  }
  function strengthCards(){const list=groups();if(!list.length)return'<div class="pp-panel pp-empty">Силовых показателей пока нет</div>';return `<div class="pp-strength-grid">${list.map(group=>{const rows=sorted(group.rows,'date'),latest=rows[rows.length-1],series=strengthSeries(rows),delta=change(series.points),history=rows.slice().reverse();return `<article class="pp-strength"><div class="pp-strength-head"><h3>${E(group.name)}</h3>${sourceBadge(latest?.source)}</div><div class="pp-meta">${E(strengthSummary(latest))} · ${E(day(latest?.date))}</div><div class="pp-strength-label"><span>${E(series.label)}</span>${delta==null?'':`<b>${E(signed(delta,series.unit))}</b>`}</div>${chart(series.points,{color:'var(--text)',unit:series.unit,label:`${group.name}: ${series.label}`})}<details class="pp-journal"><summary><span>Все записи</span><small>${history.length}</small></summary><div class="pp-journal-list">${history.map(row=>`<article><div class="pp-journal-head"><b>${E(day(row.date))}</b>${sourceBadge(row.source)}</div><p>${E(strengthSummary(row))}</p>${row.note?`<blockquote>${E(row.note)}</blockquote>`:''}</article>`).join('')}</div></details></article>`}).join('')}</div>`}

  W.publicProgressStrengthRowsV660=()=>data?A(data.strengths):null;
  function weeklyMonday(){
    const d=new Date(new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Irkutsk'})+'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)
  }
  function weeklyCard(){
    const rows=A(feedbackRows).filter(x=>x.kind==='weekly').sort((a,b)=>String(b.entry_date).localeCompare(String(a.entry_date))),last=rows[0],done=rows.some(x=>x.entry_date===weeklyMonday());
    const headline=done?'Чек-ин за неделю заполнен':'Как прошла неделя?';
    const sub=feedbackStatus==='loading'?'Проверяю статус…':feedbackStatus==='error'?'Статус пока недоступен':last?'Последний: '+day(last.entry_date):'5 коротких вопросов';
    return '<section id="ppWeeklyCard" class="pp-weekly-card" data-done="'+done+'"><div class="pp-weekly-info"><div class="pp-weekly-kicker">Еженедельный чек-ин</div><b>'+E(headline)+'</b><small>'+E(sub)+'</small></div><button type="button" class="ufb-main" onclick="publicFeedbackV710(\'weekly\')">'+(done?'Открыть':'Заполнить')+'</button></section>'
  }
  function updateWeeklyCard(){const card=D.getElementById('ppWeeklyCard');if(card)card.outerHTML=weeklyCard()}
  async function feedbackRequest(action,payload={}){
    if(previewView){
      if(action!=='read')throw Error('Предпросмотр: ответы клиента не меняются.');
      return {feedback:A(data?.previewWeeklyFeedback)}
    }
    if(!telegramView)throw Error('Открой личный кабинет в Telegram.');
    const r=await bounded(fetch('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:action==='read'?'feedback_read':'feedback_submit',launch,initData,payload})}),12000);
    const b=await r.json();if(!r.ok||b.error)throw Error(b.error==='invalid_telegram_proof'?'Закрой и снова открой кабинет в Telegram.':'Не удалось сохранить или загрузить ответ.');
    if(!Array.isArray(b.feedback))throw Error('Не удалось получить ответы.');
    feedbackRows=b.feedback;feedbackStatus='ready';updateWeeklyCard();return b
  }
  function loadWeeklyStatus(){
    if(previewView){feedbackRows=A(data?.previewWeeklyFeedback);feedbackStatus=data?.previewWeeklyKnown===true?'ready':'error';updateWeeklyCard();return}
    if(!telegramView||feedbackReadPromise)return;
    feedbackStatus='loading';updateWeeklyCard();
    feedbackReadPromise=feedbackRequest('read',{}).catch(()=>{feedbackStatus='error';updateWeeklyCard()}).finally(()=>{feedbackReadPromise=null});
  }
  function refreshSiteHeader(){
    const label=D.getElementById('ppSiteDate'),gear=D.getElementById('ppSiteGear');
    if(label)label.textContent=new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Irkutsk'}).format(new Date());
    if(gear)gear.disabled=!data
  }
  W.publicCabinetSettingsV715=()=>{
    if(!data)return;
    const tools=readOnly?viewControls().replace('<details class="pp-cabinet-settings">','<details class="pp-cabinet-settings" open>'):'<div class="pp-view-tools"><div><b>Данные клиента</b><small>Обновить страницу прогресса</small></div><button type="button" onclick="window.location.reload()">Обновить</button></div>';
    W.modal?.('<div id="ppCabinetSettingsV715">'+tools+'</div>');
    const title=D.getElementById('mpPublicTitle');if(title)title.textContent='Настройки';
    const close=D.querySelector('#mpPublicModal header button');if(close)close.setAttribute('aria-label','Закрыть настройки');
  };
  refreshSiteHeader();
  function trainerTelegramFooter(){
    const username=String(data?.trainerTelegram||'').replace(/^@/,'');
    if(!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(username))return '';
    return `<a class="pp723-trainer-telegram" href="https://t.me/${E(username)}" target="_blank" rel="noopener noreferrer" onclick="return publicTrainerTelegramV723(event,this.href)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 3 2 11l7 3 3 7 10-18ZM9 14l7-6"/></svg><span><b>Telegram тренера</b><small>@${E(username)}</small></span><span aria-hidden="true">↗</span></a>`;
  }
  W.publicTrainerTelegramV723=(event,url)=>{if(previewView){event.preventDefault();return false}if(W.Telegram?.WebApp?.initData&&typeof W.Telegram.WebApp.openTelegramLink==='function'){try{W.Telegram.WebApp.openTelegramLink(url);event.preventDefault();return false}catch(_){}}return true};
  const cabinetStatuses={done:'Проведено',skip:'Пропуск',planned:'Запланировано',unmarked:'Без отметки'};
  const cabinetWeekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const cabinetDate=v=>new Date(v+'T12:00:00Z');
  const cabinetKey=date=>date.toISOString().slice(0,10);
  const cabinetShift=(date,days)=>new Date(date.getTime()+days*86400000);
  const cabinetMonday=date=>cabinetShift(date,-((date.getUTCDay()+6)%7));
  const cabinetLabel=(date,options)=>date.toLocaleDateString('ru-RU',{...options,timeZone:'UTC'});
  const cabinetToday=()=>data?.home?.today||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const cabinetMoney=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2,minimumFractionDigits:0});
  const cabinetPaymentMark='<span class="ppc-pay-mark" aria-hidden="true">₽</span>';
  const cabinetIcon=(path)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const cabinetFlame=cabinetIcon('<path d="M12 22c4.4 0 7-3.1 7-7 0-3.5-2.2-6.1-4-7.5.2 2.2-.8 4.5-2 5.2C16 9 12 4 10 2c1 4-1 6.7-2.5 8.7C6.1 12.5 5 14.2 5 16.3c0 3.2 2.8 5.7 7 5.7Z"/>');
  const cabinetWeekIcons={
    done:cabinetIcon('<path d="m5 12 4 4L19 6"/>'),
    planned:cabinetIcon('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l-2 2"/>'),
    skip:cabinetIcon('<path d="m8 8 8 8m0-8-8 8"/>'),
    unmarked:'?',rest:'–'
  };
  let cabinetDay='',cabinetTab='schedule';

  function homeSummary(){
    const h=data?.home||{},next=h.next,remaining=N(h.remaining),total=N(h.total);
    const dateText=next?cabinetLabel(cabinetDate(next.date),{weekday:'long',day:'numeric',month:'long'}):'';
    const balance=remaining!=null?`<div class="ppc-count"><strong>${fmt(remaining,0)}</strong><span>${total>0?'из '+fmt(total,0)+' занятий':'занятий'}</span></div>`:'<div class="ppc-empty">Остаток пока недоступен</div>';
    const track=total>0&&remaining!=null&&remaining<=total?`<div class="pp725-track" role="progressbar" aria-label="Остаток занятий" aria-valuenow="${remaining}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${Math.round(remaining/total*100)}%"></i></div>`:'';
    const status=h.paused?'На паузе':remaining>0?'Активен':remaining===0?'Занятий нет':'';
    const payments=A(h.payments),lastDate=payments.at(-1)?.date;
    const paid=lastDate?`<div class="ppc-next ppc-last-payment"><span>Последняя оплата</span><strong>${E(cabinetLabel(cabinetDate(lastDate),{day:'numeric',month:'long',year:'numeric'}))} · ${E(cabinetMoney.format(payments.filter(p=>p.date===lastDate).reduce((sum,p)=>sum+p.amount,0)))}</strong></div>`:'';
    return `<section class="pp-panel ppc-pass"><div class="ppc-head"><h2>Осталось занятий</h2>${status?`<small>${status}</small>`:''}</div>${balance}${track}<div class="ppc-next"><span>Ближайшая тренировка</span><strong>${next?E(dateText)+' · '+E(next.time):h.scheduleKnown?'Пока не запланирована':'Расписание пока недоступно'}</strong></div>${paid}</section>`;
  }

  function homeActivity(){
    const h=data?.home||{},now=cabinetToday();
    if(!cabinetDay)cabinetDay=now;
    const selected=cabinetDate(cabinetDay),monthStart=cabinetDay.slice(0,7)+'-01';
    const first=cabinetDate(monthStart),offset=(first.getUTCDay()+6)%7;
    const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0,12));
    const monthEnd=cabinetKey(last);
    const sessions=A(h.schedule),known=Array.isArray(h.schedule)&&h.scheduleKnown===true;
    const month=sessions.filter(s=>s.date>=monthStart&&s.date<=monthEnd);
    const plannedKnown=known&&(!h.scheduleThrough||monthEnd<=h.scheduleThrough);
    const historyKnown=h.historyKnown===true;
    const count=status=>month.filter(s=>s.status===status).length;
    const done=count('done'),missed=count('skip'),planned=count('planned');
    const chosen=month.filter(s=>s.date===cabinetDay);
    const paymentsByDay=new Map();
    for(const payment of A(h.payments)){
      if(payment.date<monthStart||payment.date>monthEnd)continue;
      if(!paymentsByDay.has(payment.date))paymentsByDay.set(payment.date,[]);
      paymentsByDay.get(payment.date).push(payment);
    }
    const dayPayments=paymentsByDay.get(cabinetDay)||[];
    const todayWeek=cabinetMonday(cabinetDate(now));
    const completedWeeks=new Set(sessions.filter(s=>s.status==='done').map(s=>cabinetKey(cabinetMonday(cabinetDate(s.date)))));
    let cursor=completedWeeks.has(cabinetKey(todayWeek))?todayWeek:cabinetShift(todayWeek,-7);
    let streak=0;
    while(completedWeeks.has(cabinetKey(cursor))){streak++;cursor=cabinetShift(cursor,-7)}
    const summary=[['Проведено',historyKnown?done:'–'],['Пропущено',historyKnown?missed:'–'],['Предстоит',plannedKnown?planned:'–']];
    const cells=Array.from({length:Math.ceil((offset+last.getUTCDate())/7)*7},(_,i)=>{
      const day=i-offset+1;
      if(day<1||day>last.getUTCDate())return '<span aria-hidden="true"></span>';
      const date=cabinetKey(cabinetShift(first,day-1));
      const statuses=[...new Set(month.filter(s=>s.date===date).map(s=>s.status))];
      const paid=paymentsByDay.has(date);
      return `<button type="button" class="ppc-day" data-cabinet-day="${date}" aria-pressed="${date===cabinetDay}" ${date===now?'aria-current="date"':''} aria-label="${E(cabinetLabel(cabinetDate(date),{day:'numeric',month:'long'})+(statuses.length?', '+statuses.map(s=>cabinetStatuses[s]).join(', '):'')+(paid?', есть оплата':''))}"><span>${day}</span><span class="ppc-dots" aria-hidden="true">${statuses.map(s=>`<i class="${E(s)}"></i>`).join('')}</span>${paid?cabinetPaymentMark:''}</button>`;
    }).join('');
    const calendar=`<div class="ppc-grid">${cabinetWeekdays.map(d=>`<small>${d}</small>`).join('')}${cells}</div>
      <div class="ppc-legend">${Object.entries(cabinetStatuses).filter(([key])=>key!=='unmarked'||count(key)).map(([key,title])=>`<span><i class="${key}"></i>${title}</span>`).join('')}${paymentsByDay.size?`<span>${cabinetPaymentMark}Оплата</span>`:''}</div>
      <div class="ppc-selected" aria-live="polite"><div class="ppc-selected-head"><strong>${E(cabinetLabel(selected,{weekday:'long',day:'numeric',month:'long'}))}</strong>${chosen.some(s=>s.time)?'<small>Время Иркутска</small>':''}</div>
      ${chosen.length?chosen.map(s=>`<div><span class="ppc-status"><i class="${E(s.status)}"></i>${E(cabinetStatuses[s.status])}</span><b>${E(s.time||'')}</b></div>`).join(''):`<div class="ppc-empty">${known&&(!h.scheduleThrough||cabinetDay<=h.scheduleThrough)&&(cabinetDay>=now||historyKnown)?'Нет занятий':'Данные за этот день пока недоступны'}</div>`}
      ${dayPayments.map(p=>`<div class="ppc-payment-row"><span class="ppc-status">${cabinetPaymentMark}${p.kind==='advance'?'Внесён аванс':'Оплата получена'}</span><b>${E(cabinetMoney.format(p.amount))}</b></div>`).join('')}</div>`;
    const weeks=Array.from({length:Math.ceil((offset+last.getUTCDate())/7)},(_,i)=>{
      const from=Math.max(1,i*7-offset+1),to=Math.min(last.getUTCDate(),i*7-offset+7);
      const n=month.filter(s=>s.status==='done'&&Number(s.date.slice(-2))>=from&&Number(s.date.slice(-2))<=to).length;
      return {from,to,n};
    });
    const maximum=Math.max(1,...weeks.map(w=>w.n));
    const activity=historyKnown?`<div class="ppc-attendance"><span>Посещаемость</span><strong>${done+missed?Math.round(done/(done+missed)*100)+'%':'–'}</strong></div><div class="ppc-bars" aria-label="Проведённые тренировки по неделям">
       ${weeks.map(w=>`<div><b>${w.n}</b><span><i style="height:${w.n/maximum*100}%"></i></span><small>${w.from}–${w.to}</small></div>`).join('')}</div>`:'<p class="ppc-empty">История занятий пока недоступна</p>';
    return `<section class="pp-panel ppc-schedule" id="ppCabinetCalendar">
      <div class="ppc-tabs" role="group" aria-label="Режим просмотра">${[['schedule','Расписание'],['activity','Активность']].map(([key,title])=>`<button type="button" data-cabinet-tab="${key}" aria-pressed="${cabinetTab===key}">${title}</button>`).join('')}</div>
      <div class="ppc-head ppc-month"><h2 aria-live="polite">${E(cabinetLabel(first,{month:'long',year:'numeric'}).replace(/ г\.$/,''))}</h2><div>
      <button type="button" data-cabinet-shift="-1" aria-label="Предыдущий месяц">‹</button><button type="button" data-cabinet-shift="1" aria-label="Следующий месяц">›</button></div></div>
      ${cabinetTab==='schedule'?calendar:activity}
      <div class="ppc-stats">${summary.map(([label,value])=>`<div><b>${value}</b><span>${label}</span></div>`).join('')}</div>
    </section>
    ${historyKnown?`<section class="pp-panel ppc-series"><div class="ppc-series-head">
      <span class="ppc-flame">${cabinetFlame}</span>
      <div class="ppc-streak-copy"><h2>Серия тренировок</h2><strong>${streak?`${streak} ${({one:'неделя',few:'недели',many:'недель'})[new Intl.PluralRules('ru').select(streak)]} подряд`:'Серия ещё не началась'}</strong></div>
      <div class="ppc-total"><b>${sessions.filter(s=>s.status==='done').length}</b><span>Всего занятий</span></div>
    </div>
    <div class="ppc-series-caption"><strong>${E(cabinetLabel(todayWeek,{day:'numeric',month:'short'}))} – ${E(cabinetLabel(cabinetShift(todayWeek,6),{day:'numeric',month:'short'}))}</strong><span>${completedWeeks.has(cabinetKey(todayWeek))?'Неделя в серии':'Ещё не засчитана'}</span></div>
    <div class="ppc-series-week">${cabinetWeekdays.map((label,i)=>{
      const date=cabinetKey(cabinetShift(todayWeek,i));
      const rows=sessions.filter(s=>s.date===date);
      const status=['done','planned','skip','unmarked'].find(s=>rows.some(row=>row.status===s))||'rest';
      return `<div aria-label="${label}, ${cabinetStatuses[status]||'нет занятия'}"${date===now?' aria-current="date"':''}><small>${label}</small><b class="${status}">${cabinetWeekIcons[status]}</b></div>`;
    }).join('')}</div><p class="ppc-series-rule">Неделя засчитывается после первой проведённой тренировки.</p></section>`:''}`;
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-cabinet-day],button[data-cabinet-tab],button[data-cabinet-shift]');
    if(!button)return;
    const values=button.dataset;
    if(values.cabinetDay)cabinetDay=values.cabinetDay;
    if(values.cabinetTab)cabinetTab=values.cabinetTab;
    if(values.cabinetShift){
      const selected=cabinetDate(cabinetDay);
      const month=new Date(Date.UTC(selected.getUTCFullYear(),selected.getUTCMonth()+Number(values.cabinetShift),1,12));
      const first=cabinetKey(month),now=cabinetToday();
      cabinetDay=first.slice(0,7)===now.slice(0,7)?now:first;
    }
    const calendar=D.getElementById('ppCabinetCalendar');
    calendar.outerHTML=homeActivity().split('</section>')[0]+'</section>';
    const [key,value]=Object.entries(values)[0];
    const attr=key.replace(/[A-Z]/g,ch=>'-'+ch.toLowerCase());
    D.querySelector('#ppCabinetCalendar [data-'+attr+'="'+value+'"]')?.focus({preventScroll:true});
  });
  const homeOpen=new Set();
  function homeSection(key,title,sub,content){return `<details class="pp725-section" data-home-section="${key}"${homeOpen.has(key)?' open':''}><summary><span><b>${E(title)}</b><small>${E(sub)}</small></span><i aria-hidden="true">⌄</i></summary><div class="pp725-section-content">${content}</div></details>`}
  function render(updatedAt){
    root.querySelectorAll('[data-home-section]').forEach(x=>{if(x.open)homeOpen.add(x.dataset.homeSection);else homeOpen.delete(x.dataset.homeSection)});
    const client=data?.client||{},name=client.name||'Клиент',weights=weightPoints(),lastWeight=weights[weights.length-1]?.value,clientAge=client.age??age(client.birthDate),initial=String(name).trim().charAt(0).toUpperCase()||'К';
    mealContext();
    D.title=`Прогресс ${name} · UNVRSL FIT`;
    root.innerHTML=`<header class="pp-client-hero"><div class="pp-avatar">${W.UNVRSLClientAvatars?.glyph(client.avatarKey,name)||E(initial)}</div><div class="pp-client-name"><div class="pp-eyebrow">ЛИЧНЫЙ КАБИНЕТ</div><h1>${E(name)}</h1><p>Обновлено ${E(day(updatedAt||data?.generatedAt))}</p></div>${readOnly?'':'<button type="button" class="pp-edit" onclick="publicProgressProfileV333(true)">Изменить</button>'}</header><div class="pp-facts"><div class="pp-fact"><span>Рост</span><b>${N(client.height)>0?`${fmt(client.height)} см`:'—'}</b></div><div class="pp-fact"><span>Вес</span><b>${lastWeight?`${fmt(lastWeight)} кг`:'—'}</b></div><div class="pp-fact"><span>Возраст</span><b>${clientAge==null?'—':`${clientAge} лет`}</b></div></div>${homeSummary()}${homeActivity()}${telegramView||previewView?weeklyCard():''}${websiteView?'':(readOnly?'':profilePanel())+(entryOpen?entryPanel():'')}<h2 class="ppc-progress-title">Мой прогресс</h2>${weightPanel()}${homeSection("measure","Замеры тела","Обхваты и динамика",measurePanel())}${homeSection("nutrition","Питание и КБЖУ","Цель и дневник питания",nutritionPanel())}${homeSection("strength","Силовые показатели",groups().length?groups().length+" упр.":"Нет записей",`${websiteView?'':'<button class="pp725-add" type="button" onclick="publicProgressOpenEntryV333(\'strength\')">＋ Добавить силовой показатель</button>'}${strengthCards()}`)}${trainerTelegramFooter()}<footer class="pp-footer">Личный кабинет · у каждой записи указан автор. <small class="pp-release-label">${PUBLIC_RELEASE}</small></footer>`;
    refreshSiteHeader();
    if((telegramView||previewView)&&feedbackStatus==='idle')loadWeeklyStatus();
    requestAnimationFrame(()=>root.querySelectorAll('[data-pp-scroll-end]').forEach(x=>{x.scrollLeft=x.scrollWidth}));root.querySelectorAll('[data-home-section]').forEach(section=>section.addEventListener('toggle',()=>{if(section.open)requestAnimationFrame(()=>section.querySelectorAll('[data-pp-scroll-end]').forEach(x=>{x.scrollLeft=x.scrollWidth}))}))
  }
  function fail(message,invalid=false){
    refreshSiteHeader();W.__unvrslProgressFinish?.();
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
  W.publicProgressMetricV321=function(key){measureKey=String(key||'');const panel=D.getElementById('publicMeasurePanel');if(panel){panel.outerHTML=measurePanel();requestAnimationFrame(()=>D.getElementById('publicMeasurePanel')?.querySelectorAll('[data-pp-scroll-end]').forEach(x=>{x.scrollLeft=Math.max(0,x.scrollWidth-x.clientWidth)}))}};
  W.publicProgressNutritionGoalV325=function(key){if(!NUTRITION_GOALS.some(([value])=>value===key)||!activeNutrition()?.goals?.[key])return;nutritionDraft=key;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel();};
  W.publicProgressSaveNutritionV697=function(){const key=nutritionDraft||nutritionGoalKey;try{mealContext();if(!activeNutrition()?.goals?.[key])throw Error('Тренер пока не рассчитал КБЖУ');if(!mealState||!W.UNVRSLMealUI?.selectProtocol)throw Error('Дневник ещё загружается');W.UNVRSLMealUI.selectProtocol(key,mealState.nutritionPlannerV311.result);nutritionGoalKey=key;nutritionDraft=null;nutritionSettingsOpen=false;const panel=D.getElementById('publicNutritionPanel');if(panel)panel.outerHTML=nutritionPanel();W.toast?.(previewView?'Предпросмотр: изменения не сохраняются':'Цель сохранена');}catch(error){W.toast?.(error.message);}};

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
    if(previewView)return W.toast?.('Предпросмотр: записи не сохраняются');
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
    const graph=D.getElementById(String(id||'')),j=Number(index);if(!graph||!Number.isInteger(j))return;
    graph.querySelectorAll('[data-pp701-point]').forEach(x=>x.classList.toggle('on',Number(x.dataset.pp701Point)===j));
    graph.querySelectorAll('[data-pp701-chip]').forEach(x=>{const on=Number(x.dataset.pp701Chip)===j;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))});
    const chip=graph.querySelector(`[data-pp701-chip="${j}"]`),point=graph.querySelector(`[data-pp701-point="${j}"]`),canvas=graph.querySelector('[data-pp701-canvas]'),scroller=graph.querySelector('.pp701-point-scroll');if(!chip)return;
    const value=graph.querySelector('[data-pp701-focus-value]'),date=graph.querySelector('[data-pp701-focus-date]'),source=graph.querySelector('[data-pp701-focus-source]'),note=graph.querySelector('[data-pp701-focus-note]');if(value)value.textContent=chip.dataset.value||'—';if(date)date.textContent=chip.dataset.date||'—';if(source){const key=sourceKey(chip.dataset.source);source.className='pp701-source '+key;source.textContent=sourceName(key)}if(note){note.textContent=chip.dataset.note||'';note.hidden=!chip.dataset.note}if(point&&canvas)canvas.scrollTo({left:Math.max(0,Number(point.dataset.pp701X)-canvas.clientWidth/2),behavior:'smooth'});if(scroller){const left=chip.offsetLeft-(scroller.clientWidth-chip.offsetWidth)/2;scroller.scrollTo({left:Math.max(0,left),behavior:'smooth'})}
  };
  W.publicProgressChartPointV326=W.publicProgressWeightPointV327;

  function clientNotificationPrefs(){
    const prefs=data?.notificationPreferences||{},defaults=data?.notificationDefaults||{},ui=W.UNVRSLNotificationSettings;
    const kinds=[["before","За 3 часа до занятия"],["after","После тренировки"],["recovery","Дни восстановления"],["checkin","Чек-ин · Пн 09:00, повтор 21:00"],["weight","Взвешивание"],["records","Новые замеры и силовые"],["inactivity","После перерыва"]];
    const toggle=([k,label])=>'<label class="pp726-toggle"><span>'+label+'</span><input type="checkbox" id="pp726-'+k+'" '+(prefs[k]!==false?'checked':'')+'></label>';
    const inheritedTone=!Array.isArray(prefs.tone_styles)&&(!prefs.tone||prefs.tone==='trainer'),inheritedTime=!ui.clock(prefs.workout_morning_time,null);
    const styles=inheritedTone?ui.select(defaults.tone_styles,defaults.tone):ui.select(prefs.tone_styles,prefs.tone);
    return '<div class="pp726-notify"><h3>Типы уведомлений</h3>'+toggle(['morning','Утром в день тренировки'])+
      ui.timeInput('pp726-morning-time','pp726-morning',inheritedTime?defaults.workout_morning_time:prefs.workout_morning_time,{enabled:prefs.morning!==false,inheritId:'pp726-inherit-time',inherited:inheritedTime,suffix:'по Иркутску'})+
      kinds.map(toggle).join('')+'<h3>Стиль сообщений</h3>'+ui.choices('pp726',styles,{allowInherit:true,inherit:inheritedTone})+
      '<label class="pp726-field">Пауза по (включительно)<input type="date" id="pp726-pause" value="'+E(prefs.pause||'')+'"></label><p class="muted">Учитываются также настройки и расписание тренера. Ночью плановые сообщения не отправляются.</p><button class="ufb-main" type="button" onclick="publicNotificationPrefsV726()">Сохранить</button></div>';
  }
  W.publicNotificationPrefsV726=async()=>{
    if(previewView){W.toast?.('Предпросмотр: настройки не сохранены');return}
    const ui=W.UNVRSLNotificationSettings,group=D.getElementById('pp726-styles'),inherit=ui.hasInheritedStyles(group),styles=ui.selected(group);
    if(!inherit&&!styles.length)return W.toast?.('Выбери хотя бы один стиль сообщений');
    const time=D.getElementById('pp726-inherit-time')?.checked?null:D.getElementById('pp726-morning-time')?.value;
    if(time!==null&&!ui.validClock(time))return W.toast?.('Выбери время напоминания с 07:00 до 21:59');
    const old=data?.notificationPreferences||{},wasInherited=!Array.isArray(old.tone_styles)&&(!old.tone||old.tone==='trainer');
    const preferences={tone:old.tone||'trainer',workout_morning_time:time,pause:D.getElementById('pp726-pause')?.value||null};
    if(inherit){preferences.tone='trainer';preferences.tone_styles=null;}
    else if(wasInherited||styles.join(',')!==ui.select(old.tone_styles,old.tone).join(',')){preferences.tone=ui.legacyTone(styles);preferences.tone_styles=styles;}
    for(const k of ["morning","before","after","recovery","checkin","weight","records","inactivity"])preferences[k]=D.getElementById('pp726-'+k)?.checked===true;
    try{const r=await bounded(fetch('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'notification_preferences',launch,initData,preferences})}),12000);const b=await r.json();if(!r.ok||!b.preferences)throw Error('Не удалось сохранить настройки');data.notificationPreferences=b.preferences;W.toast?.('Настройки сохранены');W.publicCabinetSettingsV715()}catch(error){W.alert?.(error.message)}
  };
  function viewControls(){return `<details class="pp-cabinet-settings"><summary>Настройки кабинета <span>⌄</span></summary>${websiteView?'<div class="pp-view-tools"><div><b>Личный доступ</b><small>Для уведомлений попроси тренера отправить Telegram-ссылку.</small></div><button type="button" onclick="window.location.reload()">Обновить</button></div>':`<div class="pp-view-tools"><div><b>Уведомления</b><small>${previewView&&data?.previewNotifyKnown!==true?'Статус уведомлений не подтверждён':notifyEnabled?'Новые записи приходят в Telegram':'Новые записи без уведомлений'}</small></div><button type="button" onclick="publicProgressViewSettings()">${notifyEnabled?'Выключить':'Включить'}</button></div>${clientNotificationPrefs()}<div class="pp-view-links"><button type="button" onclick="publicProgressRefresh()">Обновить</button><a href="https://t.me/unvrsl_fit_bot?startapp" onclick="return publicProgressFullApp(event)">Полная версия ›</a></div>`}</details>`;}
  W.publicProgressSection=(e,id)=>{e.preventDefault();D.getElementById(id)?.scrollIntoView?.({behavior:'smooth',block:'start'});return false};
  W.publicProgressFullApp=e=>{if(previewView){e.preventDefault();W.toast?.('Предпросмотр: переход в полную версию отключён');return false}if(W.Telegram?.WebApp?.initData){e.preventDefault();const u=new URL('index.html',W.location.href);u.search='?telegram=1&full=1';u.hash='';W.location.assign(u.href);return false}return true};
  W.publicFeedbackV710=(kind)=>{
    if(!telegramView&&!previewView)return;
    if(previewView&&kind!=='weekly'){
      W.modal?.('<div class="ufb-root"><p class="ufb-status">Предпросмотр. Ответы не отправляются.</p><button class="ufb-main" onclick="closeModal()">Как прошла тренировка?</button><button class="ufb-secondary" onclick="publicFeedbackV710(\'weekly\')">Еженедельный чек-ин</button><button class="ufb-secondary" onclick="closeModal()">Задать вопрос</button></div>');
      const title=D.getElementById('mpPublicTitle');if(title)title.textContent='Связь с тренером';return
    }
    W.UNVRSLFeedback.setOfflineRequest(feedbackRequest);
    if(kind==='weekly')W.UNVRSLFeedback.openOfflineWeekly();else W.UNVRSLFeedback.openOffline()
  };
  async function viewRequest(action,notify=false){
    if(viewBusy||entrySaving)return;viewBusy=true;
    try{
      const r=await bounded(fetch('https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,launch,initData,notify,consent:action==='activate'})}),12000);
      const b=await r.json();if(!r.ok||b.error)throw Error(b.error||'service_unavailable');
      if(b.activation_required){root.innerHTML='<section class="pp-panel pp-view-activate"><div class="pp-kicker">UNVRSL FIT</div><h2>Твой личный прогресс</h2><p>Привяжи этот Telegram-аккаунт к карточке, чтобы смотреть результаты тренера и добавлять свои записи. Записи тренера остаются защищёнными.</p><label><input id="ppNotifyConsent" type="checkbox"> Получать уведомления о новых силовых результатах, весе и замерах в Telegram</label><button class="pp-primary" onclick="publicProgressActivate()">Открыть личный кабинет</button></section>';return}
      if(!b.data)throw Error('link_invalid');
      data=b.data;notifyEnabled=b.notify_enabled===true;shareHash='telegram:'+launch;render(b.updated_at);if(action==='read'&&feedbackStatus!=='loading')loadWeeklyStatus();if(D.getElementById('ppCabinetSettingsV715'))W.publicCabinetSettingsV715();
    }catch(e){data=null;fail(e.message==='link_invalid'?'Ссылка отозвана или уже привязана к другому Telegram.':e.message==='invalid_telegram_proof'?'Закрой и заново открой ссылку в Telegram.':'Не удалось загрузить прогресс. Проверь подключение.',e.message==='link_invalid')}
    finally{viewBusy=false;W.__unvrslProgressFinish?.()}
  }
  async function requestNotificationPermission(wanted){if(!wanted)return false;const app=W.Telegram?.WebApp;if(app?.initDataUnsafe?.user?.allows_write_to_pm===true)return true;if(!app?.requestWriteAccess)return false;return new Promise(resolve=>{let done=false;const finish=v=>{if(done)return;done=true;W.clearTimeout(timer);resolve(v===true)};const timer=W.setTimeout(()=>finish(false),30000);try{app.requestWriteAccess(finish)}catch{finish(false)}})}
  W.publicProgressActivate=async()=>{const wanted=!!D.getElementById('ppNotifyConsent')?.checked;const notify=await requestNotificationPermission(wanted);await viewRequest('activate',notify)};
  W.publicProgressViewSettings=async()=>{if(previewView){notifyEnabled=!notifyEnabled;if(data)data.previewNotifyKnown=true;const panel=D.querySelector('.pp-cabinet-settings');if(panel){panel.outerHTML=viewControls();D.querySelector('.pp-cabinet-settings').open=true}W.toast?.('Предпросмотр: настройки клиента не изменены');return}const notify=await requestNotificationPermission(!notifyEnabled);await viewRequest('settings',notify)};
  W.publicProgressRefresh=()=>{if(previewView){W.toast?.('Предпросмотр: данные на момент открытия');return}return viewRequest('read')};
  function telegramCredentials(){
    const p=new URLSearchParams(W.location.search),h=new URLSearchParams(W.location.hash.replace(/^#/,''));initData=W.Telegram?.WebApp?.initData||h.get('tgWebAppData')||p.get('tgWebAppData')||'';launch=new URLSearchParams(initData).get('start_param')||'';
    return /^ufp_[A-Za-z0-9_-]{43}$|^ufpv_[a-f0-9]{32}$/.test(launch);
  }
  (async()=>{
    try{
      if(previewView){if(W.parent===W)return fail('Предпросмотр доступен из карточки тренера.',true);W.addEventListener('message',event=>{if(event.origin!==W.location.origin||event.source!==W.parent||!['UNVRSL_CLIENT_PREVIEW_V700','UNVRSL_CLIENT_PREVIEW_V702'].includes(event.data?.type)||!event.data?.snapshot?.client)return;data=event.data.snapshot;feedbackStatus='idle';notifyEnabled=event.data.notifyEnabled===true;shareHash='trainer-preview';mealStorageKey='';render(data.generatedAt);W.__unvrslProgressFinish?.();W.parent.postMessage({type:'UNVRSL_CLIENT_PREVIEW_RENDERED',release:PUBLIC_RELEASE},W.location.origin)});W.parent.postMessage({type:'UNVRSL_CLIENT_PREVIEW_READY',release:PUBLIC_RELEASE},W.location.origin);return;}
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




