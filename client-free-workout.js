'use strict';
(()=>{
  const W=window,D=document;if(W.__unvrslFreeWorkoutV335)return;W.__unvrslFreeWorkoutV335=true;W.__unvrslClientFreeWorkoutV334=true;
  const E=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const N=v=>WorkoutDomain.number(v);
  const userId=()=>String(W.cloud?.user?.id||(W.__unvrslDesignPreview?'beta-local':st.accountOwnerId||'local'));
  const canUse=()=>!!userId();
  let challengeDraftTicket=null;
  const draft=()=>{if(!st.clientFreeWorkoutDraftV334||typeof st.clientFreeWorkoutDraftV334!=='object')st.clientFreeWorkoutDraftV334={};const id=userId();if(!Array.isArray(st.clientFreeWorkoutDraftV334[id]))st.clientFreeWorkoutDraftV334[id]=[];return st.clientFreeWorkoutDraftV334[id]};
  const persist=()=>{try{save()}catch(_){ }};
  const norm=v=>String(v??'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[‐‑‒–—-]+/g,' ').replace(/[()·•:]+/g,' ').replace(/\s+/g,' ').trim();
  function catalogItems(){
    const source=typeof W.catalogRecords==='function'?W.catalogRecords():W.UNVRSL_EXERCISES||[];
    const seen=new Set();
    return (Array.isArray(source)?source:[]).map(e=>{
      const name=String(e.strictName||(typeof W.ruExerciseName==='function'?W.ruExerciseName(e.n):e.n)||'').trim();
      const id=String(e.id||e.rawId||workoutRegistry.identity({n:name})||'');
      if(!name||!id||seen.has(id))return null;seen.add(id);
      const body=typeof BP_RU==='object'?BP_RU[e.bp]||e.bp:e.bp;
      const equipment=typeof EQ_RU==='object'?EQ_RU[e.eq]||e.eq:e.eq;
      const target=typeof W.ruTarget==='function'?W.ruTarget(e.tg):e.tg;
      const aliases=W.UNVRSL_EXERCISE_REGISTRY_V331?.aliases?.(name)||[];
      return{id,name,kind:e.bp==='cardio'||!!e.cardioMachine?'cardio':'strength',cardioMachineId:e.cardioMachine?.id||null,body:String(body||''),equipment:String(equipment||''),target:String(target||''),search:norm([name,e.n,e.sourceName,...(Array.isArray(e.aliases)?e.aliases:[]),...aliases,body,equipment,target].join(' '))};
    }).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  }
const isTimed=x=>x?.kind==='conditioning';
 const groupName=n=>n===2?'Суперсет':n===3?'Трисет':'Гигантский сет';
 const countLabel=()=>{const a=draft(),n=a.reduce((sum,x)=>sum+(isTimed(x)?0:x.kind==='group'?x.group.items.length:1),0),b=a.filter(isTimed).length;return [n?n+' упр.':'',b?b+' блока':''].filter(Boolean).join(' · ')||'0 упр.'};
 const addDraft=x=>{const a=draft(),i=a.findIndex(isTimed);if(isTimed(x)||i<0)a.push(x);else a.splice(i,0,x)};
 function blockEdit(i,type){const x=i==null?null:draft()[i];const saveBlock=entry=>{if(i==null)addDraft(entry);else if(draft()[i])draft()[i]=entry;persist();builder()};if(type==='group'){if(!W.openFreeExerciseGroup)return W.toast('Редактор ещё загружается');return W.openFreeExerciseGroup(x?.group,g=>saveBlock({id:g.id,name:g.n,kind:'group',group:g}),builder)}if(!W.openFreeConditioning)return W.toast('Таймер ещё загружается');W.openFreeConditioning(type,x?.config,c=>saveBlock({id:c.id,name:c.title,kind:'conditioning',config:c}),builder)}
 W.cfwBlockOpen=(type)=>blockEdit(null,type);
 function rowTools(x,i,items){const disabled=j=>!items[j]||isTimed(items[j])!==isTimed(x)?'disabled':'';return `<div class="cfw-row-tools"><button type="button" onclick="clientFreeWorkoutMoveV334(${i},-1)" ${disabled(i-1)} aria-label="Переместить выше">↑</button><button type="button" onclick="clientFreeWorkoutMoveV334(${i},1)" ${disabled(i+1)} aria-label="Переместить ниже">↓</button><button type="button" class="cfw-remove" onclick="clientFreeWorkoutRemoveV334(${i})" aria-label="Удалить ${E(x.name)}">×</button></div>`}
 function rows(){
  const items=draft();
  const identity=x=>x.kind==='cardio'||!!(W.UNVRSLCardio?.lookup(x.name)?.cardioMachine);
  if(!items.length)return '<div class="cfw-empty">Пока нет упражнений.</div>';
  return items.map((x,i)=>{
    const cardio=identity(x);
    if(x.kind==='group'||isTimed(x)){const g=x.group,c=x.config,group=!!g,title=group?groupName(g.items.length):W.ConditioningClock.TYPES[c.type],sub=group?`${g.rounds} кр. · RPE ${g.rpe??8} / RIR ${Number((10-Number(g.rpe??8)).toFixed(1))} · отдых ${g.rest} сек`: `${Math.floor(c.total/60)}:${String(c.total%60).padStart(2,'0')} · ${c.stations.length} ст.`,lines=group?g.items.map((a,j)=>`${String.fromCharCode(65+j)} · ${E(a.n)}<small>${g.itemSettings[j].r} повт. · ${g.itemSettings[j].w} кг</small>${j<g.items.length-1?`<small class="cfw-transition">↓ ${g.itemSettings[j].transitionSec} сек</small>`:''}`).join(''):c.stations.map(a=>`${E(a.name)}<small>${E(a.target)}</small>`).join('');return `<article class="cfw-row cfw-draft-card cfw-block"><span class="cfw-row-icon">${String(i+1).padStart(2,'0')}</span><button type="button" class="cfw-row-info" onclick="clientFreeWorkoutEditV334(${i})"><small>${group?'Связка':'На время'}</small><b>${E(title)}</b><span>${E(sub)}</span><div class="cfw-block-lines">${lines}</div></button>${rowTools(x,i,items)}</article>`}
    const cfg=x.cardio||{durationMin:30,mode:'steady',intensity:'moderate'};
    const data=cardio
      ? W.UNVRSLCardio?.summary({n:x.name,cardio:cfg,cardioMachineId:x.cardioMachineId})||(cfg.mode==='calories'?`Цель ${cfg.targetKcal||'–'} ккал`:cfg.mode==='distance'?`Цель ${cfg.distanceKm||'–'} км`:`${cfg.durationMin||30} мин`)
      : `${x.sets} × ${x.repMin===x.repMax?x.repMin:`${x.repMin}–${x.repMax}`} · ${x.weightMode==='auto'?'Автовес':WorkoutDomain.setLabel({exerciseId:x.exerciseId,n:x.name},{w:x.weight,r:x.repMin},workoutRegistry).split(' × ')[0]} · RPE ${String(x.rpe).replace('.',',')} · RIR ${String(x.rir??Math.max(0,10-Number(x.rpe))).replace('.',',')}`;
    return `<article class="cfw-row cfw-draft-card" data-cfw-id="${E(x.id)}"><span class="cfw-row-icon" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><button type="button" class="cfw-row-info" onclick="clientFreeWorkoutEditV334(${i})"><small>${cardio?'Кардио':'Силовое'}</small><b>${E(x.name)}</b><span>${E(data)}</span></button>${rowTools(x,i,items)}</article>`;
  }).join('');
}
    let selectedExercise=null,editingIndex=null,chooseCurrent=null,activeEditor=null,resumeFocus=false,liveBusy=false;
function builder(active=null){
  activeEditor=active;
  selectedExercise=null;editingIndex=null;chooseCurrent=null;
  let items=null,filter='all';
  W.modal?.(`<div class="sheet-grabber"></div>
    <h2>${active?'Добавить упражнение':challengeDraftTicket?'Свободный вызов Аркады':'Собрать тренировку'}</h2>${!active&&challengeDraftTicket?'<p class="cfw-note">Необязательная тренировка. Награда за реальный зачёт, не за объём. Сохрани нагрузку в пределах своего плана; при усталости пропусти.</p>':''}${active?'':`<div class="bt-template-bar"><button type="button" class="btn" onclick="cfwTemplateOpen()">Мои шаблоны <span>›</span></button></div>`}
    <details class="cfw-add-panel" id="cfwAddPanel" ${active||!draft().length?'open':''}>
    <summary><span id="cfwAddPanelLabel">＋ Добавить упражнение</span><span class="cfw-add-chevron" aria-hidden="true">⌄</span></summary>
    <section class="cfw-surface cfw-pick">
      <div id="cfwSearchBox"><input id="cfwExercise" type="search" placeholder="Найти упражнение..." autocomplete="off" aria-label="Поиск упражнения"><div class="bt-tabs" id="cfwFilters"><button type="button" data-bt-filter="all" aria-pressed="true">Все</button><button type="button" data-bt-filter="recent" aria-pressed="false">Недавние</button><button type="button" data-bt-filter="favorite" aria-pressed="false">Избранное</button></div><div class="cfw-picker-meta" id="cfwPickerCount">Выбери упражнение</div><div id="cfwResults" class="cfw-picker-results" hidden role="listbox" aria-label="Упражнения"></div></div>
      <div id="cfwSelected" class="cfw-selected" hidden><div><small id="cfwSelectedType">Силовое</small><b id="cfwSelectedName"></b></div><button type="button" id="cfwChange">Изменить</button></div>
    </section>
    <section id="cfwStrengthBox" class="cfw-surface" hidden>
      <div class="cfw-section-title"><b>Силовая нагрузка</b></div>
      <div class="cfw-form"><label><span>Подходы</span><input id="cfwSets" type="number" inputmode="numeric" min="1" max="12" value="3"></label><div class="cfw-reps-field" role="group" aria-label="Повторения"><span>Повторения</span><div class="cfw-reps-range"><input id="cfwRepMin" type="number" inputmode="numeric" min="1" max="100" value="8" aria-label="Повторения от"><span aria-hidden="true">–</span><input id="cfwRepMax" type="number" inputmode="numeric" min="1" max="100" value="12" aria-label="Повторения до"></div></div><div class="cfw-effort-field" role="group" aria-label="Интенсивность"><span>Интенсивность</span><div class="cfw-effort-range"><label><small>RPE</small><input id="cfwRpe" type="number" inputmode="decimal" min="6" max="10" step="0.5" value="8" aria-label="RPE"></label><span class="cfw-effort-divider" aria-hidden="true"></span><label><small>RIR</small><input id="cfwRir" type="number" inputmode="decimal" min="0" max="4" step="0.5" value="2" aria-label="RIR"></label></div></div><label><span>Рабочий вес</span><input id="cfwWeight" type="number" inputmode="decimal" min="0" max="999" step="any" value="0"></label><label><span>Отдых, сек</span><input id="cfwRest" type="number" inputmode="numeric" min="15" max="600" step="15" value="90"></label></div>
      <label class="cfw-mode-field"><span>Подбор веса</span><select id="cfwWeightMode"><option value="manual">Задать вручную</option><option value="auto">Автоматически по истории</option></select></label><p class="cfw-note" id="cfwWeightNote">Для упражнений с собственным весом можно указать 0 кг.</p>
    </section>
    <section id="cfwCardioBox" class="cfw-surface" hidden>
      <div class="cfw-section-title"><b>Кардионагрузка</b></div>
      <div class="cfw-form"><label class="cfw-wide"><span>Режим</span><select id="cfwCardioMode"><option value="steady">Непрерывное кардио</option><option value="interval">Интервальное кардио</option><option value="distance">По дистанции</option><option value="calories">По калориям</option></select></label>
      <label class="cfw-wide" id="cfwCardioMinutesBox"><span>Время, мин</span><input id="cfwCardioMinutes" type="number" inputmode="decimal" min="1" max="1440" step="0.5" value="30"></label>
      <label class="cfw-wide" id="cfwCardioDistanceGoalBox" hidden><span>Целевая дистанция, км</span><input id="cfwCardioDistanceGoal" type="number" inputmode="decimal" min="0.01" max="1000" step="0.01" placeholder="Например, 5"></label>
      <label class="cfw-wide" id="cfwCardioCaloriesGoalBox" hidden><span>Цель, ккал</span><input id="cfwCardioTargetKcal" type="number" inputmode="numeric" min="1" max="10000" step="1" placeholder="Например, 300"></label>
      <label class="cfw-wide"><span>Интенсивность</span><select id="cfwCardioIntensity"><option value="light">Лёгкая</option><option value="moderate" selected>Умеренная</option><option value="vigorous">Высокая</option></select></label></div>
      <div id="cfwCardioIntervalFields" class="cfw-form cfw-interval-form" hidden><label><span>Раундов</span><input id="cfwCardioRounds" type="number" inputmode="numeric" min="1" max="100" value="8"></label><label><span>Работа, сек</span><input id="cfwCardioWork" type="number" inputmode="numeric" min="1" max="3600" value="30"></label><label><span>Отдых, сек</span><input id="cfwCardioRest" type="number" inputmode="numeric" min="0" max="3600" value="60"></label></div>
      <details class="cfw-more"><summary>Дополнительные показатели</summary><div class="cfw-form">
        <label><span>Дистанция, км</span><input id="cfwCardioDistance" type="number" inputmode="decimal" min="0" max="1000" step=".01"></label>
        <label><span>Скорость, км/ч</span><input id="cfwCardioSpeed" type="number" inputmode="decimal" min="0" max="40" step=".1"></label>
        <label><span>Наклон, %</span><input id="cfwCardioIncline" type="number" inputmode="decimal" min="0" max="25" step=".5"></label>
        <label><span>Сопротивление</span><input id="cfwCardioResistance" type="number" inputmode="decimal" min="0" max="100"></label>
        <label><span>Мощность, Вт</span><input id="cfwCardioPower" type="number" inputmode="numeric" min="0" max="3000"></label>
        <label><span>Пульс, уд/мин</span><input id="cfwCardioHr" type="number" inputmode="numeric" min="0" max="250"></label>
        <label><span>Калории с тренажёра</span><input id="cfwCardioKcal" type="number" inputmode="numeric" min="0" max="10000"></label>
        <label><span>Масса тела, кг</span><input id="cfwCardioMass" type="number" inputmode="decimal" min="0" max="500" step=".1"></label>
      </div></details><p class="cfw-note">Калории рассчитываются приблизительно по MET или берутся из показаний тренажёра.</p>
    </section>
    <button id="cfwAdd" class="btn primary full cfw-add" onclick="clientFreeWorkoutAddV334()" disabled>Добавить в тренировку</button>
    </details>
    ${active?'':`<div class="cfw-format-grid"><button type="button" class="btn" onclick="cfwBlockOpen('group')">＋ Связка<small>2–5 упражнений</small></button><details class="cfw-timed-menu"><summary>＋ На время<small>4 формата</small></summary><div>${['AMRAP','EMOM','HIIT','FORTIME'].map(t=>`<button type="button" class="btn" onclick="cfwBlockOpen('${t}')">${W.ConditioningClock?.TYPES[t]||t}</button>`).join('')}</div></details></div>
    <section class="cfw-draft" aria-label="Упражнения тренировки">
      <div class="cfw-section-title"><b>Твоя тренировка</b><span id="cfwDraftCount" aria-live="polite">${countLabel()}</span></div>
      <div id="cfwRows" class="cfw-rows">${rows()}</div><p class="cfw-note" id="cfwOrderNote" ${draft().some(isTimed)?'':'hidden'}>Интервальные блоки выполняются отдельно после силовой части.</p>
    </section>`}`,
    active?`<button class="btn full" onclick="clientFreeWorkoutManageActiveV799()">Назад</button>`:`<div class="cfw-actions"><button class="btn cfw-clear" onclick="clientFreeWorkoutClearV334()"${draft().length?'':' disabled'}>Очистить</button><button id="cfwStartWorkout" type="button" class="btn primary" onclick="clientFreeWorkoutStartV334()"${st.current||draft().length?'':' disabled'}>${st.current?'Продолжить тренировку':'Начать тренировку'}</button></div>`);
  const input=D.getElementById('cfwExercise'),results=D.getElementById('cfwResults'),count=D.getElementById('cfwPickerCount'),chosen=D.getElementById('cfwSelected');
  if(!input||!results)return;
  let visible=[];
  const render=()=>{
    const q=norm(input.value);
    if(!W.BetaTraining&&q.length<2){visible=[];results.hidden=true;return}items ||= catalogItems();const pool=W.BetaTraining?.list(items,filter)||items;visible=pool.filter(item=>!q||item.search.includes(q)||q.split(' ').every(token=>item.search.includes(token))).slice(0,q?35:20);
    count.textContent=visible.length?`Найдено: ${visible.length}${visible.length===35?' · уточни запрос':''}`:'Ничего не найдено';
    results.hidden=false;
    results.innerHTML=visible.map((item,i)=>`<div class="bt-pick-row"><button type="button" class="cfw-picker-option" role="option" data-cfw-index="${i}"><b>${E(item.name)}</b><small>${E(item.kind==='cardio'?'Кардио':[item.body,item.equipment].filter(Boolean).join(' · '))}</small></button><button type="button" class="bt-favorite" data-cfw-fav="${i}" aria-label="Избранное: ${E(item.name)}" aria-pressed="${W.BetaTraining?.favorite(item.name)||false}">${W.BetaTraining?.favorite(item.name)||false?'★':'☆'}</button></div>`).join('')||'<p class="bt-empty">Здесь пока нет упражнений</p>';
  };
  const choose=item=>{
    if(!item)return;
    selectedExercise=item;input.value=item.name;results.hidden=true;
    D.getElementById('cfwSearchBox').hidden=true;chosen.hidden=false;D.getElementById('cfwSelectedName').textContent=item.name;D.getElementById('cfwSelectedType').textContent=item.kind==='cardio'?'Кардио':'Силовое';
    D.getElementById('cfwStrengthBox').hidden=item.kind==='cardio';
    D.getElementById('cfwCardioBox').hidden=item.kind!=='cardio';
    D.getElementById('cfwAdd').disabled=false;
    if(item.kind!=='cardio'){
      const exercise=workoutRegistry.resolve({exerciseId:item.id,n:item.name});
      if(exercise)D.getElementById('cfwWeight').step=WorkoutDomain.profile(exercise,workoutRegistry,st.exerciseWeightProfiles||{}).step||'any';
    }
  };
  chooseCurrent=choose;
  D.getElementById('cfwFilters')?.addEventListener('click',event=>{const b=event.target.closest('[data-bt-filter]');if(!b)return;filter=b.dataset.btFilter;for(const x of b.parentNode.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));render()});
  results.addEventListener('click',event=>{const fav=event.target.closest('[data-cfw-fav]');if(fav?.dataset?.cfwFav!=null){const item=visible[Number(fav.dataset.cfwFav)];if(item){W.BetaTraining?.toggle(item.name);render()}return}const button=event.target.closest('[data-cfw-index]');if(button)choose(visible[Number(button.dataset.cfwIndex)])});
  let frame=0;const flushSearch=()=>{if(frame)W.cancelAnimationFrame?.(frame);frame=0;if(input.isConnected!==false)render()};input.addEventListener('input',()=>{selectedExercise=null;chosen.hidden=true;D.getElementById('cfwAdd').disabled=true;visible=[];results.hidden=true;if(frame)W.cancelAnimationFrame?.(frame);if(typeof W.requestAnimationFrame==='function')frame=W.requestAnimationFrame(flushSearch);else flushSearch()});
  input.addEventListener('keydown',event=>{if(event.key==='Enter'){if(frame)flushSearch();if(visible.length){event.preventDefault();choose(visible[0]);input.blur()}}});
  D.getElementById('cfwChange')?.addEventListener('click',()=>{selectedExercise=null;chosen.hidden=true;D.getElementById('cfwSearchBox').hidden=false;D.getElementById('cfwStrengthBox').hidden=true;D.getElementById('cfwCardioBox').hidden=true;D.getElementById('cfwAdd').disabled=true;input.value='';render();input.focus({preventScroll:true})});
  D.getElementById('cfwCardioMode')?.addEventListener('change',()=>{
    const interval=D.getElementById('cfwCardioMode').value==='interval';
    D.getElementById('cfwCardioIntervalFields').hidden=!interval;
    const mode=D.getElementById('cfwCardioMode').value;
    D.getElementById('cfwCardioMinutesBox').hidden=mode!=='steady';
    D.getElementById('cfwCardioDistanceGoalBox').hidden=mode!=='distance';
    D.getElementById('cfwCardioCaloriesGoalBox').hidden=mode!=='calories';
  });
  const rpeInput=D.getElementById('cfwRpe'),rirInput=D.getElementById('cfwRir');
  const synchronizeEffort=(edited,other,reverse=false)=>{
    const raw=String(edited?.value??'').trim().replace(',','.');
    if(raw==='')return;
    const number=Number(raw);
    if(!Number.isFinite(number))return;
    const low=reverse?0:6,high=reverse?4:10;
    const bounded=Math.max(low,Math.min(high,Math.round(number*2)/2));
    other.value=String(Number((10-bounded).toFixed(1)));
    if(String(edited.value)!==String(bounded)&&Number(edited.value)!==bounded)edited.value=String(bounded);
  };
  rpeInput?.addEventListener('change',()=>synchronizeEffort(rpeInput,rirInput));
  rirInput?.addEventListener('change',()=>synchronizeEffort(rirInput,rpeInput,true));
  rpeInput?.addEventListener('input',()=>synchronizeEffort(rpeInput,rirInput));
  rirInput?.addEventListener('input',()=>synchronizeEffort(rirInput,rpeInput,true));
  D.getElementById('cfwWeightMode')?.addEventListener('change',()=>{
    const auto=D.getElementById('cfwWeightMode').value==='auto';
    D.getElementById('cfwWeight').disabled=auto;
    D.getElementById('cfwWeightNote').textContent=auto?'Если истории нет, после запуска появится «Тестовые подходы»: 1–3 пробы с весом, повторениями и RIR. Сохраним расчёт для следующих тренировок.':'Для упражнений с собственным весом можно указать 0 кг.';
  });
  render();
}
    function readNumber(id,fallback,min,max){const n=N(D.getElementById(id)?.value);return n==null?fallback:Math.max(min,Math.min(max,n))}
  W.clientFreeWorkoutOpenV334=()=>{challengeDraftTicket=null;return builder()};
  W.clientFreeWorkoutChallengeV842=ticket=>{if(!W.UNVRSLArcade?.challengeDraftAllowed(ticket))return W.toast?.('Испытание недоступно');challengeDraftTicket={...ticket};return builder()};
  W.cfwBuilderBackV842=()=>builder();
  function refreshRows(){const list=D.getElementById('cfwRows'),count=D.getElementById('cfwDraftCount');if(!list)return;list.innerHTML=rows();if(count)count.textContent=countLabel();const note=D.getElementById('cfwOrderNote');if(note)note.hidden=!draft().some(isTimed);D.querySelectorAll('.cfw-actions .btn').forEach(b=>b.disabled=!draft().length&&!(b.id==='cfwStartWorkout'&&st.current));}
  W.clientFreeWorkoutMoveV334=function(i,delta){const a=draft(),j=i+delta;if(!a[i]||!a[j]||isTimed(a[i])!==isTimed(a[j]))return;[a[i],a[j]]=[a[j],a[i]];if(editingIndex===i)editingIndex=j;else if(editingIndex===j)editingIndex=i;persist();refreshRows()};
  W.clientFreeWorkoutCancelEditV334=function(){builder()};
  W.clientFreeWorkoutEditV334=function(i){const x=draft()[i];if(!x)return;if(x.kind==='group'||isTimed(x))return blockEdit(i,x.kind==='group'?'group':x.config.type);if(!chooseCurrent)return;editingIndex=i;const panel=D.getElementById('cfwAddPanel');panel.open=true;chooseCurrent({id:x.exerciseId,name:x.name,kind:x.kind,cardioMachineId:x.cardioMachineId});const set=(id,v)=>{const el=D.getElementById(id);if(el)el.value=v??''};if(x.kind==='cardio'){const c=x.cardio||{};for(const [id,k] of Object.entries({cfwCardioMode:'mode',cfwCardioIntensity:'intensity',cfwCardioMinutes:'durationMin',cfwCardioDistanceGoal:'distanceKm',cfwCardioTargetKcal:'targetKcal',cfwCardioRounds:'rounds',cfwCardioWork:'workSeconds',cfwCardioRest:'restSeconds',cfwCardioDistance:'distanceKm',cfwCardioSpeed:'speedKmh',cfwCardioIncline:'inclinePct',cfwCardioResistance:'resistance',cfwCardioPower:'powerWatts',cfwCardioHr:'heartRate',cfwCardioKcal:'reportedKcal',cfwCardioMass:'weightKg'}))set(id,c[k]);D.getElementById('cfwCardioMode').dispatchEvent(new Event('change'));}else{for(const [id,k] of Object.entries({cfwSets:'sets',cfwRepMin:'repMin',cfwRepMax:'repMax',cfwRpe:'rpe',cfwRir:'rir',cfwWeight:'weight',cfwRest:'rest',cfwWeightMode:'weightMode'}))set(id,x[k]);D.getElementById('cfwWeightMode').dispatchEvent(new Event('change'));}D.getElementById('cfwAdd').textContent='Сохранить изменения';D.getElementById('cfwAddPanelLabel').textContent='Редактировать упражнение';if(!D.getElementById('cfwCancelEdit')){const b=D.createElement('button');b.id='cfwCancelEdit';b.type='button';b.className='btn full';b.textContent='Отмена';b.onclick=W.clientFreeWorkoutCancelEditV334;D.getElementById('cfwAdd').after(b);}panel.scrollIntoView({block:'start',behavior:'smooth'})};
  W.clientFreeWorkoutAddV334=function(){
  const selected=selectedExercise,active=activeEditor;let entry=null;
  if(!selected)return W.toast?.('Выбери упражнение из списка');
  const common={id:editingIndex!=null?draft()[editingIndex]?.id:`cfw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`,name:selected.name,exerciseId:selected.id,kind:selected.kind};
  const put=x=>{if(active){entry=x;return}if(editingIndex!=null&&draft()[editingIndex])draft()[editingIndex]=draft()[editingIndex].kind===x.kind?{...draft()[editingIndex],...x}:x;else addDraft(x)};
  if(selected.kind==='cardio'){
    const value=id=>D.getElementById(id)?.value;
    const positiveOptional=(id,max)=>{const n=N(value(id));return n==null||n<=0?null:Math.min(n,max)};
    const zeroOptional=(id,max)=>{const raw=value(id);const n=N(raw);return raw==null||raw===''||n==null?null:Math.max(0,Math.min(n,max))};
    const mode=value('cfwCardioMode')||'steady';
    const cardio={mode,intensity:value('cfwCardioIntensity')||'moderate',durationMin:mode==='steady'?positiveOptional('cfwCardioMinutes',1440):null,targetKcal:mode==='calories'?positiveOptional('cfwCardioTargetKcal',10000):null,rounds:Math.round(readNumber('cfwCardioRounds',8,1,100)),workSeconds:Math.round(readNumber('cfwCardioWork',30,1,3600)),restSeconds:Math.round(readNumber('cfwCardioRest',60,0,3600)),distanceKm:mode==='distance'?positiveOptional('cfwCardioDistanceGoal',1000):positiveOptional('cfwCardioDistance',1000),speedKmh:positiveOptional('cfwCardioSpeed',40),inclinePct:zeroOptional('cfwCardioIncline',25),resistance:zeroOptional('cfwCardioResistance',100),powerWatts:positiveOptional('cfwCardioPower',3000),heartRate:positiveOptional('cfwCardioHr',250),reportedKcal:mode==='calories'?null:positiveOptional('cfwCardioKcal',10000),weightKg:positiveOptional('cfwCardioMass',500)};
    if(mode==='steady'&&!cardio.durationMin)return W.toast?.('Укажи длительность кардио');
    if(mode==='distance'&&!cardio.distanceKm)return W.toast?.('Укажи целевую дистанцию');
    if(mode==='calories'&&!cardio.targetKcal)return W.toast?.('Укажи цель в ккал');
    put({...common,cardioMachineId:selected.cardioMachineId,cardio});
  }else{
    const repMin=Math.round(readNumber('cfwRepMin',8,1,100)),repMax=Math.max(repMin,Math.round(readNumber('cfwRepMax',repMin,1,100)));
    const rpe=Math.round(readNumber('cfwRpe',8,6,10)*2)/2;
    put({...common,weightMode:D.getElementById('cfwWeightMode')?.value||'manual',sets:Math.round(readNumber('cfwSets',3,1,12)),repMin,repMax,weight:readNumber('cfwWeight',0,0,999),rpe,rir:Number((10-rpe).toFixed(1)),rest:Math.round(readNumber('cfwRest',90,15,600))});
  }
  if(active){if(entry)return appendActive(active,entry);return}
  W.BetaTraining?.remember(selected.name);persist();
  builder();
};
  W.clientFreeWorkoutRemoveV334=function(index){const i=Number(index);if(!draft()[i])return;draft().splice(i,1);persist();if(editingIndex===i)builder();else{if(editingIndex!=null&&editingIndex>i)editingIndex--;refreshRows()}};
  W.clientFreeWorkoutClearV334=function(){if(!draft().length||!W.confirm('Очистить список упражнений?'))return;draft().splice(0);persist();builder()};
  W.cfwTemplateOpen=function(){const a=W.BetaTraining.templates();W.modal(`<h2>Мои шаблоны</h2><p class="muted small">Сохрани набор упражнений, связок и таймеров для повторного использования.</p>${draft().length?'<div class="field"><label for="btTemplateName">Название нового шаблона</label><input id="btTemplateName" maxlength="60" placeholder="Например, Грудь и спина"></div><button class="btn primary full" onclick="cfwTemplateSave()">Сохранить текущую тренировку</button>':''}<div class="bt-template-list">${a.map(t=>`<div class="bt-template-row"><button class="bt-template-main" onclick="cfwTemplateLoad('${E(t.id)}')"><b>${E(t.name)}</b><small>${t.items.length} блоков · открыть</small></button><button type="button" class="bt-favorite" aria-label="Удалить шаблон" onclick="cfwTemplateRemove('${E(t.id)}')">×</button></div>`).join('')||'<p class="bt-empty">Шаблонов пока нет</p>'}</div>`,`<button class="btn full" onclick="cfwBuilderBackV842()">Назад к тренировке</button>`)};
  W.cfwTemplateSave=function(){try{W.BetaTraining.saveTemplate(D.getElementById('btTemplateName')?.value,draft());W.cfwTemplateOpen();W.toast?.('Шаблон сохранён')}catch(e){W.toast?.(e.message)}};
  W.cfwTemplateLoad=function(id){const t=W.BetaTraining.templates().find(x=>x.id===id);if(!t||draft().length&&!W.confirm('Заменить текущий набор упражнений шаблоном?'))return;draft().splice(0,draft().length,...t.items);persist();builder()};
  W.cfwTemplateRemove=function(id){if(!W.confirm('Удалить шаблон?'))return;W.BetaTraining.removeTemplate(id);W.cfwTemplateOpen()};
  function programEntry(item){
    if(item.kind==='group')return JSON.parse(JSON.stringify(item.group));
    const meta=workoutRegistry.resolve({exerciseId:item.exerciseId,n:item.name})||{};
    const isCardio=item.kind==='cardio'||!!W.UNVRSLCardio?.lookup(item.name)?.cardioMachine;
    if(isCardio){
      const cardio={mode:'steady',intensity:'moderate',durationMin:30,...item.cardio};
       // Remove obsolete effort metrics from saved cardio drafts.
       delete cardio.rpe;delete cardio.rir;
      const durationSec=cardio.mode==='interval'
        ? Math.max(1,Math.round(cardio.rounds||1))*Math.max(1,Math.round(cardio.workSeconds||60))
          +Math.max(0,Math.round((cardio.rounds||1)-1))*Math.max(0,Math.round(cardio.restSeconds||0))
        : cardio.mode==='steady'?Math.round(Math.max(1,Number(cardio.durationMin)||30)*60):0;
      const machineId=item.cardioMachineId||meta.cardioMachine?.id||W.UNVRSLCardio?.lookup(item.name)?.cardioMachine?.id||null;
      return {id:item.id,n:item.name,exerciseId:meta.id||item.exerciseId,sourceId:meta.id||null,bp:'cardio',kind:'cardio',loadType:'time',workMode:'timer',method:'STANDARD',cardioMachineId:machineId,cardio,durationSec,workSeconds:durationSec,rest:0,note:'Свободная тренировка',sets:[{label:'1',w:0,r:0,workSeconds:durationSec,reportedKcal:cardio.reportedKcal??null,weightKg:cardio.weightKg??null}]};
    }
    return{id:item.id,n:item.name,exerciseId:meta.id||item.exerciseId,sourceId:meta.id||null,loadType:meta.loadType,implementCount:meta.implementCount,bp:meta?.bp||'',tg:meta?.tg||'',eq:meta?.eq||'',method:'STANDARD',rpe:item.rpe,rir:item.rir??Math.max(0,10-item.rpe),tempo:'2-0-2',rest:item.rest,note:'Свободная тренировка',weightMode:item.weightMode||(item.weight>0?'manual':'auto'),programWeightMode:(item.weightMode==='manual'||item.weight>0)?'prescribed':'autoweight',repMin:item.repMin,repMax:item.repMax,sets:Array.from({length:item.sets},(_,i)=>({label:String(i+1),w:item.weight,r:item.repMin,rMin:item.repMin,rMax:item.repMax,rest:item.rest,targetRpeMin:item.rpe,targetRpeMax:item.rpe,targetRirMin:item.rir??Math.max(0,10-item.rpe),targetRirMax:item.rir??Math.max(0,10-item.rpe)}))};
}
function saveFreeProgram(name,ex,conditioning){
  const id=`free-workout-v335-${userId()}`;
  const value={id,name,isFreeWorkout:true,isClientFreeWorkout:true,ownerUserId:userId(),created:Date.now(),updated:Date.now(),weeks:[{n:1,useIntensity:false,days:[{id:`${id}-day`,name,ex,conditioning}]}]};
  if(!Array.isArray(st.programs))st.programs=[];
  const index=st.programs.findIndex(x=>x?.id===id);
  if(index>=0){value.created=st.programs[index].created||value.created;st.programs[index]=value;}
  else st.programs.push(value);
  persist();
  return value;
}
function program(){
  const items=draft(),ex=items.filter(x=>!isTimed(x)).map(programEntry);
  return saveFreeProgram('Свободная тренировка',ex,items.filter(isTimed).map(x=>W.ConditioningClock.normalize(x.config)));
}
W.clientFreeWorkoutPresetV843=function(ticket,id){
  if(!W.UNVRSLArcade?.challengeDraftAllowed(ticket)||ticket.challengeId!=='preset:'+id||!W.UNVRSLArcadePresets?.byId(id))return W.toast?.('Испытание недоступно');
  if(typeof W.trainingRequestArcadeStartV827!=='function')return W.toast?.('Подготовка ещё загружается');
  try{
    challengeDraftTicket=null;
    const plan=W.UNVRSLArcadePresets.build(id,workoutRegistry,W.ConditioningClock);
    const p=saveFreeProgram(plan.name,plan.ex,plan.conditioning),day=p.weeks[0].days[0];
    return W.trainingRequestArcadeStartV827({...ticket,planId:p.id,planKey:p.id,weekIndex:0,weekNumber:1,dayIndex:0,dayId:day.id});
  }catch(error){console.warn('Preset start failed',error);W.toast?.('Не удалось подготовить испытание. Твой обычный черновик не изменён.')}
};
    W.clientFreeWorkoutStartV334=function(){
      if(st.current){
        W.closeModal?.();
        W.nav?.('start');
        if(st.current.pendingCompletion)W.toast?.('Предыдущая тренировка ещё сохраняется');
        return;
      }
      if(!draft().length)return W.toast?.('Сначала добавь упражнения');
      const begin=typeof W.beginProgramDay==='function'?W.beginProgramDay:W.programBeginDayCoreV382;
      if(typeof begin!=='function')return W.toast?.('Экран тренировки ещё загружается. Попробуй ещё раз');
      try{
        const ticket=challengeDraftTicket;
        if(ticket&&!W.UNVRSLArcade?.challengeDraftAllowed(ticket)){challengeDraftTicket=null;W.toast?.('Испытание недоступно. Открой его заново.');return builder()}
        const p=program();
        if(ticket){
          challengeDraftTicket=null;
          const day=p.weeks[0].days[0],intent={...ticket,planId:p.id,planKey:p.id,weekIndex:0,weekNumber:1,dayIndex:0,dayId:day.id};
          if(typeof W.trainingRequestArcadeStartV827!=='function')return W.toast?.('Подготовка ещё загружается, открой испытание заново');
          return W.trainingRequestArcadeStartV827(intent)
        }
        return begin.call(W,p.id,0,0)
      }
      catch(error){console.warn('Free workout start failed',error);W.toast?.('Не удалось начать тренировку. Список упражнений сохранён')}
    };
  const live=()=>W.UNVRSLFreeWorkoutLive;
  function activeSession(){const c=st.current;return live()?.isActive(c,st.programs,userId())?c:null}
  const liveIcons={
    up:'M6 14l6-6 6 6',down:'M6 10l6 6 6-6',plus:'M12 5v14M5 12h14',
    edit:'M13.5 6.5l4 4M5 19l4.8-1 9-9a2.8 2.8 0 0 0-4-4l-9 9L5 19z',
    remove:'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5'
  };
  const liveIcon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${liveIcons[name]}"/></svg>`;
  const liveSheetTitle=(title,subtitle)=>`<div class="sheet-grabber"></div><header class="cfw-live-title"><h2>${title}</h2><p>${subtitle}</p></header>`;
  W.clientFreeWorkoutIsActiveV799=()=>!!activeSession();
  W.clientFreeWorkoutManageActiveV799=function(fromFocus){
    const c=activeSession();if(!c)return W.toast?.('Нет активной свободной тренировки');
    if(typeof fromFocus==='boolean')resumeFocus=fromFocus;
    activeEditor=null;liveEdit=null;
    const groups=live().groups(c);
    const arrow=(name,dir,g,label)=>`<button type="button" class="cfw-live-arrow" aria-label="${label}" ${live().canMove(c,g.index,dir)?'':'disabled'} onclick="clientFreeWorkoutMoveActiveV800(${g.index},${dir})">${liveIcon(name)}</button>`;
    const action=(name,label,fn)=>`<button type="button" class="cfw-live-action cfw-live-${name}" onclick="${fn}">${liveIcon(name)}<span>${label}</span></button>`;
    const rows=groups.map((g,i)=>`<article class="cfw-row cfw-live-card">
      <span class="cfw-row-icon cfw-live-index" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
      <div class="cfw-row-info"><b>${E(g.names.join(' + '))}</b><span>${g.done} выполнено · ${g.pending} осталось</span></div>
      ${g.pending?`<div class="cfw-live-arrows" role="group" aria-label="Порядок упражнения">${arrow('up',-1,g,'Переместить вверх')}${arrow('down',1,g,'Переместить вниз')}</div>
      <div class="cfw-live-toolbar" role="group" aria-label="Действия с упражнением">
      ${g.indices.some(i=>editable(c,i))?action('edit','Редактировать',`clientFreeWorkoutEditActiveV800(${g.index})`):''}
      ${action('remove',g.recorded?'Убрать остаток':'Убрать',`clientFreeWorkoutRemoveActiveV799(${g.index})`)}</div>`:''}</article>`).join('');
    W.modal?.(`<section class="cfw-live-sheet">${liveSheetTitle('Изменить тренировку','Свободная тренировка')}<button type="button" class="btn primary full cfw-live-add" onclick="clientFreeWorkoutAddActiveV799()">${liveIcon('plus')}<span>Добавить упражнение</span></button><div class="cfw-rows cfw-live-rows">${rows||'<div class="cfw-empty">Добавь упражнение для продолжения тренировки.</div>'}</div></section>`,`<button class="btn full cfw-live-done" onclick="clientFreeWorkoutDoneV799()">Готово</button>`);
  };
  W.clientFreeWorkoutAddActiveV799=()=>{const c=activeSession();if(c&&!liveBusy)builder(c)};
  W.clientFreeWorkoutDoneV799=()=>{const resume=resumeFocus;resumeFocus=false;activeEditor=null;W.closeModal?.();if(resume&&activeSession())W.workoutFocus?.open()};
  async function changeActive(c,mutate,message){
    if(liveBusy||activeSession()!==c)return;
    liveBusy=true;
    try{
      await W.trainingLoadModel292?.whenIdle?.();
      if(activeSession()!==c)return W.toast?.('Тренировка уже изменилась');
      if(!mutate())return W.toast?.('Не удалось изменить тренировку');
      const saved=save();W.startPage?.();W.trainingLoadModel292?.schedule?.();W.clientFreeWorkoutManageActiveV799();W.toast?.(saved===false?'Изменено в текущей тренировке, но не удалось сохранить. Повтори сохранение.':message);
    }catch(error){W.toast?.(error.message||'Не удалось изменить тренировку')}
    finally{liveBusy=false}
  }
  async function appendActive(c,item){
    return changeActive(c,()=>{
      const block=programEntry(item),entries=W.programWorkoutEntriesV799?.(c.programId,Math.max(0,(c.w||1)-1),[block])?.ex;
      if(!live().append(c,block,entries))return false;
      W.BetaTraining?.remember(item.name);W.trainingInitializeSetWeights?.(c);return true;
    },'Упражнение добавлено');
  }
  W.clientFreeWorkoutMoveActiveV800=function(index,delta){
    const c=activeSession();if(!c||!live().canMove(c,index,delta))return;
    const ref=c.ex[index];
    return changeActive(c,()=>live().move(c,c.ex.indexOf(ref),delta),'Порядок обновлён');
  };
  const working=s=>!s.ok&&!s.skipped;
  const cardioEntry=e=>e.kind==='cardio'||e.mode==='timer';
  function editable(c,i){
    const e=c.ex[i];if(!e?.programExerciseId||!e.set?.some(working)||c.loadCalibrationDraft?.ei===i)return false;
    if(cardioEntry(e))return e.kind==='cardio'&&e.set.length===1&&!Object.keys(c.focusState?.cardioTimers||{}).some(k=>k.startsWith(`${i}:`));
    return !e.method||e.method==='STANDARD';
  }
  let liveEdit=null;
  W.clientFreeWorkoutEditActiveV800=function(index,member){
    const c=activeSession(),g=c&&live().groups(c).find(x=>x.index===index);if(!g||liveBusy)return;
    const choices=g.indices.filter(i=>editable(c,i)),i=member??(choices.length===1?choices[0]:null);
    if(i==null){
      if(!choices.length)return;
      return W.modal?.(`<section class="cfw-live-sheet">${liveSheetTitle('Редактировать связку','Выбери упражнение')}<div class="cfw-live-choices">${choices.map(j=>`<button class="btn full" onclick="clientFreeWorkoutEditActiveV800(${index},${j})">${E(c.ex[j].n)}</button>`).join('')}</div></section>`,`<button class="btn full" onclick="clientFreeWorkoutManageActiveV799()">Назад</button>`);
    }
    if(!choices.includes(i))return;
    const e=c.ex[i],set=e.set.find(working),cardio=cardioEntry(e),mode=e.cardio?.mode??'steady';
    const field=(id,label,value,min,max,step=1,extra='')=>`<label><span>${label}</span><input id="cfwLive${id}" type="number" inputmode="decimal" value="${E(value??'')}" min="${min}" max="${max}" step="${step}" ${extra}></label>`;
    let fields;
    if(cardio){
      const o=e.cardio||{};
      fields=mode==='interval'?field('Rounds','Раунды',o.rounds,1,100)+field('Work','Работа, сек',o.workSeconds,1,3600)+field('Break','Отдых, сек',o.restSeconds??0,0,3600)
        :mode==='distance'?field('Goal','Дистанция, км',o.distanceKm,0.01,1000,0.01)
        :mode==='calories'?field('Goal','Цель, ккал',o.targetKcal,1,10000)
        :field('Goal','Время, мин',o.durationMin??(e.workSeconds||1800)/60,0.1,1440,0.1);
    }else{
      const count=e.set.filter(working).length,lo=set.targetRepMin??set.rMin??(Number(set.r)||8),hi=set.targetRepMax??set.rMax??lo;
      fields=field('Count','Оставшиеся подходы',count,1,12,1,g.indices.length>1?'readonly':'')+field('Lo','Повторения от',lo,1,100)+field('Hi','Повторения до',hi,1,100)+field('Weight','Вес, кг (пусто — автоподбор)',set.weightMode==='auto'?'':set.assignedW??set.w,0,999,0.01)+field('Rpe','Целевой RPE',set.targetRpeMin??e.target??8,6,10,0.5)+field('Rest','Отдых, сек',e.rest??90,0,600);
    }
    liveEdit={c,e,cardio,mode};
    W.modal?.(`<section class="cfw-live-sheet">${liveSheetTitle('Редактировать упражнение','Свободная тренировка')}<div class="cfw-surface cfw-live-fields"><div class="cfw-section-title"><b>${E(e.n)}</b></div><div class="cfw-form">${fields}</div></div><p class="cfw-note cfw-live-note">Изменения только в этой тренировке. Выполненные подходы сохранятся.</p></section>`,`<div class="cfw-live-footer"><button class="btn full" onclick="clientFreeWorkoutManageActiveV799()">Отмена</button><button class="btn primary full" onclick="clientFreeWorkoutSaveActiveV800()">Сохранить</button></div>`);
  };
  W.clientFreeWorkoutSaveActiveV800=function(){
    if(!liveEdit||liveBusy)return;
    const {c,e,cardio,mode}=liveEdit;
    const read=id=>N(D.getElementById('cfwLive'+id)?.value);
    const ok=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
    const getBlock=()=>c.freeWorkoutLiveBlocks?.find(b=>String(b.id)===String(e.programExerciseId));
    if(cardio){
      const goal=read('Goal'),rounds=read('Rounds'),work=read('Work'),rest=read('Break');
      const valid=mode==='interval'?[rounds,work,rest].every(Number.isInteger)&&ok(rounds,1,100)&&ok(work,1,3600)&&ok(rest,0,3600):mode==='distance'?ok(goal,0.01,1000):mode==='calories'?ok(goal,1,10000):ok(goal,0.1,1440);
      if(!valid)return W.toast?.('Проверь параметры кардио');
      return changeActive(c,()=>{
        if(!editable(c,c.ex.indexOf(e)))return false;
        const settings={...e.cardio,mode,...(mode==='interval'?{rounds,workSeconds:work,restSeconds:rest}:mode==='distance'?{distanceKm:goal}:mode==='calories'?{targetKcal:goal}:{durationMin:goal})};
        const block=programEntry({id:e.programExerciseId,name:e.n,exerciseId:e.sourceId,kind:'cardio',cardioMachineId:e.cardioMachineId,cardio:settings});
        const entry=W.programWorkoutEntriesV799?.(c.programId,Math.max(0,(c.w||1)-1),[block])?.ex?.[0];
        if(!entry)return false;
        Object.assign(e,{cardio:entry.cardio,workSeconds:entry.workSeconds,timedSeconds:entry.timedSeconds,set:entry.set});
        c.freeWorkoutLiveBlocks=(c.freeWorkoutLiveBlocks||[]).filter(b=>b!==getBlock());c.freeWorkoutLiveBlocks.push(block);
        return true;
      },'Параметры кардио обновлены');
    }
    const values={count:read('Count'),lo:read('Lo'),hi:read('Hi'),weight:read('Weight'),rpe:read('Rpe'),rest:read('Rest')};
    if(!ok(values.count,1,12)||!ok(values.lo,1,100)||!ok(values.hi,values.lo,100)||!ok(values.rpe,6,10)||!ok(values.rest,0,600))return W.toast?.('Проверь подходы, диапазон повторений, RPE и отдых');
    return changeActive(c,()=>{
      if(!live().editStrength(c,c.ex.indexOf(e),values,getBlock()))return false;
      W.trainingInitializeSetWeights?.(c);return true;
    },'Оставшиеся подходы обновлены');
  };
  W.clientFreeWorkoutRemoveActiveV799=function(index){
    const c=activeSession(),g=c&&live().groups(c).find(x=>x.index===index);if(!g?.pending||liveBusy)return;
    if(!W.confirm(g.recorded?'Убрать оставшиеся подходы? Выполненные сохранятся.':'Убрать упражнение из текущей тренировки?'))return;
    const ref=c.ex[index];
    return changeActive(c,()=>live().remove(c,c.ex.indexOf(ref)),g.recorded?'Выполненные подходы сохранены':'Упражнение убрано');
  };
  function injectActive(){
    if(!activeSession()||!D.querySelectorAll)return;
    for(const root of D.querySelectorAll('#start .workout-head,#start .workout-finish-card')){
      if(root.querySelector('[data-cfw-live-manage]'))continue;
      const button=D.createElement('button');button.type='button';button.className='btn full';button.dataset.cfwLiveManage='1';button.style.marginTop='10px';button.textContent='＋ / − Изменить упражнения';button.onclick=()=>W.clientFreeWorkoutManageActiveV799(false);if(root.classList.contains('workout-head'))root.append(button);else root.prepend(button);
    }
  }
  W.addEventListener('unvrsl:workout-rendered',injectActive,{passive:true});
  function inject(){
    const root=D.getElementById('plan');if(!root||!canUse()||root.querySelector('[data-client-free-v334]'))return;const card=D.createElement('div');card.dataset.clientFreeV334='1';card.innerHTML=`<div class="section">СВОБОДНАЯ ТРЕНИРОВКА</div><button type="button" class="card cfw-plan-card" onclick="clientFreeWorkoutOpenV334()"><div><span>Свой набор упражнений</span><b>Свободная тренировка</b><small>${draft().length?`${countLabel()} выбрано`:'Собери тренировку из нашей базы'}</small></div><strong>Собрать ›</strong></button>`;const profile=root.querySelector('#clientPlanProfileV255,.trainer-self-profile-v111');if(profile)profile.after(card);else root.prepend(card)
  }
  const style=D.createElement('style');style.id='client-free-workout-v334-style';style.textContent="\n.cfw-plan-card{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:20px}\n.cfw-plan-card span,.cfw-plan-card small{display:block;color:var(--muted);font-size:12px}\n.cfw-plan-card b{display:block;margin:5px 0;font-size:19px}\n.cfw-plan-card strong{color:var(--accent);font-size:13px;white-space:nowrap}\n.cfw-surface{margin:12px 0;padding:15px;border:1px solid var(--line);border-radius:20px;background:var(--panel)}\n.cfw-section-title{display:flex;align-items:center;gap:9px;margin:0 0 13px;font-size:15px;color:var(--text);font-weight:700}\n.cfw-section-title b{font-size:15px}\n.cfw-picker-meta{margin:8px 3px 0;color:var(--muted);font-size:12px}\n.cfw-picker-results{max-height:34vh;overflow:auto;margin-top:10px;border:1px solid var(--line);border-radius:16px;background:var(--panel2);overscroll-behavior:contain;-webkit-overflow-scrolling:touch}\n.cfw-picker-option{display:block;width:100%;min-height:62px;padding:12px;text-align:left;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text)}\n.cfw-picker-option:last-child{border:0}\n.cfw-picker-option:active,.cfw-picker-option:focus-visible{background:color-mix(in srgb,var(--accent) 9%,var(--panel2))}\n.cfw-picker-option b,.cfw-picker-option small{display:block}\n.cfw-picker-option b{font-size:14px;line-height:1.35}\n.cfw-picker-option small{margin-top:4px;color:var(--muted);font-size:12px}\n.cfw-selected{display:flex;justify-content:space-between;align-items:center;gap:12px;border-radius:15px;padding:14px;background:color-mix(in srgb,var(--accent) 7%,var(--panel));border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line))}\n.cfw-selected>div{min-width:0}\n.cfw-selected small,.cfw-selected b{display:block}\n.cfw-selected small{font-size:11px;color:var(--muted);margin-bottom:4px}\n.cfw-selected b{font-size:16px;line-height:1.25;color:var(--text);overflow-wrap:anywhere}\n.cfw-selected button{flex:none;border:0;background:transparent;color:var(--accent);font-size:13px;font-weight:700}\n.cfw-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 10px}\n.cfw-form label,.cfw-mode-field{display:flex;flex-direction:column;gap:6px;min-width:0}\n.cfw-form label>span,.cfw-mode-field>span{font-size:12px;color:var(--muted);font-weight:500}\n.cfw-form input,.cfw-form select,.cfw-mode-field select,#cfwExercise{width:100%;min-width:0;height:46px;border:1px solid var(--line);border-radius:13px;padding:0 12px;background:var(--panel);color:var(--text);font-size:15px;outline:none}\n.cfw-form :is(input,select):focus,#cfwExercise:focus{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 11%,transparent)}\n.cfw-form input:disabled{opacity:.45}\n.cfw-form label[hidden]{display:none!important}\n.cfw-wide{grid-column:1/-1}\n.cfw-reps-field{display:flex;flex-direction:column;gap:6px;min-width:0}\n.cfw-reps-field>span{font-size:12px;color:var(--muted);font-weight:500}\n.cfw-reps-range{display:flex;align-items:center;gap:5px;min-width:0;height:46px;border:1px solid var(--line);border-radius:13px;background:var(--panel);overflow:hidden}\n.cfw-form .cfw-reps-range input{flex:1 1 0;width:0;min-width:0;height:100%;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding:0 8px;text-align:center;font-size:15px;color:var(--text);appearance:textfield;-moz-appearance:textfield}\n.cfw-reps-range>span{flex:none;color:var(--muted);font-size:17px;font-weight:500}\n.cfw-reps-range:focus-within{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 11%,transparent)}\n.cfw-effort-field{display:flex;flex-direction:column;gap:6px;min-width:0}\n.cfw-effort-field>span{font-size:12px;color:var(--muted);font-weight:500}\n.cfw-effort-range{display:grid;grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr);align-items:center;min-width:0;height:46px;border:1px solid var(--line);border-radius:13px;background:var(--panel);overflow:hidden}\n.cfw-effort-range label{height:100%;min-width:0;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:3px;padding:0 5px}\n.cfw-effort-range label small{font-size:10px;font-weight:650;color:var(--muted);white-space:nowrap}\n.cfw-form .cfw-effort-range input{width:100%;flex:1 1 0;min-width:0;height:100%;padding:0 1px;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:none;text-align:center;color:var(--text);font-size:15px;appearance:textfield;-moz-appearance:textfield}\n.cfw-effort-range input::-webkit-inner-spin-button,.cfw-reps-range input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}\n.cfw-effort-divider{display:block;width:1px;height:22px;background:var(--line)}\n.cfw-effort-range:focus-within{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 11%,transparent)}\n.cfw-mode-field{margin-top:11px}\n.cfw-note{margin:9px 1px 0;color:var(--muted);font-size:12px;line-height:1.45}\n.cfw-interval-form{padding-top:12px;border-top:1px solid var(--line);margin-top:12px}\n.cfw-more{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}\n.cfw-more summary{font-size:13px;font-weight:650;color:var(--text);cursor:pointer;padding:3px 0}\n.cfw-more[open] .cfw-form{margin-top:12px}\n.cfw-add{margin-top:10px;min-height:48px;border-radius:15px}\n.cfw-add:disabled{opacity:.45}\n.cfw-draft{margin:22px 0 0}\n.cfw-draft .cfw-section-title{justify-content:space-between;margin:0 2px 10px}\n#cfwDraftCount{font-size:12px;color:var(--muted);font-weight:500}\n.cfw-rows{display:grid;gap:8px}\n.cfw-row{display:grid;grid-template-columns:36px minmax(0,1fr) 36px;gap:11px;align-items:center;padding:12px;border-radius:17px;background:var(--panel);border:1px solid var(--line)}\n.cfw-row-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:var(--panel2);color:var(--accent);font-size:20px;font-weight:600}\n.cfw-row-info{min-width:0}\n.cfw-row-info small,.cfw-row-info b,.cfw-row-info span{display:block}\n.cfw-row-info small{font-size:10px;color:var(--muted);margin-bottom:3px}\n.cfw-row-info b{font-size:14px;line-height:1.32;color:var(--text)}\n.cfw-row-info span{font-size:12px;color:var(--muted);margin-top:5px;line-height:1.4}\n.cfw-row>button{width:36px;height:36px;border:0;border-radius:12px;color:#ca5353;background:color-mix(in srgb,#ef7070 11%,var(--panel));font-size:21px}\n.cfw-empty{padding:17px;border:1px dashed var(--line);border-radius:16px;color:var(--muted);font-size:12px}\n.cfw-selected[hidden],.cfw-surface[hidden],.cfw-interval-form[hidden],#cfwSearchBox[hidden],#cfwResults[hidden],#cfwCardioMinutesBox[hidden]{display:none!important}\n@media(max-width:375px){.cfw-surface{padding:12px}.cfw-form{gap:9px}}\n\n.cfw-live-title{padding:0 0 14px}\n.cfw-live-title h2{margin-bottom:4px}\n.cfw-live-title p{margin:0;color:var(--muted);font-size:13px;font-weight:600}\n.cfw-live-sheet svg{display:block;width:18px;height:18px;flex:none}\n.cfw-live-sheet .cfw-live-add{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px}\n.cfw-live-rows{margin-top:14px}\nhtml body #sheet .cfw-live-rows .cfw-live-card{grid-template-columns:32px minmax(0,1fr) 88px!important;gap:8px 10px;padding:12px;border-radius:20px;align-items:center}\n.cfw-live-card .cfw-live-index{width:32px;height:32px;border-radius:10px;color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}\n.cfw-live-card .cfw-row-info{grid-column:2/3}.cfw-live-card:not(:has(.cfw-live-arrows)) .cfw-row-info{grid-column:2/-1}.cfw-live-card .cfw-row-info b{font-size:15px;overflow-wrap:anywhere}\n.cfw-live-card .cfw-row-info span{margin-top:3px}\n.cfw-live-arrows{grid-column:3/4;display:flex;width:88px;border-radius:13px;background:var(--panel2);overflow:hidden}\n.cfw-live-sheet .cfw-live-arrow{display:grid;place-items:center;flex:0 0 44px;width:44px;min-width:44px;min-height:44px;padding:0;color:var(--text);background:transparent}\n.cfw-live-arrow+.cfw-live-arrow{border-inline-start:1px solid var(--line)}\n.cfw-live-arrow:disabled{opacity:.33;cursor:default}\n.cfw-live-toolbar{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid var(--line);padding-top:4px}\n.cfw-live-sheet .cfw-live-action{display:inline-flex;align-items:center;gap:6px;min-height:44px;border-radius:11px;padding:3px 8px;color:var(--text);background:transparent;text-align:start;font-size:12px;font-weight:650}\n.cfw-live-sheet .cfw-live-remove{color:var(--error,var(--red))}\n.cfw-live-action svg{width:15px;height:15px}\n.cfw-live-sheet :is(.cfw-live-action,.cfw-live-arrow:not(:disabled)):active{background:var(--panel2)}\n.cfw-live-sheet button:focus-visible{outline:2px solid var(--focus,var(--accent));outline-offset:2px}\n.cfw-live-fields{margin:0}\n.cfw-live-note{margin:9px 3px 0}\n.cfw-live-choices{display:grid;gap:8px}\n.cfw-live-footer{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}\n.cfw-live-footer .btn,.cfw-live-done{min-height:46px}\n@media(max-width:350px){html body #sheet .cfw-live-rows .cfw-live-card{gap:7px;padding:9px}.cfw-live-toolbar{grid-column:1/-1}}\n\nhtml body #sheet #cfwRows .cfw-draft-card{grid-template-columns:26px minmax(0,1fr) auto;align-items:center;gap:6px;padding:8px 9px;border-radius:16px}\nhtml body #sheet #cfwRows .cfw-draft-card .cfw-row-icon{width:26px;height:26px;font-size:11px;border-radius:8px}\nhtml body #sheet #cfwRows .cfw-draft-card .cfw-row-info{grid-column:2;min-height:44px;padding:0;align-self:center}\nhtml body #sheet #cfwRows .cfw-draft-card .cfw-row-info small{margin:0 0 2px;font-size:10px}\nhtml body #sheet #cfwRows .cfw-draft-card .cfw-row-info span{margin:2px 0 0;line-height:1.28;font-size:11px}\nhtml body #sheet #cfwRows .cfw-draft-card .cfw-row-tools{grid-column:3;grid-row:1;align-self:center;display:flex;justify-content:flex-end;gap:0;margin:0}\nhtml body #sheet #cfwRows .cfw-draft-card .cfw-row-tools button:not(:disabled){display:grid;place-items:center;flex:0 0 44px;width:44px;min-width:44px;min-height:44px;padding:0}\n";D.head.appendChild(style);
  function wrap(name){const base=W[name];if(typeof base!=='function'||base.__freeWorkoutV335)return;const wrapped=function(){const result=base.apply(this,arguments);queueMicrotask(inject);return result};Object.assign(wrapped,base);wrapped.__freeWorkoutV335=true;W[name]=wrapped;try{if(name==='planPage')planPage=wrapped;else if(name==='clientCleanPlanPage')clientCleanPlanPage=wrapped}catch(_){ }}
  function install(){wrap('clientCleanPlanPage');wrap('planPage');inject();injectActive()}
  [0,200,700,1800,3500,7000].forEach(ms=>setTimeout(install,ms));W.addEventListener('unvrsl:deferred-modules-ready',install,{passive:true});W.addEventListener('pageshow',install,{passive:true});
})();

