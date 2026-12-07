'use strict';
(()=>{
 if(window.__unvrslProgramBuilderRestored)return;window.__unvrslProgramBuilderRestored=true;
 const style=document.createElement('style');style.textContent=`.pbr-add-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:10px}.pbr-add{background:#27272b;border:1px solid #34343a;border-radius:16px;padding:11px 6px;font-weight:750}.pbr-badge{font-size:11px;font-weight:850;color:var(--green);text-transform:uppercase;margin-bottom:5px}.pbr-drop{color:var(--orange)}.pbr-super{border-color:color-mix(in srgb,var(--green) 42%,#343438)!important}.pbr-drop-row{border-color:color-mix(in srgb,var(--orange) 42%,#343438)!important}.pbr-picked{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.pbr-picked>div{background:#17171a;border:1px solid #303034;border-radius:14px;padding:10px}.pbr-picked span{display:block;color:#777;font-size:11px}.pbr-search{min-height:90px}`;document.head.appendChild(style);
 const day=(pid,wi,di)=>programById(pid)?.weeks?.[wi]?.days?.[di];
 const label=e=>e?.custom?(e.raw||e.n):ruExerciseName(e?.n||'');
 const meta=e=>e?.custom?inferCustomMeta(e.raw||e.n):{bp:e?.bp||'',tg:e?.tg||'',eq:e?.eq||''};
 let pickerMode='all';
 function records(q=''){
  const s=String(q).trim().toLowerCase();
  const matches=catalogRecords().filter(e=>{
    if(!e||e.custom)return false;
    if(!e.id)return false;
    const h=`${label(e)} ${e.n||''} ${BP_RU[e.bp]||''} ${EQ_RU[e.eq]||''}`.toLowerCase();
    return !s||h.includes(s)
  });return (window.BetaTraining?.list(matches,pickerMode,label)||matches).slice(0,100)
 }
 function row(e,pid,wi,di,mode){const t=label(e),m=e.image||e.gif||'',thumb=m?`<img class="ex-thumb" src="${mediaUrl(m)}" loading="lazy" decoding="async">`:'<div class="ex-thumb placeholder">🏋︎</div>';return `<button class="card exlib exlib-btn" onclick="pbrPick('${pid}',${wi},${di},'${encodeURIComponent(e.id)}','${mode}')"><div class="exercise-list-row">${thumb}<div class="grow"><b>${esc(t)}</b><div class="catalog-meta">${esc(BP_RU[e.bp]||'—')} · ${esc(EQ_RU[e.eq]||'—')}</div></div><span class="chev">›</span></div></button>`}
 function renderResults(pid,wi,di,mode,q){const h=document.getElementById('pbrResults');if(!h)return;const a=records(q),name=String(q).trim();h.innerHTML=a.map((e,i)=>`<div class="bt-pick-row">${row(e,pid,wi,di,mode)}<button type="button" class="bt-favorite" data-pbr-fav="${i}" aria-pressed="${window.BetaTraining?.favorite(label(e))||false}" aria-label="Избранное: ${esc(label(e))}">${window.BetaTraining?.favorite(label(e))||false?'★':'☆'}</button></div>`).join('')+(name?`<button class="card exlib exlib-btn" onclick="pbrCustom('${pid}',${wi},${di},'${encodeURIComponent(name)}','${mode}')"><b>＋ Добавить «${esc(name)}» как своё упражнение</b></button>`:'');h.onclick=event=>{const b=event.target.closest('[data-pbr-fav]');if(!b)return;const e=a[Number(b.dataset.pbrFav)];if(e){window.BetaTraining?.toggle(label(e));renderResults(pid,wi,di,mode,q)}}}
 let groupDraft=null,groupScroll=0;
 const groupTitle=n=>n===2?'Суперсет':n===3?'Трисет':n>=4?'Гигантский сет':'Связка упражнений';
 const letter=i=>String.fromCharCode(65+i);
 function picker(pid,wi,di,mode,titleText){pickerMode='all';modal(`<div class="sheet-grabber"></div><div class="row between"><div><h2>${titleText}</h2></div><button class="btn tiny" onclick="${mode==='groupAdd'||mode==='groupReplace'?'pbrGroupBack()':`openProgramEditor('${pid}',${wi},${di})`}">←</button></div>${mode==='groupAdd'||mode==='groupReplace'?`<p class="pbr-first-choice">${(groupDraft?.items||[]).map((x,i)=>letter(i)+' · '+esc(x.n)).join('<br>')||'Выбери первое упражнение'}<br><small>${mode==='groupReplace'?'Замена упражнения':'Добавление в связку'}</small></p>`:''}<input id="pbrSearch" class="search" autocomplete="off" placeholder="Поиск упражнения" oninput="pbrFilter('${pid}',${wi},${di},'${mode}',this.value)"><div class="bt-tabs" id="pbrFilters"><button type="button" data-bt-filter="all" aria-pressed="true">Все</button><button type="button" data-bt-filter="recent" aria-pressed="false">Недавние</button><button type="button" data-bt-filter="favorite" aria-pressed="false">Избранное</button></div><div id="pbrResults" class="pbr-search"></div>`);document.getElementById('pbrFilters').onclick=event=>{const b=event.target.closest('[data-bt-filter]');if(!b)return;pickerMode=b.dataset.btFilter;for(const x of b.parentNode.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));renderResults(pid,wi,di,mode,document.getElementById('pbrSearch').value)};renderResults(pid,wi,di,mode,'');setTimeout(()=>document.getElementById('pbrSearch')?.focus(),30)}
 let searchFrame=0;window.pbrFilter=(pid,wi,di,mode,q)=>{if(searchFrame)cancelAnimationFrame(searchFrame);const host=document.getElementById('pbrResults');searchFrame=requestAnimationFrame(()=>{searchFrame=0;if(host&&host===document.getElementById('pbrResults'))renderResults(pid,wi,di,mode,q)})};
 window.pbrCustom=function(pid,wi,di,tok,mode){const n=decodeURIComponent(tok).trim();if(!n)return;if(!Array.isArray(st.customExercises))st.customExercises=[];if(!st.customExercises.some(x=>baseExerciseName(x.n||'').toLowerCase()===baseExerciseName(n).toLowerCase()))st.customExercises.push({n,created:Date.now()});save();const e={id:`custom:${n}`,n,raw:n,custom:true,...inferCustomMeta(n)};select(e,pid,wi,di,mode)};
 window.pbrPick=function(pid,wi,di,tok,mode){const e=findExercise(tok);if(!e)return toast('Упражнение не найдено');window.BetaTraining?.remember(label(e));select(e,pid,wi,di,mode)};
 function item(e){const m=meta(e);return{n:label(e),sourceId:e.custom?null:(e.rawId||String(e.id).replace(/^og:/,'')),bp:m.bp,tg:m.tg,eq:m.eq}}
 function select(e,pid,wi,di,mode){
  if(mode==='normal'){const x=item(e);return programExerciseForm({pid,wi,di,...x,existingIndex:null})}
  if(mode==='drop'){const x=item(e);programExerciseForm({pid,wi,di,...x,existingIndex:null});return setTimeout(()=>{const s=document.getElementById('pmMethod');if(s){s.value='DS';programMethodDefaults('DS')}},20)}
  if(!groupDraft||groupDraft.pid!==pid||groupDraft.wi!==wi||groupDraft.di!==di)return;
  if(mode==='groupReplace'){const i=groupDraft.replaceIndex;if(!Number.isInteger(i)||!groupDraft.items[i])return;groupDraft.items[i]=item(e);delete groupDraft.replaceIndex}
  else if(mode==='groupAdd'&&groupDraft.items.length<5){groupDraft.items.push(item(e));groupDraft.settings.push({r:10,w:0,transitionSec:groupDraft.betweenRest??15})}
  renderGroup(groupScroll);
 }
 function makeDraft(pid,wi,di,ei=null){
  const old=ei==null?null:day(pid,wi,di)?.ex?.[ei];
  const items=JSON.parse(JSON.stringify(old?.items||[]));
  return {pid,wi,di,ei,old,items,settings:items.map((_,i)=>({...old?.itemSettings?.[i],r:old?.itemSettings?.[i]?.r??10,w:old?.itemSettings?.[i]?.w??0,transitionSec:old?.itemSettings?.[i]?.transitionSec??old?.betweenRest??15})),rounds:old?.rounds??3,rpe:old?.rpe??(old?.rir!=null?10-Number(old.rir):8),betweenRest:old?.betweenRest??15,rest:old?.rest??120,note:old?.note||''};
 }
 function collectGroup(){
  if(!groupDraft||!document.getElementById('ssRounds'))return;
  const val=(id,fallback)=>document.getElementById(id)?.value??fallback;
  groupDraft.rounds=val('ssRounds',groupDraft.rounds);groupDraft.rpe=val('ssRpe',groupDraft.rpe);groupDraft.rest=val('ssRest',groupDraft.rest);groupDraft.note=val('ssNote',groupDraft.note);
  groupDraft.settings=groupDraft.settings.map((x,i)=>({...x,r:val('ssRep'+i,x.r),w:val('ssWeight'+i,x.w),transitionSec:val('ssTransition'+i,x.transitionSec)}));
 }
 function groupPicker(mode){
  const d=groupDraft;if(!d)return;
  groupScroll=document.getElementById('sheet')?.scrollTop||0;
  picker(d.pid,d.wi,d.di,mode,mode==='groupReplace'?'Заменить упражнение':'Добавить упражнение');
 }
 window.createProgramSuperset=function(pid,wi,di){groupDraft=makeDraft(pid,wi,di);renderGroup()};
 window.openFreeExerciseGroup=function(old,onSave,onCancel){groupDraft=makeDraft('free',0,0);if(old){const items=JSON.parse(JSON.stringify(old.items||[]));Object.assign(groupDraft,{old,items,settings:items.map((_,i)=>({r:old.itemSettings?.[i]?.r??10,w:old.itemSettings?.[i]?.w??0,transitionSec:old.itemSettings?.[i]?.transitionSec??old.betweenRest??15})),rounds:old.rounds??3,rpe:old.rpe??(old.rir!=null?10-Number(old.rir):8),rest:old.rest??120,note:old.note||''})}groupDraft.onSave=onSave;groupDraft.onCancel=onCancel;renderGroup()};
 window.createProgramDropset=function(pid,wi,di){picker(pid,wi,di,'drop','Дропсет')};
 function superForm(pid,wi,di,ei=null){groupDraft=makeDraft(pid,wi,di,ei);renderGroup()}
 window.pbrGroupBack=function(){if(groupDraft)renderGroup(groupScroll)};
 window.pbrGroupAdd=function(){if(!groupDraft||groupDraft.items.length>=5)return;collectGroup();groupPicker('groupAdd')};
 window.pbrGroupReplace=function(i){if(!groupDraft?.items[i])return;collectGroup();groupDraft.replaceIndex=i;groupPicker('groupReplace')};
 window.pbrGroupRemove=function(i){if(!groupDraft?.items[i])return;collectGroup();groupDraft.items.splice(i,1);groupDraft.settings.splice(i,1);renderGroup(document.getElementById('sheet')?.scrollTop)};
 window.pbrGroupMove=function(i,delta){const j=i+delta;if(!groupDraft?.items[i]||!groupDraft.items[j])return;collectGroup();for(const a of [groupDraft.items,groupDraft.settings])[a[i],a[j]]=[a[j],a[i]];renderGroup(document.getElementById('sheet')?.scrollTop)};
 window.pbrGroupCancel=function(){const d=groupDraft;groupDraft=null;if(d?.onCancel)d.onCancel();else if(d)openProgramEditor(d.pid,d.wi,d.di)};
 function renderGroup(scrollTop=0){
  const d=groupDraft;if(!d)return;
  const input=(id,value,min,max,step=1,description='')=>`<input id="${id}" type="number" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${esc(String(value))}" ${description?`aria-describedby="${description}"`:''}>`;
  const field=(id,label,value,min,max,step)=>`<div class="field"><label for="${id}">${label}</label>${input(id,value,min,max,step)}</div>`;
  const restField=(id,label,value,afterRound=false)=>`
    <div class="pbr-rest-step${afterRound?' pbr-round-rest':''}">
      <label for="${id}"><span aria-hidden="true">${afterRound?'↻':'↓'}</span> ${label}</label>
      <div class="pbr-rest-value">${input(id,value,0,600,1,id+'Unit')}<span id="${id}Unit">сек</span></div>
    </div>`;
  const steps=d.items.map((x,i)=>{
   const a=d.settings[i],key=letter(i),last=i===d.items.length-1;
   return `<div class="pbr-step">
      <div class="pbr-step-name"><span>${key}</span><b>${esc(x.n)}</b>
        <button type="button" class="pbr-item-remove" aria-label="Удалить упражнение ${key}" onclick="pbrGroupRemove(${i})">×</button>
      </div>
      <div class="pbr-pair">${field('ssRep'+i,'Повторы',a.r,1,100)}${field('ssWeight'+i,'Вес, кг',a.w,0,2000,'any')}</div>
      <div class="pbr-item-tools">
        <button type="button" class="btn tiny" aria-label="Заменить упражнение ${key}" onclick="pbrGroupReplace(${i})">Заменить</button>
        <button type="button" class="btn tiny" aria-label="Переместить ${key} выше" ${i===0?'disabled':''} onclick="pbrGroupMove(${i},-1)">↑</button>
        <button type="button" class="btn tiny" aria-label="Переместить ${key} ниже" ${last?'disabled':''} onclick="pbrGroupMove(${i},1)">↓</button>
      </div>
    </div>${last?'':restField('ssTransition'+i,`Переход ${key} → ${letter(i+1)}`,a.transitionSec)}`;
  }).join('');
  const canSave=d.items.length>=2;
  modal(`<h2>${groupTitle(d.items.length)}</h2>
    <div class="pbr-group-intro">2–5 упражнений подряд · отдых между кругами</div>
    <div class="pbr-group-count"><b>Упражнения</b><span>${d.items.length} / 5</span></div>
    <div class="pbr-sequence">${steps}</div>
    ${d.items.length<5?'<button type="button" class="btn full pbr-group-add" onclick="pbrGroupAdd()">＋ Добавить упражнение</button>':''}
    ${canSave?'':'<p class="pbr-group-hint">Добавь минимум два упражнения.</p>'}
    <div class="pbr-pair pbr-group-settings">${field('ssRounds','Круги',d.rounds,1,20)}${field('ssRpe','RPE',d.rpe,1,10,.5)}${field('ssRir','RIR',Number((10-Number(d.rpe)).toFixed(1)),0,9,.5)}</div>
    ${restField('ssRest','Отдых после круга',d.rest,true)}
    <details class="pbr-note-details" ${d.note?'open':''}><summary>Комментарий (необязательно)</summary><div class="field pbr-group-note"><input id="ssNote" aria-label="Комментарий" value="${esc(d.note)}"></div></details>`,
    `<div class="pbr-group-actions"><button type="button" class="btn" onclick="pbrGroupCancel()">Отмена</button>
    <button type="button" class="btn primary" onclick="pbrSaveGroup()" ${canSave?'':'disabled'}>${d.old?'Сохранить':'Добавить связку'}</button></div>`);
  const rpeInput=document.getElementById('ssRpe'),rirInput=document.getElementById('ssRir');
  const sync=(from,to,min,max,commit=false)=>{const raw=String(from.value).trim().replace(',','.');if(!raw||!Number.isFinite(Number(raw)))return;const n=Number(raw);if(!commit&&(n<min||n>max||n*2%1!==0))return;const bounded=Math.max(min,Math.min(max,Math.round(n*2)/2));if(commit)from.value=String(bounded);to.value=String(Number((10-bounded).toFixed(1)))};
  if(rpeInput&&rirInput){for(const [from,to,min,max] of [[rpeInput,rirInput,1,10],[rirInput,rpeInput,0,9]]){from.addEventListener('input',()=>sync(from,to,min,max));from.addEventListener('change',()=>sync(from,to,min,max,true))}}
  const sheet=document.getElementById('sheet');
  if(sheet&&scrollTop)sheet.scrollTop=scrollTop;
 }
 function validatedGroup(d){
  if(d.items.length<2||d.items.length>5)throw Error('Выбери от 2 до 5 упражнений');
  const num=(v,min,max,label,integer=false)=>{const s=String(v??'').trim().replace(',','.'),n=Number(s);if(!s||!Number.isFinite(n)||n<min||n>max||integer&&!Number.isInteger(n))throw Error('Проверь: '+label);return n};
  const itemSettings=d.settings.map((x,i)=>({...x,r:num(x.r,1,100,letter(i)+' · повторы',true),w:num(x.w,0,2000,letter(i)+' · вес'),transitionSec:num(x.transitionSec??d.betweenRest,0,600,letter(i)+' · переход',true)}));
  const rpe=num(d.rpe,1,10,'RPE');if(rpe*2%1!==0)throw Error('RPE должен быть с шагом 0,5');
  return {...d.old,id:d.old?.id||uid('pex'),n:d.items.map(x=>x.n).join(' + '),method:'SUPERSET',items:JSON.parse(JSON.stringify(d.items)),rounds:num(d.rounds,1,20,'круги',true),itemSettings,rpe,rir:Number((10-rpe).toFixed(1)),betweenRest:itemSettings[0].transitionSec,rest:num(d.rest,0,600,'отдых после круга',true),note:String(d.note||'').trim()};
 }
 window.pbrSaveGroup=function(){const draft=groupDraft;if(!draft)return;collectGroup();let obj;try{obj=validatedGroup(draft)}catch(e){toast(e.message);return}if(draft.onSave){groupDraft=null;return draft.onSave(obj)}const p=programById(draft.pid),d=day(draft.pid,draft.wi,draft.di);if(!d||!p)return;if(draft.ei==null)d.ex.push(obj);else d.ex[draft.ei]=obj;p.updated=Date.now();save();groupDraft=null;openProgramEditor(draft.pid,draft.wi,draft.di)};
 const oldEdit=window.editProgramExercise;window.editProgramExercise=function(pid,wi,dayId,ei){const p=programById(pid),w=p?.weeks?.[wi],d=w?.days?.find(x=>x.id===dayId),e=d?.ex?.[ei];if(e?.method==='SUPERSET'){programUi.day=w.days.indexOf(d);return superForm(pid,wi,programUi.day,ei)}return oldEdit.apply(this,arguments)};
 const oldRow=window.programExerciseRow;window.programExerciseRow=function(p,d,e,ei){
 if(e?.method==='SUPERSET'){
 const items=e.items||[],wi=programUi.week,steps=items.map((item,i)=>{const x=e.itemSettings?.[i]||{};return `<div class="pbr-ss-line"><span>${letter(i)}</span><div><b>${esc(item.n)}</b><small>${x.r??10} повт. · ${x.w??0} кг</small></div></div>${i===items.length-1?'':`<div class="pbr-ss-rest">↓ ${x.transitionSec??e.betweenRest??0} сек · переход</div>`}`}).join('');
 return `<div class="program-ex pbr-super"><div class="row between"><div class="pbr-badge">${groupTitle(items.length)} · ${items.length} упр. · ${e.rounds||3} кр. · RPE ${e.rpe??8} / RIR ${Number((10-Number(e.rpe??8)).toFixed(1))}</div><button class="btn tiny" onclick="editProgramExercise('${p.id}',${wi},'${d.id}',${ei})">Изменить</button></div><div class="pbr-sequence">${steps}<div class="pbr-ss-rest pbr-ss-after">↻ ${e.rest??90} сек · отдых после круга</div></div><div class="mini-actions"><button onclick="moveProgramExercise('${p.id}',${wi},'${d.id}',${ei},-1)">↑</button><button onclick="moveProgramExercise('${p.id}',${wi},'${d.id}',${ei},1)">↓</button><button class="danger-text" onclick="removeProgramExercise('${p.id}',${wi},'${d.id}',${ei})">Удалить</button></div></div>`;
 }
 const h=oldRow(p,d,e,ei);return e?.method==='DS'?h.replace('class="program-ex"','class="program-ex pbr-drop-row"').replace('<div class="row between">','<div class="pbr-badge pbr-drop">↘ Дропсет</div><div class="row between">'):h;
 };
 window.programDayCard=function(p,w,d,di){
 const wi=programUi.week,ex=d.ex||[],cond=d.conditioning||[],count=ex.reduce((n,e)=>n+(e.method==='SUPERSET'?(e.items?.length||2):1),0),weekday=Number.isInteger(d.weekday)?['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][d.weekday]:'',date=d.date?d.date.split('-').reverse().slice(0,2).join('.'):'',meta=[weekday,date,count+' упр.',cond.length?cond.length+' интерв. блоков':''].filter(Boolean).join(' · ');
 const conditioning=cond.length?(window.conditioningEditorHtml?.(p,wi,di)||'').replace(/<button[^>]*onclick="conditioningOpen[^"]*"[^>]*>[^<]*<\/button>/,''):'';
 return `<div class="card program-day pbr-day"><div class="pbr-day-head"><div class="grow"><b>${esc(d.name)}</b><div class="muted small">${esc(meta)}</div></div><button class="btn tiny primary pbr-start" data-program-editor-start="1" ${ex.length||cond.length?'':'disabled'} onclick="return programStartFromEditorV386(event,'${p.id}',${wi},${di})">Старт</button><details class="pbr-day-menu"><summary aria-label="Действия тренировки">•••</summary><div><button class="btn tiny" onclick="renameProgramDaySheet('${p.id}',${wi},${di})">Переименовать</button><button class="btn tiny danger" onclick="deleteProgramDay('${p.id}',${wi},${di})">Удалить день</button></div></details></div>${ex.map((e,ei)=>programExerciseRow(p,d,e,ei)).join('')}${conditioning}<div class="pbr-day-actions"><button class="btn pbr-add-main" onclick="chooseProgramExercise('${p.id}',${wi},${di})">＋ Упражнение</button><button class="btn" onclick="createProgramSuperset('${p.id}',${wi},${di})">Связка</button><button class="btn" onclick="conditioningOpen('${p.id}',${wi},${di})">Интервалы</button></div></div>`;
 };
 const oldChoose=window.chooseProgramExercise;window.chooseProgramExercise=function(pid,wi,di,q=''){if(!programById(pid))return;picker(pid,wi,di,'normal','Добавить упражнение')};
})();
