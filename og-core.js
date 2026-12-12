'use strict';
if(!st.planAdds||typeof st.planAdds!=='object')st.planAdds={};
if(!Array.isArray(st.customExercises))st.customExercises=[];
if(!st.aliases||typeof st.aliases!=='object')st.aliases={};
if(!Array.isArray(st.hiddenExercises))st.hiddenExercises=[];
function baseExerciseName(n=''){
  let x=String(n).trim();
  x=x.replace(/\s+—\s+(?:UNVRSL\s+\d+\/\d+|SLDR\s+\d+\/\d+|DS\s+DS?\d+|FST-7(?:\s+\d+\/\d+)?|тест.*|back-off.*|тяжёлый.*|лёгкие.*|субмакс.*|W\d+).*$/i,'');
  return x.trim();
}
function displayExerciseName(n=''){const b=baseExerciseName(n);return st.aliases[b]||b}
function isBase(n){const x=baseExerciseName(n).toLowerCase();return BASEWORDS.some(w=>x.includes(w))}
function rest(r,e,i,entriesOverride=null){
  if(Number.isFinite(Number(e?._restOverride)))return Number(e._restOverride);
  const n=e.n||'',entries=entriesOverride||routineEntries(r);
  if(/DS/.test(n))return e.g&&entries[i+1]?.g===e.g?0:ISO[r.w];
  if(/SLDR/.test(n))return e.g&&entries[i+1]?.g===e.g?15:(isBase(n)?BASE[r.w]:ISO[r.w]);
  if(/UNVRSL/.test(n))return e.g&&entries[i+1]?.g===e.g?30:(isBase(n)?BASE[r.w]:ISO[r.w]);
  if(/FST-7/.test(n))return 30;
  return isBase(n)?BASE[r.w]:ISO[r.w];
}
function routineEntries(r){return [...(r.e||[]),...((st.planAdds||{})[`${r.w}-${r.c}`]||[])]}
function groupIndexedEntries(entries){
  const out=[];let i=0;
  while(i<entries.length){const first=entries[i],base=baseExerciseName(first.n),idx=[i];let j=i+1;
    while(j<entries.length){const next=entries[j];const sameGroup=first.g&&next.g===first.g;const sameBase=!first.g&&!next.g&&baseExerciseName(next.n)===base;if(!sameGroup&&!sameBase)break;idx.push(j);j++}
    out.push({indices:idx,entries:idx.map(k=>entries[k]),base});i=j;
  }
  return out;
}
function methodType(entries){const n=entries.map(e=>e.n||'').join(' ');if(/UNVRSL/.test(n))return'UNVRSL';if(/SLDR/.test(n))return'SLDR';if(/DS/.test(n))return'DS';if(/FST-7/.test(n))return'FST-7';if(/тест/i.test(n))return'TEST';return''}
function variantLabel(n='',si=0){
  let m=n.match(/UNVRSL\s+(\d+\/\d+)/i);if(m)return m[1];
  m=n.match(/SLDR\s+(\d+\/\d+)/i);if(m)return m[1];
  m=n.match(/DS\s+DS?(\d+)/i);if(m)return`DS${m[1]}`;
  if(/FST-7/i.test(n))return`${si+1}/7`;
  if(/тест/i.test(n))return'Тест';if(/back-off/i.test(n))return'Back';if(/тяжёл/i.test(n))return'Тяж.';if(/лёгк/i.test(n))return'Легк.';if(/субмакс/i.test(n))return'Субм.';
  return String(si+1);
}
function tempoOnly(v=''){return String(v).split('|')[0].trim()||'—'}
function groupRuleText(group){const t=methodType(group.entries),last=group.entries.at(-1);const finalRest=Number(last?.rest||0);if(t==='UNVRSL')return`UNVRSL · 3 раунда: тяжёлая тройка → 30 сек → лёгкая девятка · ${finalRest||'полный'} сек между раундами`;if(t==='SLDR')return`SLDR · 15 сек между мини-подходами · ${finalRest||'полный'} сек после блока`;if(t==='DS')return`Дроп-сет · без отдыха между сбросами · ${finalRest||'полный'} сек после блока`;if(t==='FST-7')return'FST-7 · 7 подходов · 20–40 сек отдыха';if(t==='TEST')return`Тестовый блок · отдых ${finalRest||300} сек`;return`Рабочие подходы · отдых ${finalRest||90} сек`}
function expandedSessionEntries(r){
  const entries=routineEntries(r),out=[];
  for(const group of groupIndexedEntries(entries)){
    const phases=group.entries,type=methodType(phases),compressed=type==='UNVRSL'&&(phases.length===2||phases.length===3)&&Number(phases[0]?.s||1)===1&&Number(phases[1]?.s||1)===1;
    // Numbered pairs in the weekly plan already represent one round each.
    if(!compressed || phases.some(e=>/UNVRSL\s+круг\s+\d+\/\d+/i.test(e.n))){out.push(...phases);continue}
    const lastIndex=group.indices.at(-1),fullRest=rest(r,entries[lastIndex],lastIndex),heavy=phases[0],light=phases[1];
    for(let round=0;round<3;round++){out.push({...heavy,_restOverride:30});out.push({...light,_restOverride:fullRest})}
    if(phases[2])out.push({...phases[2],_restOverride:fullRest});
  }
  return out;
}
function session(r){
  const entries=expandedSessionEntries(r);
  return {id:'s'+Date.now(),date:iso(),w:r.w,c:r.c,name:r.t,target:RPE[r.w],tempo:r.p||'',started:Date.now(),ended:null,
    ex:entries.map((e,i)=>({n:e.n,d:e.d||'',sd:e.sd||null,rest:rest(r,e,i,entries),g:e.g||null,sourceId:e.sourceId||null,mode:e.m?'cardio':'reps',set:Array.from({length:e.s||1},(_,j)=>e.m?{n:j+1,min:Number(e.m||0),rpe:'',rir:'',actualRpe:null,actualRir:null,ok:false}:{n:j+1,w:Number(e.w||0),r:Number(e.r||0),...(/back-off/i.test(e.n)&&Number(e.r)>0?{plannedReps:Number(e.r),targetRepMin:Number(e.r),targetRepMax:Number(e.r)}:{}),rpe:'',rir:'',actualRpe:null,actualRir:null,ok:false})}))};
}
function planPage(){
  const w=st.week||1,list=ROUTINES.filter(r=>r.w===w);
  $('#plan').innerHTML=`<div class="section">ТРЕНИРОВОЧНЫЙ ЦИКЛ</div><div class="weekbar">${[1,2,3,4,5,6,7,8].map(x=>`<button class="weekbtn ${x===w?'on':''}" onclick="st.week=${x};save();planPage()">W${x}</button>`).join('')}</div>
    <div class="card"><div class="row between"><div><div class="title">Неделя ${w}</div><div class="muted">${weekType(w)}</div></div><span class="chip green">RPE ${RPE[w]}</span></div></div>
    ${list.map(r=>`<div class="card routine" onclick="preview(${r.w},'${r.c}')"><h3>${esc(r.c)} · ${esc(r.t)}</h3><div class="muted">${esc(r.p||'')}</div><div class="chips"><span class="chip">${groupIndexedEntries(routineEntries(r)).length} упражнений</span><span class="chip">RPE ${RPE[w]}</span>${(st.planAdds?.[`${r.w}-${r.c}`]||[]).length?'<span class="chip green">+ своё</span>':''}</div></div>`).join('')}`;
}
// Keep the same input nodes when a late history refresh rebuilds the surrounding
// cards. Only reuse fields for the identical set object and handler.
const workoutFieldOwners = new WeakMap();
function mountWorkoutRows(root,session,markup){
  // Build in the live document so inline change handlers are compiled before reuse.
  const next=document.createElement('div');
  next.innerHTML=markup;
  const previous=new Map();
  if(root.dataset.mountedWorkout===String(session.id)){
    for(const input of root.querySelectorAll('.setrow input[onchange]')){
      previous.set(input.getAttribute('onchange'),input);
    }
  }
  const focused=document.activeElement;
  let restore=null;
  for(const field of next.querySelectorAll('.setrow input[onchange]')){
    const key=field.getAttribute('onchange');
    const indices=key.match(/(?:editWorkoutWeight|editSet)\(\s*(\d+)\s*,\s*(\d+)/);
    if(!indices) continue;
    const set=session.ex?.[+indices[1]]?.set?.[+indices[2]];
    if(!set) continue;
    const input=previous.get(key);
    if(!input || workoutFieldOwners.get(input)!==set){
      workoutFieldOwners.set(field,set);
      continue;
    }
    previous.delete(key);
    if(input===focused) restore={input,value:input.value,start:input.selectionStart,end:input.selectionEnd};
    for(const attr of [...input.attributes])if(!field.hasAttribute(attr.name))input.removeAttribute(attr.name);
    for(const attr of field.attributes)if(input.getAttribute(attr.name)!==attr.value)input.setAttribute(attr.name,attr.value);
    if(input!==focused)input.value=field.value;
    field.replaceWith(input);
  }
  root.replaceChildren(...next.childNodes);
  root.dataset.mountedWorkout=String(session.id);
  if(restore && restore.input.isConnected){
    const {input,value,start,end}=restore;
    input.focus({preventScroll:true});
    input.value=value;
    if(start!=null && end!=null)input.setSelectionRange(start,end);
  }
}
function startPage(){
  const s=st.current;
  if(!s){$('#start').innerHTML=`<div class="card"><div class="title">Нет активной тренировки</div><div class="muted" style="margin-top:6px">Выбери тренировку из плана или быстрым стартом.</div><button class="btn primary full" onclick="quick()">Выбрать тренировку</button></div>`;window.dispatchEvent(new CustomEvent('unvrsl:workout-rendered'));return}
  const pct=total(s)?Math.round(done(s)/total(s)*100):0,groups=groupIndexedEntries(s.ex),target=effortTargets(s,null,null);
  const markup=`<div class="card workout-head"><div class="row between"><div><div class="title">${esc(s.c)} · ${esc(s.name)}</div><div class="muted">W${s.w} · RPE ${target.rpe} · RIR ${target.rir} · темп ${esc(tempoOnly(s.tempo))}</div></div><span class="chip green">${pct}%</span></div><div class="progress"><i style="width:${pct}%"></i></div></div>
    ${groups.map(g=>exerciseGroupCard(s,g)).join('')}
    <div class="card workout-finish-card"><button type="button" class="btn primary full" data-workout-finish="1" onclick="finish()">Завершить тренировку</button><button type="button" class="btn danger full" onclick="cancelWorkout()">Отменить тренировку</button></div>`;
  mountWorkoutRows($('#start'),s,markup);
  window.dispatchEvent(new CustomEvent('unvrsl:workout-rendered'));
}
function exerciseGroupCard(s,group){
  const title=displayExerciseName(group.base),method=methodType(group.entries),last=group.entries.at(-1),finalRest=Number(last?.rest||0),allCardio=group.entries.every(e=>e.mode==='cardio');
  const rows=[];group.entries.forEach((e,local)=>{const ei=group.indices[local];e.set.forEach((x,si)=>rows.push({e,x,ei,si,label:e.phaseLabel||variantLabel(e.n,si)}))});
  return `<div class="exercise ${method?'method':''}"><div class="row between"><div class="grow"><button class="exname exlink" onclick="openExerciseDetailByName('${encodeURIComponent(group.base)}')">${esc(title)} <span class="info-dot">ⓘ</span></button><div class="rule-line">${esc(groupRuleText(group))}</div><div class="chips compact"><span class="chip green">RPE ${s.target}</span><span class="chip">темп ${esc(tempoOnly(s.tempo))}</span>${method?`<span class="chip method-chip">${method}</span>`:''}</div></div>${finalRest>0?`<button class="btn tiny" onclick="timer(${finalRest})">⏱</button>`:''}</div>${method?'<div class="method-strip"></div>':''}
    ${allCardio?`<div class="sethead cardiohead"><span>Сет</span><span>мин</span><span>RPE</span><span></span></div>${rows.map(z=>`<div class="setrow cardiorow"><span class="phase">${esc(z.label)}</span><input inputmode="decimal" value="${z.x.min||''}" placeholder="мин" onchange="editSet(${z.ei},${z.si},'min',this.value)"><input inputmode="decimal" value="${z.x.rpe||''}" placeholder="${s.target}" onchange="editSet(${z.ei},${z.si},'rpe',this.value)"><button class="check ${z.x.ok?'done':''}" onclick="toggleSet(${z.ei},${z.si})">${z.x.ok?'✓':'○'}</button></div>`).join('')}`:
    `<div class="sethead"><span>Сет</span><span>кг</span><span>${WorkoutDomain.legReps(group.entries[0])?'повт. / нога':'повт.'}</span><span>RPE</span><span>RIR</span><span></span></div>${rows.map(z=>{const target=effortTargets(s,z.e,z.x),repTarget=workoutRepTargetText(z.x);return`<div class="setrow"><span class="phase ${method?'accent-phase':''}">${esc(z.label)}</span><input inputmode="decimal" value="${z.x.w??''}" placeholder="0" onchange="editSet(${z.ei},${z.si},'w',this.value,this)">${workoutRepsInput(z.e,z.x,z.ei,z.si)}<input class="effort-input rpe-input" data-effort="rpe" inputmode="decimal" value="${z.x.rpe??''}" placeholder="${target.rpe}" aria-label="Фактический RPE, цель ${target.rpe}" onchange="editSet(${z.ei},${z.si},'rpe',this.value,this)"><input class="effort-input rir-input" data-effort="rir" inputmode="decimal" value="${z.x.rir??''}" placeholder="${target.rir}" aria-label="Фактический RIR, цель ${target.rir}" onchange="editSet(${z.ei},${z.si},'rir',this.value,this)"><button class="check ${z.x.ok?'done':''}" onclick="toggleSet(${z.ei},${z.si})">${z.x.ok?'✓':'○'}</button></div>`}).join('')}`}</div>`;
}


function preview(w,c){
  const r=rmap.get(`${w}-${c}`);if(!r)return toast('Тренировка не найдена');const entries=routineEntries(r),groups=groupIndexedEntries(entries);
  modal(`<div class="sheet-grabber"></div><div class="row between"><div><h2>${esc(r.c)} · ${esc(r.t)}</h2><div class="muted">W${r.w} · RPE ${RPE[r.w]} · темп ${esc(tempoOnly(r.p||''))}</div></div><button class="btn tiny" onclick="closeModal()">✕</button></div>${groups.map(g=>planGroupPreview(r,g)).join('')}<button class="btn primary full" onclick="begin(${r.w},'${r.c}')">Начать</button>`)
}
function planGroupPreview(r,g){const method=methodType(g.entries),title=displayExerciseName(g.base),desc=formatPrescription(g.entries);return `<div class="listline"><div class="row between"><button class="detail-name" onclick="openExerciseDetailByName('${encodeURIComponent(g.base)}')"><b>${esc(title)}</b></button>${method?`<span class="chip method-chip">${method}</span>`:''}</div><div class="muted small">${esc(desc)}</div><div class="muted small">RPE ${RPE[r.w]} · темп ${esc(tempoOnly(r.p||''))} · ${esc(planRestRule(r,g))}</div></div>`}
function formatPrescription(entries){
  if(methodType(entries)==='UNVRSL'&&(entries.length===2||entries.length===3)&&Number(entries[0]?.s||1)===1&&Number(entries[1]?.s||1)===1){
    const heavy=`${entries[0].w||'—'}×${entries[0].r||'—'}`,light=`${entries[1].w||'—'}×${entries[1].r||'—'}`,finish=entries[2]?`, затем ${entries[2].s||1}×${entries[2].r||'—'} – ${entries[2].w||'—'} кг`:'';
    return`3×(${heavy} + 30с + ${light})${finish}`;
  }
  return entries.map(e=>{if(e.m)return`${e.m} мин`;const w=e.w?`${e.w} кг · `:'';return e.s&&e.s>1?`${e.s}×${e.r||'—'} · ${w}`.replace(/ · $/,''):`${w}${e.r||'—'} повт.`}).join(' → ')
}
function planRestRule(r,g){const type=methodType(g.entries),entries=routineEntries(r),lastIndex=g.indices.at(-1),final=rest(r,entries[lastIndex],lastIndex);if(type==='UNVRSL')return`30с между тяжёлой и лёгкой фазой, ${final}с между раундами`;if(type==='SLDR')return`15с между мини-подходами, ${final}с после`;if(type==='DS')return`без отдыха в сбросах, ${final}с после`;if(type==='FST-7')return'20–40с между подходами';return`${final}с отдых`}
function quickWeek(w){const el=$('#quickList');if(!el)return;el.innerHTML=ROUTINES.filter(r=>r.w===w).map(r=>`<div class="listline row between"><div><b>${esc(r.c)} · ${esc(r.t)}</b><div class="muted small">RPE ${RPE[w]} · ${groupIndexedEntries(routineEntries(r)).length} упражнений</div></div><button class="btn tiny primary" onclick="begin(${r.w},'${r.c}')">Старт</button></div>`).join('')}

(()=>{
  if(document.querySelector('script[data-unvrsl-offline-strength-search-v341]'))return;
  const s=document.createElement('script');
  s.src='offline-strength-search.js?v=401';
  s.async=false;
  s.dataset.unvrslOfflineStrengthSearchV341='1';
  document.body.appendChild(s);
})();
