"use strict";
// The physical equipment profile is part of the exercise identity in history.
(() => {
  const W=window,D=document,A=W.WorkoutDomain;
  if(W.__equipmentProfilesV405)return;W.__equipmentProfilesV405=true;
  const E=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const types={barbell:["Штанга","TOTAL",2.5],dumbbell:["Гантели","PER_HAND",2],kettlebell:["Гиря","TOTAL",4],weighted:["Дополнительное отягощение","ADDED_LOAD",2.5],machine:["Тренажёр","TOTAL",5],cable:["Блок","TOTAL",5],smith:["Смит","TOTAL",2.5],assisted:["Гравитрон","ASSISTANCE",5],bodyweight:["Собственный вес","NONE",0]};
  const units={TOTAL:"Общий вес",PER_HAND:"На руку",PER_SIDE:"На сторону",ADDED_LOAD:"Дополнительный вес",ASSISTANCE:"Помощь",NONE:"Без веса"};
  const profiles=()=>{const s=W.st||{};return s.equipmentProfiles||(s.equipmentProfiles={})};
  const defaults=()=>{const s=W.st||{};return s.equipmentDefaultByExercise||(s.equipmentDefaultByExercise={})};
  const key=e=>{try{return workoutRegistry.identity(e)}catch(_){return String(e?.sourceId||e?.n||"").toLowerCase()}};
  const profileId=e=>e?.equipmentProfileId||e?.equipmentProfile?.id;
  // Older profiles had no owner: expose them only where explicitly selected.
  function belongs(p,e){
    if(!p?.id||!e)return false;
    const k=key(e);if(p.exerciseKey)return p.exerciseKey===k;
    if(profileId(e)===p.id||defaults()[k]===p.id)return true;
    const state=W.st||{},exercises=[...(state.sessions||[]).flatMap(x=>x.ex||[]),...(state.programs||[]).flatMap(p=>(p.weeks||[]).flatMap(w=>(w.days||[]).flatMap(d=>d.ex||[])))];
    return exercises.some(x=>key(x)===k&&(profileId(x)===p.id||(x.set||[]).some(s=>s.equipmentProfileId===p.id)));
  }
  const list=e=>{const items=Object.values(profiles());if(e?.equipmentProfile&&!profiles()[e.equipmentProfile.id])items.push(e.equipmentProfile);return items.filter(p=>p&&!p.archived&&belongs(p,e)).sort((a,b)=>String(a.name||a.label||'').localeCompare(String(b.name||b.label||''),"ru"))};
  const selected=e=>{const p=profiles()[profileId(e)]||e?.equipmentProfile;if(!p||p.archived||!belongs(p,e))return null;if(!profiles()[p.id])profiles()[p.id]={...p};return p};
  const choose=(e,p)=>{e.equipmentProfileId=p.id;e.equipmentProfile={...p};if(p.loadUnit==="PER_SIDE"){e.loadedSides=p.loadedSides||2;e.implementWeight=p.implementWeight||0}else if(p.loadUnit==="PER_HAND")e.implementCount=p.implementCount||2;for(const s of e.set||[])if(!s.ok&&!s.skipped){s.equipmentProfileId=p.id;s.equipmentSnapshot={...p}}};
  function attach(cur){for(const e of cur?.ex||[]){if(!(e.set||[]).some(s=>!s.ok&&!s.skipped))continue;const p=selected(e);if(p&&(!e.equipmentProfile||JSON.stringify(e.equipmentProfile)!==JSON.stringify(p)||(p.loadUnit==="PER_SIDE"&&e.implementWeight==null)||(p.loadUnit==="PER_HAND"&&e.implementCount==null)))choose(e,p)}}
  function parseLoads(value){
    if(value==null||String(value).trim()==="")return [];
    const text=String(value).trim();
    const tokens=Array.isArray(value)?value:/[;\n]/.test(text)?text.split(/[;\n]+/):/,\s/.test(text)?text.split(/,\s*|\s+/):/\s/.test(text)?text.split(/\s+/):(text.match(/,/g)||[]).length>1?text.split(','):[text];
    const loads=tokens.filter(x=>String(x).trim()!=="").map(A.number);
    if(loads.some(x=>x==null||x<0))throw Error("Проверь доступные веса: например, 5; 7,5; 10");
    return [...new Set(loads)].sort((a,b)=>a-b);
  }
  function policyFields(prefix,p,e){
    const policy=A.profile({...e,equipmentProfile:p},workoutRegistry,W.st?.exerciseWeightProfiles||{}).correctionPolicy;
    if(p.loadUnit==='NONE'||['nonweighted','special_handler'].includes(policy?.status))return '<p class="muted small">Для этого варианта обычная коррекция веса не применяется.</p>';
    const fallback={response:{L1:3,L2:5,H1:5,H2:8,H3:12},hardCapUpPct:12,hardCapDownPct:20,maxStepsUp:2,maxStepsDown:4,tolerance:.5,minDeltaRatio:.5};
    const v=policy?.response?policy:fallback;
    const field=(key,label,value,min,max)=>`<div class="field"><label>${label}</label><input id="${prefix}Policy${key}" inputmode="decimal" value="${E(value)}" aria-label="${label}" data-min="${min}" data-max="${max}"></div>`;
    return `<details class="eq405-tech"><summary>Прибавка и снижение для этого упражнения</summary><p class="muted small">Эти настройки относятся только к этому упражнению на выбранном оборудовании. Проценты задают желаемую коррекцию; итог выбирается из реальных доступных весов.</p><div class="eq540-policy-grid">${field('L1','Немного легко: прибавить, %',v.response.L1,0,50)}${field('L2','Очень легко: прибавить, %',v.response.L2,0,50)}${field('H1','Тяжело: снизить, %',v.response.H1,0,50)}${field('H2','Очень тяжело: снизить, %',v.response.H2,0,50)}${field('H3','Предельный подход: снизить, %',v.response.H3,0,50)}${field('CapUp','Максимальная прибавка, %',v.hardCapUpPct,0,50)}${field('CapDown','Максимальное снижение, %',v.hardCapDownPct,0,50)}${field('StepsUp','Не больше ступеней вверх',v.maxStepsUp,1,32)}${field('StepsDown','Не больше ступеней вниз',v.maxStepsDown,1,32)}${field('Tolerance','Допуск RPE',v.tolerance,0,2)}</div><p class="muted small">Цели RPE/RIR из плана и шаблона не меняются. Для гравитрона прибавка нагрузки уменьшает помощь. Изменение фактических записей прошлых тренировок не выполняется.</p>${policy?.status==='review_metadata'?`<label class="eq540-confirm"><input id="${prefix}MetadataConfirmed" type="checkbox" ${p.metadataConfirmed?'checked':''}> Проверил тип нагрузки и единицу веса для этого упражнения</label>`:''}</details>`;
  }
  function readPolicy(prefix,previous={}){
    if(!D.getElementById(prefix+'PolicyL1'))return {};
    const value=key=>D.getElementById(prefix+'Policy'+key)?.value;
    return {correctionPolicy:{...(previous.correctionPolicy||{}),response:Object.fromEntries(['L1','L2','H1','H2','H3'].map(k=>[k,value(k)])),hardCapUpPct:value('CapUp'),hardCapDownPct:value('CapDown'),maxStepsUp:value('StepsUp'),maxStepsDown:value('StepsDown'),tolerance:value('Tolerance')??previous.correctionPolicy?.tolerance??.5,minDeltaRatio:previous.correctionPolicy?.minDeltaRatio??.5},
      ...(D.getElementById(prefix+'MetadataConfirmed')?{metadataConfirmed:D.getElementById(prefix+'MetadataConfirmed').checked}:{} )};
  }
  function saveProfile(raw,e,{persist=true}={}){
    if(!e)throw Error("Сначала выбери упражнение");
    if(raw.id&&profiles()[raw.id]&&!belongs(profiles()[raw.id],e))throw Error("Этот тренажёр привязан к другому упражнению");
    const name=String(raw.name||"").trim(),type=types[raw.type]?raw.type:"machine",unit=units[raw.loadUnit]?raw.loadUnit:types[type][1];
    const step=A.number(raw.weightStep),available=unit==="NONE"?[]:parseLoads(raw.availableLoads);
    const base=A.number(raw.implementWeight),sides=A.number(raw.loadedSides),count=A.number(raw.implementCount);
    if(!name||name.length>80)throw Error("Укажи название оборудования");
    if(unit!=="NONE"&&String(raw.weightStep??"").trim()!==""&&!(step>0))throw Error("Шаг веса должен быть больше нуля");
    if(unit!=="NONE"&&!(step>0)&&!available.length)throw Error("Укажи шаг или доступные веса");
    const correctionPolicy=raw.correctionPolicy==null?null:W.ExerciseLoadPolicies?.validate(raw.correctionPolicy);
    if(raw.correctionPolicy!=null&&!correctionPolicy)throw Error("Проверь проценты коррекции: прибавки и снижения должны идти по возрастанию и не превышать свои пределы");
    const id=raw.id||`eq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
    if(base!=null&&(base<0||base>1000))throw Error("Проверь собственный вес снаряда");
    const p={id,name,exerciseKey:raw.exerciseKey||key(e),type,locationName:String(raw.locationName||"").trim(),loadUnit:unit,weightStep:unit==="NONE"?0:step||(available.length>1?Math.min(...available.slice(1).map((v,i)=>v-available[i])):types[type][2]),availableLoads:unit==="NONE"?[]:available,implementWeight:base??0,loadedSides:sides>0?sides:2,implementCount:count>0?count:2,...(correctionPolicy?{correctionPolicy}:{}),...(raw.metadataConfirmed===true?{metadataConfirmed:true}:{}),updatedAt:Date.now()};
    profiles()[id]=p;attach(W.st?.current);if(persist)W.save?.();return p;
  }
  function groups(){const ex=W.st?.current?.ex||[],items=typeof groupIndexedEntries==="function"?groupIndexedEntries(ex):ex.map((e,i)=>({entries:[e],indices:[i]}));return items.map(g=>({...g,exerciseKey:key(g.entries[0]),key:`${key(g.entries[0])}@${g.indices[0]}`}))}
  const group=k=>groups().find(g=>g.key===k);
  const dec=v=>decodeURIComponent(String(v||"")),enc=v=>encodeURIComponent(String(v||""));
  // A saved profile is available for manual selection, never an implicit default.
  // Freeze completed sets before changing the pending exercise context.
  function freezeCompleted(e){
    for(const s of e.set||[])if((s.ok||s.skipped)&&!s.equipmentSnapshot){
      const id=s.equipmentProfileId??profileId(e)??e.machineId??'';
      const p=id?(profiles()[id]||(profileId(e)===id?e.equipmentProfile:null)):null;
      s.equipmentProfileId=id;
      s.equipmentSnapshot={...(p||{}),id,loadType:A.loadType(p?{...e,equipmentProfile:p}:e,workoutRegistry),loadedSides:p?.loadedSides??e.loadedSides,implementWeight:p?.implementWeight??e.implementWeight,implementCount:p?.implementCount??e.implementCount};
    }
  }
  function resetPending(e){
    for(const s of e.set||[])if(!s.ok&&!s.skipped){
      for(const field of ['recommendation','recommendedW','recommendationOriginalWeight','recommendationDecision','dismissedRecommendation','launchW','plannedW','machineRecommendedW','manualOverride','weightSource','autoWeightSource','autoInitialApplied','autoInitialWeight','peakAutoRevision','rollingAutoRevision','recoveryAutoRevision','backoffAutoKey'])delete s[field];
      s.w='';s.selectedW='';s.programW=s.assignedW??0;
    }
    e.programWeightMode=(e.set||[]).some(s=>s.assignedW!=null)?'mixed':'adaptive';
    delete e.trainingProgression292;delete e.weightDecision;
  }
  function select(k,id){
    const g=group(k),p=id?profiles()[id]:null;
    if(!g||(id&&(!p||p.archived||!belongs(p,g.entries[0]))))return;
    g.entries.forEach(e=>{
      const previous=profileId(e)||e.machineId||'';
      if(previous!==(p?.id||'')){
        freezeCompleted(e);resetPending(e);
        // Restore the catalog loading context instead of retaining a machine's
        // lever weight, number of sides or load unit.
        const row=workoutRegistry.resolve(e);
        if(e.equipmentProfile||previous){
          for(const field of ['loadedSides','implementWeight','implementCount','stackCount','machineId'])delete e[field];
          if(row?.loadType)e.loadType=row.loadType;
          else if(e.equipmentProfile?.loadUnit)delete e.loadType;
          for(const field of ['loadedSides','implementWeight','implementCount','stackCount'])if(row?.[field]!=null)e[field]=row[field];
        }
      }
      if(p)choose(e,p);
      else {
        e.equipmentProfileId=null;e.equipmentProfile=null;delete e.machineId;
        for(const s of e.set||[])if(!s.ok&&!s.skipped){s.equipmentProfileId='';delete s.equipmentSnapshot;}
      }
    });
    if(p)defaults()[g.exerciseKey]=id;
    W.save?.();W.closeModal?.();W.startPage?.();W.toast?.(p?"Оборудование сохранено":"Выбрана базовая история");
    const model=W.trainingLoadModel292;
    if(model?.schedule)model.schedule({exerciseIndices:g.indices});
    else if(model?.run)setTimeout(()=>model.run(),0);
  }
  const loadLabel=p=>p.loadUnit==='NONE'?'без веса':p.availableLoads?.length?`доступные веса: ${p.availableLoads.join(' / ')} кг`:`шаг ${p.weightStep} кг`;
  function open(k){const g=group(k);if(!g)return;const p=selected(g.entries[0]);W.modal?.(`<div class="eq405"><div class="row between"><div><h2>Оборудование</h2><div class="muted small">${E(g.entries[0].n)}</div></div><button class="btn tiny" onclick="closeModal()">✕</button></div><p class="muted small">Выбери тренажёр или используй базовую историю упражнения. Веса и рекомендации разных тренажёров не смешиваются.</p><div class="eq405-option"><button type="button" onclick="equipmentSelect405(\'${enc(k)}\',\'\')"><b>Без выбранного оборудования ${!p?"✓":""}</b><small>Базовая история упражнения · без привязки к тренажёру</small></button></div>${list(g.entries[0]).map(x=>`<div class="eq405-option"><button onclick="equipmentSelect405('${enc(k)}','${enc(x.id)}')"><b>${E(x.name)} ${p?.id===x.id?"✓":""}</b><small>${E(x.locationName||types[x.type]?.[0]||"")} · ${loadLabel(x)}</small></button><button class="btn tiny" onclick="equipmentEdit405('${enc(k)}','${enc(x.id)}')">Изм.</button></div>`).join("")||'<p class="muted">Пока ничего не добавлено</p>'}<button class="btn primary full" onclick="equipmentEdit405('${enc(k)}','')">＋ Добавить оборудование</button></div>`)}
  function fields(prefix,p={},e=editorExercise){const type=p.type||"machine",unit=p.loadUnit||types[type][1];return `<div class="field"><label>Название тренажёра или снаряда</label><input id="${prefix}Name" maxlength="80" value="${E(p.name||"")}" placeholder="Например, Foreman или Technogym"></div><div class="field"><label>Зал</label><input id="${prefix}Location" value="${E(p.locationName||"")}" placeholder="Необязательно"></div><div class="field"><label>Шаг вводимого веса, кг</label><input id="${prefix}Step" inputmode="decimal" oninput="this.dataset.edited='1'" value="${p.weightStep??types[type][2]}"></div><p class="muted small">Шаг относится к числу в подходе: для штанги с общим весом два блина по 0,25 кг дают шаг 0,5 кг; для гантелей – шаг одной гантели; для веса на сторону – шаг одной стороны.</p><div class="field"><label>Доступные веса через точку с запятой</label><input id="${prefix}Available" value="${E((p.availableLoads||[]).join("; "))}" placeholder="Например: 5; 7,5; 10; 12,5"></div><p class="muted small">Если заполнен список, рекомендация выбирает только из него. Шаг применяется, когда список пуст.</p><details class="eq405-tech"><summary>Дополнительные настройки</summary><div class="field"><label>Тип</label><select id="${prefix}Type" onchange="equipmentTypeChange405('${prefix}')">${Object.entries(types).map(([k,v])=>`<option value="${k}" ${type===k?"selected":""}>${v[0]}</option>`).join("")}</select></div><div class="field"><label>Как указан вес</label><select id="${prefix}Unit">${Object.entries(units).map(([k,v])=>`<option value="${k}" ${unit===k?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>Собственный вес грифа или рычага, кг</label><input id="${prefix}Base" inputmode="decimal" value="${p.implementWeight??0}" placeholder="Например, 20"></div></details>${policyFields(prefix,p,e)}`}
  const read=(prefix,id)=>({...(profiles()[id]||{}),id,name:D.getElementById(prefix+"Name")?.value,locationName:D.getElementById(prefix+"Location")?.value,type:D.getElementById(prefix+"Type")?.value,loadUnit:D.getElementById(prefix+"Unit")?.value,implementWeight:D.getElementById(prefix+"Base")?.value,weightStep:D.getElementById(prefix+"Step")?.value,availableLoads:D.getElementById(prefix+"Available")?.value,...readPolicy(prefix,profiles()[id]||{})});
  function inferred(e){
    const load=A.loadType(e,workoutRegistry),eq=e?.eq||workoutRegistry.resolve(e)?.eq;
    const type=load==='bodyweight_only'||load==='time'||load==='distance'?'bodyweight':load==='bodyweight_added'?'weighted':load==='bodyweight_assisted'?'assisted':load==='per_dumbbell'?'dumbbell':eq==='kettlebell'?'kettlebell':eq==='cable'?'cable':eq==='smith machine'?'smith':/barbell/.test(eq||'')?'barbell':'machine';
    return {type,loadUnit:load==='per_side'?'PER_SIDE':types[type][1],weightStep:A.profile(e,workoutRegistry,W.st?.exerciseWeightProfiles||{}).step};
  }
  function changeType(prefix){
    const type=D.getElementById(prefix+'Type')?.value,defaults=types[type];if(!defaults)return;
    D.getElementById(prefix+'Unit').value=defaults[1];
    const step=D.getElementById(prefix+'Step');if(step.dataset.edited!=='1')step.value=defaults[2];
  }
  function edit(k,id){const e=group(k)?.entries?.[0],p=profiles()[id];if(!e||(p&&!belongs(p,e)))return;W.modal?.(`<div class="eq405"><div class="row between"><h2>${p?"Настроить":"Добавить"} оборудование</h2><button class="btn tiny" onclick="equipmentOpen405('${enc(k)}')">←</button></div>${fields("eq405",p||inferred(e),e)}<button class="btn primary full" onclick="equipmentSave405('${enc(k)}','${enc(id)}')">Сохранить и выбрать</button></div>`)}
  function saveActive(k,id){try{select(k,saveProfile(read("eq405",id),group(k)?.entries?.[0],{persist:false}).id)}catch(e){W.toast?.(e.message)}}
  let editorExercise=null;
  function editorField(e){editorExercise=e;const p=selected(e);return `<section class="px-parameter-card eq405-editor"><div class="px-parameter-title">Оборудование</div><div class="px-parameter-sub">Выбери конкретный снаряд или базовую историю</div><select id="pmEquipmentProfile"><option value="">Без выбранного оборудования</option>${list(e).map(x=>`<option value="${E(x.id)}" ${x.id===p?.id?"selected":""}>${E(x.name)}${x.locationName?" · "+E(x.locationName):""}</option>`).join("")}</select><details><summary>＋ Добавить оборудование</summary>${fields("eq405Program",inferred(e),e)}<button type="button" class="btn full" onclick="equipmentProgramCreate405()">Создать и выбрать</button></details></section>`}
  function createProgram(){try{const p=saveProfile(read("eq405Program"),editorExercise);D.getElementById("pmEquipmentProfile")?.add(new Option(p.name,p.id,true,true));W.toast?.("Оборудование сохранено")}catch(e){W.toast?.(e.message)}}
  function render(){attach(W.st?.current);const root=D.getElementById("start");if(!W.st?.current||!root)return;const g=groups(),cards=[...root.querySelectorAll(".exercise")];cards.forEach((card,i)=>{const item=g[i];if(!item)return;if(card.matches?.(".cardio-compact-ex,.cardio-workout")||(item.entries||[]).length>0&&(item.entries||[]).every(e=>W.isCardioMetricExercise?.(e)===true)){card.querySelector(".eq405-control")?.remove();return}let button=card.querySelector(".eq405-control");if(!button){button=D.createElement("button");button.type="button";button.className="eq405-control";const header=card.querySelector(":scope > .row");if(header)header.insertAdjacentElement("afterend",button);else card.prepend(button)}const p=selected(item.entries[0]);const label=p?`Оборудование · ${p.name} · ${loadLabel(p)}`:"＋ Оборудование";if(button.textContent!==label)button.textContent=label;button.onclick=()=>open(item.key)})}
  const css=D.createElement("style");css.textContent=".eq540-policy-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.eq540-policy-grid .field{display:flex;flex-direction:column;margin:0;gap:5px}.eq540-policy-grid .field label{min-height:2.6em}.eq540-policy-grid input{width:100%;min-width:0;margin-top:auto}.eq540-confirm{display:flex;align-items:flex-start;gap:8px;margin:12px 0}.eq540-confirm input{width:20px;min-height:20px;flex:0 0 20px}.eq405-control{width:100%;text-align:left;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:11px;margin:8px 0}.eq405-option{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--line)}.eq405-option>button:first-child{flex:1;text-align:left;padding:14px 2px}.eq405-option b,.eq405-option small{display:block}.eq405-option small{color:var(--muted)}.eq405-editor select,.eq405 select{width:100%;padding:12px;margin-top:10px;color:var(--text);background:var(--panel);border:1px solid var(--line);border-radius:12px}.eq405-editor details,.eq405-tech{margin-top:12px}.eq405-editor summary,.eq405-tech summary{cursor:pointer;color:var(--green)}.eq405-tech{padding:10px 12px;border:1px solid var(--line);border-radius:14px}";D.head.append(css);
  W.equipmentProfileAllowed405=belongs;W.equipmentTypeChange405=changeType;W.equipmentEditorField405=editorField;W.equipmentProgramCreate405=createProgram;W.equipmentProfileResolve405=selected;W.equipmentAttachDefaults405=attach;
  W.equipmentOpen405=k=>open(dec(k));W.equipmentEdit405=(k,id)=>edit(dec(k),dec(id));W.equipmentSelect405=(k,id)=>select(dec(k),dec(id));W.equipmentSave405=(k,id)=>saveActive(dec(k),dec(id));
  W.addEventListener("unvrsl:workout-rendered",render,{passive:true});
  W.addEventListener("pageshow",render,{passive:true});
  const root=D.getElementById("start");if(root&&typeof MutationObserver==="function")new MutationObserver(render).observe(root,{childList:true});
  render();
})();
