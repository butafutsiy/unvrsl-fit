'use strict';
if(!Array.isArray(st.programs))st.programs=[];
if(!Array.isArray(st.programTemplates))st.programTemplates=[];
if(!st.programUi)st.programUi={};
let programUi={pid:null,week:0,day:0,query:''};
function uid(p='id'){return `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`}
function clone(x){return JSON.parse(JSON.stringify(x))}
const programModel=window.unvrslProgramModelV386;
if(!programModel)throw new Error('UNVRSL canonical program model is unavailable');
function programById(id){const p=programModel.findProgram(st.programs,id);return p?programModel.normalizeProgram(p,uid):null}
function templateById(id){const p=programModel.findProgram(st.programTemplates,id);return p?programModel.normalizeProgram(p,uid):null}
function ensureProgramShape(p){return programModel.normalizeProgram(p,uid)}
function migrateProgramsV386(){
 const result=programModel.normalizePrograms(st.programs,uid),templates=programModel.normalizePrograms(st.programTemplates,uid);
 st.programs=result.programs;st.programTemplates=templates.programs;
 window.__unvrslProgramsMigratedV386=true;
 const changed=result.changed||templates.changed;if(changed)try{save()}catch(error){console.warn('program migration v386',error)}
 return changed
}
migrateProgramsV386();
window.unvrslMigrateProgramsV386=migrateProgramsV386
const _planPageCoach=planPage;
planPage=function(){_planPageCoach();appendProgramStudio()}
function appendProgramStudio(){const root=$('#plan');if(!root)return;const list=st.programs.map(p=>`<div class="card coach-program"><div class="row between"><div class="grow"><div class="title">${esc(p.name)}</div><div class="muted small">${p.weeks.length} нед. · ${p.weeks.reduce((a,w)=>a+w.days.length,0)} тренировок</div></div><button class="btn tiny" onclick="openProgramEditor('${p.id}')">Открыть</button></div><div class="coach-actions"><button class="btn tiny" onclick="shareProgram('${p.id}')">Поделиться</button><button class="btn tiny" onclick="saveProgramAsTemplate('${p.id}')">В шаблоны</button><button class="btn tiny danger" onclick="deleteProgram('${p.id}')">Удалить</button></div></div>`).join('');root.insertAdjacentHTML('beforeend',`${window.intakeToolbarHtml?.()||''}<div class="section">МОИ ПРОГРАММЫ</div><div class="card"><div class="row between"><div><div class="title">Конструктор программ</div><div class="muted small">Недели, дни, упражнения, RPE, темп, отдых и методы сетов</div></div><button class="btn primary" onclick="newProgramSheet()">＋</button></div><div class="coach-actions"><button class="btn" onclick="templatesSheet()">Шаблоны</button><button class="btn" onclick="cloneBuiltInCycle()">Копия моего 8-недельного цикла</button></div></div>${list||'<div class="card muted">Пока нет своих программ.</div>'}`)}
function cycleOptionsFields(options={}){
 const weeks=options.weeks||8,days=options.daysPerWeek||3,manualWeeks=![4,6,8,10,12].includes(weeks),manual=options.periodizationMode==='manual',none=options.periodizationMode==='none';
 return `<div class="np-setup"><section class="np-section"><h3>Структура программы</h3><div class="np-grid"><div class="field"><label for="npWeeks">Недели</label><select id="npWeeks" onchange="cycleOptionsChanged(true)">${[4,6,8,10,12].map(n=>`<option value="${n}" ${n===weeks?'selected':''}>${n}</option>`).join('')}<option value="manual" ${manualWeeks?'selected':''}>Свой срок</option></select></div><div class="field"><label for="npDays">Тренировок / нед.</label><select id="npDays" onchange="cycleOptionsChanged()">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${n===days?'selected':''}>${n}</option>`).join('')}</select></div><div class="field np-wide" id="npManualWeeksField" ${manualWeeks?'':'hidden'}><label for="npManualWeeks">Недели · 1–52</label><input id="npManualWeeks" type="number" inputmode="numeric" min="1" max="52" value="${weeks}" onchange="cycleOptionsChanged(true)"></div></div><p class="np-duration" id="npDuration" aria-live="polite"></p><details class="np-preview np-schedule"${options.startDate||options.targetDate||options.trainingWeekdays?.length?' open':''}><summary>Расписание · необязательно <span aria-hidden="true">⌄</span></summary><div class="np-weekdays" role="group" aria-label="Тренировочные дни">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((label,i)=>`<button type="button" data-np-weekday="${i}" aria-pressed="${!!options.trainingWeekdays?.includes(i)}" onclick="cycleToggleWeekday(this)">${label}</button>`).join('')}</div><small class="np-help" id="npWeekdayHint"></small><div class="np-grid np-date-grid"><div class="field"><label for="npStart">Начало</label><input id="npStart" type="date" value="${esc(options.startDate||'')}" onchange="cycleRefreshSchedule()"></div><div class="field"><label for="npTarget">Окончание</label><input id="npTarget" type="date" value="${esc(options.targetDate||'')}" onchange="cycleRefreshSchedule()"></div></div><small id="npTargetHint" class="np-help"></small></details></section>
 <section class="np-section"><h3>Периодизация</h3><select id="npPeriodization" hidden onchange="cycleOptionsChanged()" aria-label="Режим периодизации"><option value="auto" ${!manual&&!none?'selected':''}>Автоматически</option><option value="manual" ${manual?'selected':''}>Вручную</option><option value="none" ${none?'selected':''}>Без периодизации</option></select><div class="np-mode" role="group" aria-label="Режим периодизации"><button type="button" data-np-mode="auto" aria-pressed="${!manual&&!none}" onclick="cycleSetMode('auto')">Авто</button><button type="button" data-np-mode="manual" aria-pressed="${manual}" onclick="cycleSetMode('manual')">Вручную</button><button type="button" data-np-mode="none" aria-pressed="${none}" onclick="cycleSetMode('none')">Без периодизации</button></div><p id="npModeHelp" class="np-help"></p><label id="npTestLabel" class="np-test"><span><b>Тест в конце цикла</b><small>Контроль силовых результатов</small></span><input id="npTest" type="checkbox" ${options.testWeek!==false?'checked':''} onchange="cycleOptionsChanged()"></label><div id="npPhases" data-np-stored-profiles="${esc(JSON.stringify(options.weekProfiles||[]))}"></div></section>
 <details class="np-section np-optional"${options.goal?' open':''}><summary>Дополнительные настройки <span aria-hidden="true">⌄</span></summary><div class="field"><label for="npGoal">Заметка к циклу</label><input id="npGoal" value="${esc(options.goal||'')}" placeholder="Необязательно"></div></details></div>`;
}
window.cycleSetMode=function(mode){const el=$('#npPeriodization');if(!el||!['auto','manual','none'].includes(mode))return;el.value=mode;cycleOptionsChanged();};
function cycleDateRange(start,weeks,days){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(start||'')||!Number.isInteger(weeks)||weeks<1||weeks>52||!Number.isInteger(days)||days<1||days>7)return null;
 const date=Date.parse(start+'T12:00:00Z');if(!Number.isFinite(date))return null;
 const at=n=>new Date(date+n*86400000).toISOString().slice(0,10);
 return {min:at((weeks-1)*7+days-1),max:at(weeks*7-1)};
}
function cycleStoredProfiles(host){try{return JSON.parse(host.dataset.npStoredProfiles||'[]')}catch(_){return []}}
function cycleLoadDrafts(host){try{return JSON.parse(host.dataset.manualLoads||'{}')}catch(_){return {}}}
function cycleReadLoadRow(row){return Object.fromEntries([...row.querySelectorAll('[data-np-load]')].map(el=>[el.dataset.npLoad,el.value]))}
function cycleCaptureLoads(host){
 const drafts=cycleLoadDrafts(host);
 host.querySelectorAll('.np-manual-row').forEach(row=>{const phase=row.querySelector('[data-cycle-phase]')?.value;if(phase)drafts[row.dataset.npWeek]={phase,values:cycleReadLoadRow(row)}});
 host.dataset.manualLoads=JSON.stringify(drafts);return drafts;
}
function cycleProfileSeed(host,phase,i){const old=cycleStoredProfiles(host)[i];return old?.phase===phase?old:Object.values(WorkoutDomain.weekProfiles).find(p=>p.phase===phase)}
function cycleDefaultLoadValues(pr){return {baseMin:pr.pct[0],baseMax:pr.pct[1],isoMin:pr.isolation.pct[0],isoMax:pr.isolation.pct[1]}}
function cycleLoadFields(pr,i,draft){
 const values=draft?.phase===pr.phase?draft.values:cycleDefaultLoadValues(pr);
 return `<div class="np-load-grid">${[['База, %','base'],['Изоляция, %','iso']].map(([label,key])=>`<div class="np-load-pair"><span>${label}</span><div><input type="number" inputmode="decimal" step="0.5" min="${key==='base'?40:0}" max="110" data-np-load="${key}Min" aria-label="W${i+1}, ${label}, от" value="${esc(values[key+'Min']??'')}" ${pr.test?'disabled':''} onchange="cycleManualLoadChanged(this)"><i>–</i><input type="number" inputmode="decimal" step="0.5" min="${key==='base'?40:0}" max="110" data-np-load="${key}Max" aria-label="W${i+1}, ${label}, до" value="${esc(values[key+'Max']??'')}" ${pr.test?'disabled':''} onchange="cycleManualLoadChanged(this)"></div></div>`).join('')}</div>${pr.test?'<small class="np-load-note">Тест 1ПМ · специальная схема, без изоляции</small>':''}`;
}
function cycleLoadPair(values,key,i,min){
 const raw=[values[key+'Min'],values[key+'Max']],pair=raw.map(x=>Number(String(x??'').replace(',','.')));
 if(raw.some(x=>x==null||String(x).trim()==='')||pair.some(x=>!Number.isFinite(x)||x<min||x>110)||pair[0]>pair[1])throw Error('W'+(i+1)+': проверь проценты '+(key==='base'?'базы':'изоляции')+' (от '+min+' до 110)');
 return pair;
}
function cycleCustomProfile(seed,values,i){
 const pr=clone(seed);pr.week=i+1;if(pr.test)return pr;
 const base=cycleLoadPair(values,'base',i,40),iso=cycleLoadPair(values,'iso',i,0);
 const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 if(!same(base,pr.pct)){
   pr.base={...WorkoutDomain.bandPrescription(base),pct:base};
   pr.isolation={...WorkoutDomain.bandPrescription(base,true)};
   pr.pct=base;pr.rpe=[...pr.base.rpe];
 }
 if(iso[0]===0&&iso[1]===0){pr.isolation={pct:iso,sets:0,reps:[0,0],rpe:[0,0],rir:[0,0]};}
 else{
   if(iso[0]===0)throw Error('W'+(i+1)+': укажи положительный диапазон изоляции или 0–0 для отключения');
   if(!pr.isolation.sets){
     const fallback=seed.isolation.sets?seed.isolation:WorkoutDomain.bandPrescription([70,75],true);
     pr.isolation=clone(fallback);
   }
   pr.isolation.pct=iso;
 }
 return pr;
}
window.cycleManualLoadChanged=function(el){
 const row=el.closest('.np-manual-row'),host=$('#npPhases');if(!row||!host)return;
 const phase=row.querySelector('[data-cycle-phase]')?.value,i=Number(row.dataset.npWeek),seed=cycleProfileSeed(host,phase,i);if(!seed||seed.test)return;
 // If isolation still matches the previous automatic prescription, follow the new base band.
 if(el.dataset.npLoad?.startsWith('base')){
   try{const values=cycleReadLoadRow(row),base=cycleLoadPair(values,'base',i,40),prev=JSON.parse(row.dataset.autoIso||'null')||seed.isolation.pct,iso=[Number(values.isoMin),Number(values.isoMax)],next=WorkoutDomain.bandPrescription(base,true).pct;
   if(iso.every((v,j)=>v===prev[j])){row.querySelector('[data-np-load="isoMin"]').value=next[0];row.querySelector('[data-np-load="isoMax"]').value=next[1];}
   row.dataset.autoIso=JSON.stringify(next);}catch(_){}
 }
 cycleCaptureLoads(host);
};
function cycleSelectedWeekdays(){return [...document.querySelectorAll('#sheet [data-np-weekday][aria-pressed="true"]')].map(b=>Number(b.dataset.npWeekday))}
window.cycleRefreshSchedule=function(){
 const w=$('#npWeeks'),weeks=w?.value==='manual'?Number($('#npManualWeeks')?.value):Number(w?.value),days=Number($('#npDays')?.value),chosen=cycleSelectedWeekdays(),start=$('#npStart')?.value,end=$('#npTarget')?.value;
 $('#npDuration').textContent=Number.isInteger(weeks)&&weeks>=1&&weeks<=52?weeks+' нед. · '+weeks*days+' тренировок':'Укажи от 1 до 52 недель';
 $('#npWeekdayHint').textContent=chosen.length?'Выбрано '+chosen.length+' из '+days+' дней'+(chosen.length===days?'':' · уточни расписание'):'Можно не выбирать: распределишь тренировки сам.';
 $('#npTargetHint').textContent=start&&end&&end<start?'Окончание раньше начала.':'Даты можно оставить пустыми.';
};
window.cycleToggleWeekday=function(b){const on=b.getAttribute('aria-pressed')==='true',days=Number($('#npDays')?.value);if(!on&&cycleSelectedWeekdays().length>=days){toast('Выбрано '+days+' дней. Сначала убери один из них.');return}b.setAttribute('aria-pressed',String(!on));cycleRefreshSchedule();};
window.cycleOptionsChanged=function(resize=false,saved){
 const select=$('#npWeeks');if(!select)return;
 const total=select.value==='manual'?Number($('#npManualWeeks')?.value):Number(select.value),days=Number($('#npDays')?.value),mode=$('#npPeriodization')?.value||'auto',manual=mode==='manual',none=mode==='none',host=$('#npPhases');
 $('#npManualWeeksField').hidden=select.value!=='manual';$('#npTestLabel').hidden=manual||none;
 document.querySelectorAll('#sheet [data-np-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.npMode===mode)));
 $('#npModeHelp').textContent=none?'Только недели и тренировочные дни. Упражнения, веса, подходы, повторы, RPE, темп и отдых задаются самостоятельно.':manual?'Выбери фазу и проценты 1ПМ для каждой недели. RPE, повторы и подходы подбираются по таблице нагрузки; их можно уточнить в профиле недели.':'Фазы и нагрузка подбираются по длительности цикла.';
 cycleRefreshSchedule();
 const drafts=cycleCaptureLoads(host);
 const current=[...host.querySelectorAll('[data-cycle-phase]')].map(x=>x.value);
 let prior=[];try{prior=JSON.parse(host.dataset.manualPhases||'[]')}catch(_){}
 if(saved)prior=saved;else if(current.length)prior=[...current,...prior.slice(current.length)];
 host.dataset.manualPhases=JSON.stringify(prior);
 if(none){host.innerHTML='';return;}
 try{
  const auto=WorkoutDomain.cycleProfiles(total,{testWeek:$('#npTest')?.checked!==false}),phases=Object.values(WorkoutDomain.weekProfiles);
  const schedule=auto.map((pr,i)=>phases.some(x=>x.phase===prior[i])?prior[i]:pr.phase);
  const profiles=manual?WorkoutDomain.cycleProfiles(total,{periodizationMode:'manual',phaseSchedule:schedule}):auto;
  const rows=profiles.map((pr,i)=>{
   if(!manual)return `<div class="np-phase-row"><b>W${i+1}</b><span>${esc(pr.focus)}</span><span class="np-phase-pct">${pr.pct.join('–')}%</span></div>`;
   const seed=cycleProfileSeed(host,pr.phase,i)||pr,draft=drafts[i];let autoIso=seed.isolation.pct;
   if(draft?.phase===pr.phase)try{const base=cycleLoadPair(draft.values,'base',i,40);if(base.some((v,j)=>v!==seed.pct[j]))autoIso=WorkoutDomain.bandPrescription(base,true).pct}catch(_){}
   return `<div class="np-manual-row" data-np-week="${i}" data-auto-iso="${esc(JSON.stringify(autoIso))}"><div class="np-phase-row"><b>W${i+1}</b><select aria-label="Фаза недели ${i+1}" data-cycle-phase="${i}" onchange="cyclePhaseChanged(this)">${phases.map(x=>`<option value="${esc(x.phase)}" ${pr.phase===x.phase?'selected':''}>${esc(x.focus)}</option>`).join('')}</select></div><div class="np-load-fields">${cycleLoadFields(seed,i,draft)}</div></div>`;
  }).join('');
  host.innerHTML=manual?`<div class="np-phase-heading"><b>Фазы по неделям</b><button type="button" class="btn tiny" onclick="cycleResetManualPhases()">По схеме</button></div><div class="np-phase-list">${rows}</div>`:`<details class="np-preview"><summary>Посмотреть план цикла · ${total} нед. <span aria-hidden="true">⌄</span></summary><div class="np-phase-list">${rows}</div></details>`;
 }catch(error){host.innerHTML=`<p class="np-help">${esc(error.message)}</p>`;}
};
window.cyclePhaseChanged=function(el){
 const host=$('#npPhases'),row=el.closest('.np-manual-row'),i=Number(el.dataset.cyclePhase),seed=cycleProfileSeed(host,el.value,i);
 if(!host||!row||!seed)return;
 row.querySelector('.np-load-fields').innerHTML=cycleLoadFields(seed,i);row.dataset.autoIso=JSON.stringify(seed.isolation.pct);
 host.dataset.manualPhases=JSON.stringify([...host.querySelectorAll('[data-cycle-phase]')].map(x=>x.value));cycleCaptureLoads(host);
};
window.cycleResetManualPhases=function(){const host=$('#npPhases');if(host){host.innerHTML='';host.dataset.manualLoads='{}';host.dataset.npStoredProfiles='[]';}cycleOptionsChanged(false,[]);};
window.readCycleOptions=function(){
 const mode=$('#npPeriodization')?.value||'auto',manual=mode==='manual',host=$('#npPhases'),rows=manual?[...host.querySelectorAll('.np-manual-row')]:[],phaseSchedule=manual?rows.map(row=>row.querySelector('[data-cycle-phase]').value):null;
 const weekProfiles=manual?rows.map((row,i)=>cycleCustomProfile(cycleProfileSeed(host,phaseSchedule[i],i),cycleReadLoadRow(row),i)):null;
 return {weeks:$('#npWeeks')?.value==='manual'?Number($('#npManualWeeks')?.value):Number($('#npWeeks')?.value),daysPerWeek:Number($('#npDays')?.value),startDate:$('#npStart')?.value||null,targetDate:$('#npTarget')?.value||null,flexibleSchedule:true,trainingWeekdays:cycleSelectedWeekdays(),goal:$('#npGoal')?.value||'',testWeek:mode==='none'?false:manual?phaseSchedule.some(id=>Object.values(WorkoutDomain.weekProfiles).some(p=>p.phase===id&&p.test)):$('#npTest')?.checked!==false,periodizationMode:mode,...(manual?{phaseSchedule,weekProfiles}:{})};
};
function newProgramSheet(){modal(`<div class="sheet-grabber"></div><h2>Новая программа</h2><div class="field np-name"><label for="npName">Название</label><input id="npName" value="Новая программа"></div>${cycleOptionsFields()}<button class="btn primary full np-submit" onclick="createProgram()">Создать программу</button>`);cycleOptionsChanged();}
function createProgram(){
 if(window.__unvrslProgramCreatingV386)return false;
 const name=String($('#npName')?.value||'').trim()||'Программа';
 let cycle;try{cycle=WorkoutDomain.generateCycle(readCycleOptions())}catch(error){toast(error.message);return false}
 const p=ensureProgramShape({id:uid('prog'),name,created:Date.now(),updated:Date.now(),...cycle});
 p.weeks.forEach(w=>w.days.forEach(d=>d.id=uid('day')));
 window.__unvrslProgramCreatingV386=true;
 try{st.programs.push(p);save();openProgramEditor(p.id,0,0)}catch(error){st.programs=st.programs.filter(item=>item!==p);console.error('program create v386',error);toast('Не удалось сохранить программу')}finally{queueMicrotask(()=>{window.__unvrslProgramCreatingV386=false})}
 return false
}
function deleteProgram(id){const p=programById(id);if(!p||!confirm(`Удалить программу «${p.name}»?`))return;st.programs=st.programs.filter(x=>x.id!==id);save();closeModal();planPage()}
function openProgramEditor(id,week=0,day=0){
 const p=programById(id);if(!p){toast('Программа не найдена');return false}
 const active=document.querySelector('.page.active')?.id;if(active==='programs'||active==='plan')window.__unvrslProgramEditorReturnPageV386=active;
 ensureProgramShape(p);programUi={pid:String(p.id),week:Math.max(0,Math.min(Number(week)||0,Math.max(0,p.weeks.length-1))),day:Math.max(0,Number(day)||0),query:''};
 try{renderProgramEditor();return false}catch(error){console.error('program open v386',error);toast('Не удалось открыть программу');return false}
}
function programEditorCloseV386(){
 const target=window.__unvrslProgramEditorReturnPageV386;closeModal();
 if(target==='programs'&&typeof window.trainerProgramsPage==='function')window.trainerProgramsPage();else planPage()
}
window.programEditorCloseV386=programEditorCloseV386;window.programEditorCloseV385=programEditorCloseV386
let programSaveBusy=false;
async function saveProgram(id){
 const p=programById(id);if(!p||programSaveBusy)return false;
 programSaveBusy=true;
 const button=document.getElementById('saveProgramButton');if(button)button.disabled=true;
 const status=document.getElementById('saveProgramStatus');
 try{
  p.updated=p.updatedAt=Date.now();
  const ok=window.persistWorkoutState?await window.persistWorkoutState():save();
  if(ok===false)throw Error('Не удалось сохранить программу на устройстве. Повтори попытку.');
  if(button&&document.getElementById('saveProgramButton')===button)programEditorCloseV386();
  toast('Программа сохранена');
  return true;
 }catch(error){const message='Не удалось сохранить программу. Освободи место на устройстве и повтори попытку.';if(status)status.textContent=message;else toast(message);return false}
 finally{programSaveBusy=false;if(button)button.disabled=false}
}
function renderProgramEditor(){
 const p=programById(programUi.pid);if(!p)return false;ensureProgramShape(p);
 const w=p.weeks[programUi.week]||p.weeks[0];if(!w)return false;
 const sheet=document.getElementById('sheet'),key=`${p.id}|${programUi.week}`,keep=sheet?.dataset?.programEditorKey===key&&document.getElementById('modal')?.classList.contains('show'),scroll=keep?sheet.scrollTop:0;
 modal(`<div class="sheet-grabber"></div><div class="row between"><div><h2>${esc(p.name)}</h2><div class="muted">Конструктор программы</div></div><button class="btn tiny" onclick="programEditorCloseV386()">✕</button></div><div class="weekbar">${p.weeks.map((x,i)=>`<button class="weekbtn ${i===programUi.week?'on':''}" onclick="programUi.week=${i};renderProgramEditor()">W${i+1}</button>`).join('')}</div><div class="coach-actions wp-week-actions"><button class="btn tiny" onclick="renameProgramSheet('${p.id}')">Переименовать</button><button class="btn tiny" onclick="copyProgramWeek('${p.id}',${programUi.week})">Копировать W${programUi.week+1}</button><button class="btn tiny" onclick="addProgramWeek('${p.id}')">＋ Неделя</button></div>${window.cycleEditorHtml?.(p,programUi.week)||''}${window.intakeReviewBanner?.(p)||''}<div class="section">НЕДЕЛЯ ${programUi.week+1}</div>${w.days.map((d,di)=>programDayCard(p,w,d,di)).join('')}<button class="btn full" onclick="addProgramDay('${p.id}',${programUi.week})">＋ Добавить тренировку</button><button id="saveProgramButton" class="btn primary full" style="margin-top:12px" onclick="saveProgram('${p.id}')">Сохранить программу</button><p id="saveProgramStatus" class="muted small" role="status">Изменения сохраняются автоматически на этом устройстве.</p><div class="coach-actions"><button class="btn primary" onclick="shareProgram('${p.id}')">Поделиться программой</button><button class="btn" onclick="saveProgramAsTemplate('${p.id}')">Сохранить как шаблон</button></div>`);
 const next=document.getElementById('sheet');if(next){next.dataset.programEditorKey=key;next.scrollTop=keep?scroll:0}document.getElementById('modal')?.classList.add('px-program-modal');
 window.dispatchEvent(new CustomEvent('unvrsl:program-editor-rendered',{detail:{key}}));return true
}
function programDayCard(p,w,d,di){return `<div class="card program-day"><div class="row between"><div class="grow"><b>${esc(d.name)}</b><div class="muted small">${d.ex.length} упражнений</div></div><button class="btn tiny primary" data-program-editor-start="1" onclick="return programStartFromEditorV386(event,'${p.id}',${programUi.week},${di})">Старт</button></div><div class="coach-actions"><button class="btn tiny" onclick="renameProgramDaySheet('${p.id}',${programUi.week},${di})">Название</button><button class="btn tiny" onclick="chooseProgramExercise('${p.id}',${programUi.week},${di})">＋ Упражнение</button><button class="btn tiny danger" onclick="deleteProgramDay('${p.id}',${programUi.week},${di})">Удалить день</button></div>${d.ex.length?d.ex.map((e,ei)=>programExerciseRow(p,d,e,ei)).join(''):'<div class="muted small" style="padding:12px 2px">Добавь упражнения из русской базы.</div>'}</div>`}
function programExerciseRow(p,d,e,ei){const method=e.method&&e.method!=='STANDARD'?e.method:'';return `<div class="program-ex" draggable="true" ondragstart="programDragStart(event,'${p.id}',${programUi.week},'${d.id}',${ei})" ondragover="event.preventDefault()" ondrop="programDrop(event,'${p.id}',${programUi.week},'${d.id}',${ei})"><div class="row between"><div class="grow"><b>${esc(e.n)}</b><div class="muted small">${programExerciseDetails(p.id,programUi.week,e)}${method?` · ${method}`:''}</div></div><button class="btn tiny" onclick="editProgramExercise('${p.id}',${programUi.week},'${d.id}',${ei})">Изм.</button></div>${p.cycleOptions?.periodizationMode==='none'?'':`<details class="pbr-load-preview" data-pbr-preview="${ei}" ontoggle="pbrLoadPreview(this,'${p.id}',${programUi.week},'${d.id}',${ei})"><summary>Расчёт нагрузки</summary><div></div></details>`}<div class="mini-actions"><button onclick="moveProgramExercise('${p.id}',${programUi.week},'${d.id}',${ei},-1)">↑</button><button onclick="moveProgramExercise('${p.id}',${programUi.week},'${d.id}',${ei},1)">↓</button><button class="danger-text" onclick="removeProgramExercise('${p.id}',${programUi.week},'${d.id}',${ei})">Удалить</button></div></div>`}
window.pbrLoadPreview=function(el,pid,wi,dayId,ei){if(!el.open||el.dataset.loaded)return;const p=programById(pid),d=p?.weeks?.[wi]?.days?.find(d=>d.id===dayId),e=d?.ex?.[ei],body=el.lastElementChild;if(!e||!body)return;body.innerHTML=window.cycleExercisePreview?.(p,d,e)||'<p class="muted small">Нет расчёта для этого упражнения.</p>';const nested=body.querySelector('details');if(nested)nested.open=true;el.dataset.loaded='1';};
function prescriptionText(e,pid=programUi?.pid,wi=programUi?.week){
 const s=e.sets||[];if(!s.length)return'—';
 const load=x=>WorkoutDomain.weightText(e,x?.w??0,workoutRegistry,x||{});
 let resolved=null;try{if(pid&&typeof window.programResolveExerciseParametersV381==='function')resolved=window.programResolveExerciseParametersV381(pid,wi,e)}catch(_){}
 const range=resolved?.reps?.mode==='method'?null:(resolved?.reps||programModel.range(e)),repText=range?WorkoutDomain.repRangeText(e,{lo:range.min/(resolved?1:WorkoutDomain.planRepDivisor(e)),hi:range.max/(resolved?1:WorkoutDomain.planRepDivisor(e))}):'',rpe=resolved?.effort?programModel.formatRange({min:resolved.effort.rpeMin,max:resolved.effort.rpeMax}):(e.rpe||8),weight=resolved?.weight?.mode==='auto'?`Авто${WorkoutDomain.pairedLoad(e,workoutRegistry,s[0])?' · на каждую руку':''}`:`${load(s[0])} кг`;
 if(e.method==='STANDARD'){const preparation=s.filter(x=>x.role==='test_preparation'),attempts=s.filter(x=>x.role==='test_attempt');const reps=attempts.length?`${preparation.length}×2–4 + ${attempts.length}×1`:`${s.length}×${repText||s[0]?.r||'–'}`;return `${reps} · ${weight} · RPE ${attempts.length?'9–10':rpe}`;}
 if(e.method==='FST-7')return `7×${repText||s[0]?.r||'—'} · ${weight} · RPE ${rpe}`;
 if(e.method==='UNVRSL'){
  const heavy=s.find(x=>x.role==='heavy')||s[0],light=s.find(x=>x.role==='light')||s[1],middle=s.find(x=>x.role==='middle')||s[6],middleCount=s.filter(x=>x.role==='middle').length||(s.length>6?s.length-6:0);
  return `3×(${load(heavy)}×${heavy?.r||3} + 30с + ${load(light)}×${light?.r||9})${middle&&middleCount?`, затем ${middleCount}×${middle.r||6} · ${load(middle)} кг`:''}`
 }
 if(e.method==='SLDR')return s.map(x=>x.r||'—').join('/')+` · ${load(s[0])} кг · 15с`;
 return s.map(x=>`${x.label||''} ${load(x)}×${x.r||'—'}`.trim()).join(' → ')
}
function programExerciseDetails(pid,wi,e){
 if(e?.kind==='cardio'&&window.UNVRSLCardio)return window.UNVRSLCardio.summary(e);
 const text=prescriptionText(e,pid,wi);
 if(e.kind==='cardio'||e.workMode==='timer'||e.loadType==='time')return text;
 const q=window.programResolveExerciseParametersV381?.(pid,wi,e),pct=q?.defaults?.intensity;
 const intensity=e.targetIntensityMax!==0&&pct?.[0]>0?` · ${q.kind==='isolation'?'Изоляция':'База'} ${pct.join('–')}%`:'';
 return `${text}${intensity}${q?.tempo?.value?` · темп ${esc(q.tempo.value)}`:''}${q?.rest?.value?` · отдых ${q.rest.value} сек`:''}`;
}
window.programExerciseDetails=programExerciseDetails;
function renameProgramSheet(id){const p=programById(id);if(!p)return;modal(`<div class="sheet-grabber"></div><h2>Название программы</h2><div class="field"><input id="rpName" value="${esc(p.name)}"></div><button class="btn primary full" onclick="renameProgram('${id}')">Сохранить</button>`)}
async function renameProgram(id){const p=programById(id);if(!p)return;p.name=$('#rpName').value.trim()||p.name;p.nameEdited=true;p.updated=p.updatedAt=Date.now();if(await persistWorkoutState()===false)return toast('Не удалось сохранить название. Повтори попытку');openProgramEditor(id,programUi.week);toast('Название сохранено')}
function renameProgramDaySheet(id,wi,di){const p=programById(id),d=p?.weeks?.[wi]?.days?.[di];if(!d)return;modal(`<div class="sheet-grabber"></div><h2>Название тренировки</h2><div class="field"><input id="rdName" value="${esc(d.name)}"></div><button class="btn primary full" onclick="renameProgramDay('${id}',${wi},${di})">Сохранить</button>`)}
function renameProgramDay(id,wi,di){const p=programById(id),d=p?.weeks?.[wi]?.days?.[di];if(!d)return;d.name=$('#rdName').value.trim()||d.name;p.updated=Date.now();save();openProgramEditor(id,wi,di)}
function addProgramWeek(id){const p=programById(id);if(!p)return;const prev=p.weeks.at(-1);const days=(prev?.days||[]).map((d,i)=>({id:uid('day'),name:d.name||`День ${i+1}`,ex:[]}));p.weeks.push({n:p.weeks.length+1,days:days.length?days:[{id:uid('day'),name:'День 1',ex:[]}]});p.updated=Date.now();save();programUi.week=p.weeks.length-1;renderProgramEditor()}
function copyProgramWeek(id,wi){const p=programById(id),w=p?.weeks?.[wi];if(!w)return;const nw=clone(w);nw.n=p.weeks.length+1;nw.days.forEach(d=>d.id=uid('day'));p.weeks.splice(wi+1,0,nw);p.weeks.forEach((x,i)=>x.n=i+1);p.updated=Date.now();save();programUi.week=wi+1;renderProgramEditor();toast('Неделя скопирована')}
function addProgramDay(id,wi){const p=programById(id),w=p?.weeks?.[wi];if(!w)return;w.days.push({id:uid('day'),name:`День ${w.days.length+1}`,ex:[]});p.updated=Date.now();save();renderProgramEditor()}
function deleteProgramDay(id,wi,di){const p=programById(id),w=p?.weeks?.[wi];if(!w||w.days.length<=1)return toast('В неделе должна остаться хотя бы одна тренировка');if(!confirm('Удалить эту тренировку?'))return;w.days.splice(di,1);p.updated=Date.now();save();renderProgramEditor()}
function chooseProgramExercise(pid,wi,di,q=''){const p=programById(pid);if(!p)return;programUi={pid,week:wi,day:di,query:q};if(!ogLibraryLoaded&&!ogLibraryLoading)loadExerciseDB();const records=catalogRecords().filter(e=>{const h=`${e.custom?e.n:ruExerciseName(e.n)} ${e.n} ${ruTarget(e.tg)} ${BP_RU[e.bp]||''}`.toLowerCase();return !q||h.includes(q.toLowerCase())}).slice(0,80);modal(`<div class="sheet-grabber"></div><div class="row between"><h2>Добавить упражнение</h2><button class="btn tiny" onclick="openProgramEditor('${pid}',${wi},${di})">←</button></div><input id="progSearch" class="search" placeholder="Поиск упражнения" value="${esc(q)}" oninput="programSearchDebounce('${pid}',${wi},${di},this.value)"><div class="program-pick-list">${records.map(e=>`<button class="card exlib exlib-btn" onclick="programExerciseSettings('${pid}',${wi},${di},'${encodeURIComponent(e.id)}')"><div class="exercise-list-row">${window.exercisePreview?.(e)||''}<div class="grow"><b>${esc(e.custom?e.n:ruExerciseName(e.n))}</b><div class="catalog-meta">${esc(BP_RU[e.bp]||'')} · ${esc(EQ_RU[e.eq]||'')}</div></div><span class="chev">›</span></div></button>`).join('')||'<div class="card muted">Ничего не найдено.</div>'}</div>`)}
let progSearchTimer=null;function programSearchDebounce(pid,wi,di,v){clearTimeout(progSearchTimer);progSearchTimer=setTimeout(()=>chooseProgramExercise(pid,wi,di,v),180)}
function programExerciseSettings(pid,wi,di,token,existingIndex=null){const ex=findExercise(token);if(!ex)return toast('Упражнение не найдено');const n=ex.custom?(ex.raw||ex.n):ruExerciseName(ex.n),sourceId=ex.custom?null:(ex.rawId||String(ex.id).replace(/^og:/,''));programExerciseForm({pid,wi,di,n,sourceId,bp:ex.bp,tg:ex.tg,eq:ex.eq,existingIndex})}
function editProgramExercise(pid,wi,dayId,ei){const p=programById(pid),w=p?.weeks?.[wi],d=w?.days?.find(x=>x.id===dayId),e=d?.ex?.[ei];if(!e)return;programUi.day=w.days.indexOf(d);programExerciseForm({...clone(e),pid,wi,di:programUi.day,existingIndex:ei})}
function programExerciseForm(x){const e=x.existingIndex!==null&&x.existingIndex!==undefined?programById(x.pid)?.weeks?.[x.wi]?.days?.[x.di]?.ex?.[x.existingIndex]:null;const method=e?.method||'STANDARD',first=e?.sets?.[0]||{};modal(`<div class="sheet-grabber"></div><div class="row between"><div><h2>${esc(x.n)}</h2><div class="muted">Настройка упражнения</div></div><button class="btn tiny" onclick="openProgramEditor('${x.pid}',${x.wi},${x.di})">←</button></div><div class="field"><label>Метод</label><select id="pmMethod" onchange="programMethodDefaults(this.value)"><option value="STANDARD" ${method==='STANDARD'?'selected':''}>Обычные подходы</option><option value="UNVRSL" ${method==='UNVRSL'?'selected':''}>UNVRSL</option><option value="SLDR" ${method==='SLDR'?'selected':''}>SLDR</option><option value="DS" ${method==='DS'?'selected':''}>Дроп-сет</option><option value="FST-7" ${method==='FST-7'?'selected':''}>FST-7</option></select></div><div class="method-builder-grid"><div class="field"><label>Подходов / фаз</label><input id="pmSets" type="number" min="1" max="10" value="${e?.sets?.length||3}"></div><div class="field"><label>Повторы</label><input id="pmReps" type="number" min="1" max="50" value="${first.r||10}"></div><div class="field"><label>Вес, кг</label><input id="pmWeight" inputmode="decimal" value="${first.w||0}"></div><div class="field"><label>Целевой RPE</label><input id="pmRpe" inputmode="decimal" value="${e?.rpe||8}"></div><div class="field"><label>Темп</label><input id="pmTempo" value="${esc(e?.tempo||'2-0-2')}"></div><div class="field"><label>Отдых после блока, сек</label><input id="pmRest" type="number" value="${e?.rest||90}"></div></div><div class="field"><label>Комментарий</label><input id="pmNote" value="${esc(e?.note||'')}"></div><div id="methodHint" class="method-hint">${methodHint(method)}</div><button class="btn primary full" onclick="saveProgramExercise('${x.pid}',${x.wi},${x.di},'${encodeURIComponent(x.n)}','${x.sourceId||''}','${x.bp||''}','${x.tg||''}','${x.eq||''}',${x.existingIndex===null||x.existingIndex===undefined?'null':x.existingIndex})">${x.existingIndex===null||x.existingIndex===undefined?'Добавить':'Сохранить'}</button>`)}
function methodHint(m){return m==='UNVRSL'?'3 фазы: тяжёлая → средняя → объёмная, 30 сек между фазами':m==='SLDR'?'Мини-подходы с коротким отдыхом 15 сек':m==='DS'?'Последовательные сбросы веса без отдыха':m==='FST-7'?'7 подходов с коротким отдыхом 30 сек':'Обычные рабочие подходы'}
function programMethodDefaults(m){const sets=$('#pmSets'),rest=$('#pmRest'),hint=$('#methodHint');if(m==='UNVRSL'){sets.value=3;rest.value=120}else if(m==='SLDR'){sets.value=3;rest.value=90}else if(m==='DS'){sets.value=4;rest.value=90}else if(m==='FST-7'){sets.value=7;rest.value=30}else{if(+sets.value>5)sets.value=3;rest.value=90}if(hint)hint.textContent=methodHint(m)}
function buildMethodSets(method,count,w,r,rest){count=Math.max(1,Math.min(10,count));const out=[];for(let i=0;i<count;i++){let weight=w,reps=r,label=String(i+1),between=rest;if(method==='UNVRSL'){const f=[1,.85,.7][i]??Math.max(.55,1-i*.12);weight=roundLoad(w*f,2.5);reps=[Math.max(1,Math.round(r*.35)),r,Math.round(r*1.35)][i]||r;label=`${i+1}/${count}`;between=i<count-1?30:rest}else if(method==='SLDR'){weight=w;reps=Math.max(1,r-i*2);label=`${i+1}/${count}`;between=i<count-1?15:rest}else if(method==='DS'){weight=roundLoad(w*Math.pow(.8,i),2.5);reps=Math.max(1,r);label=`DS${i+1}`;between=i<count-1?0:rest}else if(method==='FST-7'){weight=w;reps=r;label=`${i+1}/7`;between=i<count-1?30:rest}out.push({label,w:weight,r:reps,rest:between})}return out}
function roundLoad(v,step=2.5){if(!v)return 0;return Math.round(v/step)*step}
function saveProgramExercise(pid,wi,di,nameToken,sourceId,bp,tg,eq,existingIndex){const p=programById(pid),d=p?.weeks?.[wi]?.days?.[di];if(!d)return;const n=decodeURIComponent(nameToken),method=$('#pmMethod').value,count=+$('#pmSets').value||3,r=+$('#pmReps').value||10,w=Number(String($('#pmWeight').value).replace(',','.'))||0,rpe=Number(String($('#pmRpe').value).replace(',','.'))||8,tempo=$('#pmTempo').value.trim()||'2-0-2',rest=Math.max(0,+$('#pmRest').value||90),note=$('#pmNote').value.trim();const obj={id:uid('pex'),n,sourceId:sourceId||null,bp,tg,eq,method,rpe,tempo,rest,note,sets:buildMethodSets(method,count,w,r,rest)};if(existingIndex===null||Number.isNaN(existingIndex))d.ex.push(obj);else d.ex[existingIndex]=obj;p.updated=Date.now();save();openProgramEditor(pid,wi,di)}
function removeProgramExercise(pid,wi,dayId,ei){const p=programById(pid),d=p?.weeks?.[wi]?.days?.find(x=>x.id===dayId);if(!d)return;d.ex.splice(ei,1);p.updated=Date.now();save();renderProgramEditor()}
function moveProgramExercise(pid,wi,dayId,ei,dir){const p=programById(pid),d=p?.weeks?.[wi]?.days?.find(x=>x.id===dayId);if(!d)return;const ni=ei+dir;if(ni<0||ni>=d.ex.length)return;[d.ex[ei],d.ex[ni]]=[d.ex[ni],d.ex[ei]];p.updated=Date.now();save();renderProgramEditor()}
let dragProgram=null;function programDragStart(ev,pid,wi,dayId,ei){dragProgram={pid,wi,dayId,ei};try{ev.dataTransfer.effectAllowed='move'}catch(e){}}
function programDrop(ev,pid,wi,dayId,ei){ev.preventDefault();if(!dragProgram||dragProgram.pid!==pid||dragProgram.wi!==wi||dragProgram.dayId!==dayId)return;const p=programById(pid),d=p?.weeks?.[wi]?.days?.find(x=>x.id===dayId);if(!d)return;const [item]=d.ex.splice(dragProgram.ei,1);d.ex.splice(ei,0,item);dragProgram=null;p.updated=Date.now();save();renderProgramEditor()}
function programWorkoutRepTarget(b,q,x){
 const n=v=>{if(v===''||v==null)return null;const z=Number(v);return Number.isFinite(z)&&z>0?z:null},method=String(b?.method||'STANDARD').toUpperCase(),mode=q?.reps?.mode||b?.reps?.mode||(method==='UNVRSL'||method==='SLDR'?'method':'auto'),planned=n(x?.r);
 const exactArcadeRep=String(b?.id||'').startsWith('arcade-preset-')&&planned!=null;
 const pair=exactArcadeRep?{min:planned,max:planned}:b.cycleManaged&&mode==='auto'&&n(x?.targetRepMin)!=null?{min:n(x.targetRepMin),max:n(x.targetRepMax)??n(x.targetRepMin)}:mode==='method'?{min:(planned??1)/WorkoutDomain.planRepDivisor(b),max:(planned??1)/WorkoutDomain.planRepDivisor(b)}:{min:n(q?.reps?.min)??planned??1,max:n(q?.reps?.max)??n(q?.reps?.min)??planned??1},min=Math.min(pair.min,pair.max),max=Math.max(pair.min,pair.max);
 return{r:'',programR:planned??min,...(mode==='method'?{plannedReps:(planned??min)/WorkoutDomain.planRepDivisor(b)}:{}),targetRepMin:min,targetRepMax:max,targetRepLabel:programModel.formatRange({min,max}),repMode:mode}
}
function programCycleSetTargets(b,q,x){
 if(!b.cycleManaged)return {};
 const stage={};
 for(const k of ['setRole','testGenerated','attemptNumber','preparationNumber','backoffPercent','warmup','allowFailure','plannedReps','targetIntensityMin','targetIntensityMax','targetPercentage','methodPercent','percentBase'])if(x[k]!==undefined)stage[k]=x[k];
 const testStage=['test_preparation','test_attempt','backoff'].includes(x.setRole||x.role);
 return {role:x.role,...stage,...((testStage||q?.reps?.mode==='auto')?{targetRepMin:x.targetRepMin,targetRepMax:x.targetRepMax}:{}),
  ...((testStage||q?.effort?.mode==='auto')?{targetRpeMin:x.targetRpeMin,targetRpeMax:x.targetRpeMax}:{})};
}
function programWorkoutEntriesV799(pid,wi,blocks){
 const ex=[],resolved=b=>typeof window.programResolveExerciseParametersV381==='function'?window.programResolveExerciseParametersV381(pid,wi,b):null;
 const effort=(b,q)=>{const min=q?.effort?.rpeMin??b.rpeMin??b.rpe??8,max=q?.effort?.rpeMax??b.rpeMax??b.rpe??8;return{target:Math.round(((min+max)/2)*2)/2,targetRpeMin:min,targetRpeMax:max,targetRirMin:Math.max(0,10-max),targetRirMax:Math.max(0,10-min)}};
 (window.WorkoutFocusFlow?.programEntries(blocks)||blocks).forEach(b=>{
  if(b.kind==='cardio'||b.cardioMachineId){
    const seconds=Number(b.durationSec||b.workSeconds||b.sets?.[0]?.workSeconds)||0;
    const objective=['distance','calories'].includes(b.cardio?.mode);
    const duration=objective?0:Math.max(1,Math.round(seconds||Number(b.cardio?.durationMin||30)*60));
    ex.push({n:b.n,d:b.note||'',kind:'cardio',mode:'timer',loadType:'time',sourceId:b.sourceId||null,
      programExerciseId:b.id||null,superGroup:b.superGroup||null,superPos:b.superPos,superSize:b.superSize,transitionSec:b.transitionSec,afterGroupRestSec:b.afterGroupRestSec,
      rest:b.rest??0,workSeconds:duration,timedSeconds:duration,
      cardioMachineId:b.cardioMachineId||null,cardio:{...(b.cardio||{}),durationMin:objective?null:duration/60},
      set:(b.sets?.length?b.sets:[{workSeconds:duration}]).map((s,i)=>({
        n:i+1,workSeconds:objective?0:Number(s.workSeconds)||duration,
        reportedKcal:s.reportedKcal??b.cardio?.reportedKcal??null,
        weightKg:s.weightKg??b.cardio?.weightKg??null,rpe:'',ok:false}))});
    return;
  }
  const group=uid('g'),q=resolved(b),ef=effort(b,q),rest=q?.rest?.value??b.rest??90,tempo=(q?.tempo?.value??b.tempo)||'',equipment={programExerciseId:b.id||null,superGroup:b.superGroup||null,superPos:b.superPos,superSize:b.superSize,transitionSec:b.transitionSec,afterGroupRestSec:b.afterGroupRestSec,exerciseId:b.exerciseId||null,techniqueId:b.techniqueId||null,kind:b.kind||null,loadType:b.loadType||null,cycleManaged:b.cycleManaged||false,targetIntensityMin:b.targetIntensityMin,targetIntensityMax:b.targetIntensityMax,equipmentProfileId:b.equipmentProfileId||null,equipmentProfile:b.equipmentProfile||null};
  if(b.method==='STANDARD')ex.push({n:b.n,d:b.note||'',rest,g:null,sourceId:b.sourceId||null,...equipment,...ef,tempo,method:'STANDARD',mode:'reps',set:(b.sets||[]).map((x,i)=>({n:i+1,w:+x.w||0,...programWorkoutRepTarget(b,q,x),rpe:'',...ef,...programCycleSetTargets(b,q,x),ok:false}))});
  else if(b.method==='FST-7')ex.push({n:`${b.n} — FST-7`,d:b.note||'',rest:30,fullRest:rest,g:group,sourceId:b.sourceId||null,...equipment,...ef,tempo,method:b.method,mode:'reps',set:(b.sets||[]).map((x,i)=>({n:i+1,w:+x.w||0,...programWorkoutRepTarget(b,q,x),rpe:'',...ef,...programCycleSetTargets(b,q,x),ok:false}))});
  else (b.sets||[]).forEach((x,i)=>{const suffix=b.method==='DS'?`DS DS${i+1}`:`${b.method} ${i+1}/${b.sets.length}`;ex.push({n:`${b.n} — ${suffix}`,phaseLabel:x.label||`${i+1}/${b.sets.length}`,phaseRole:x.role||null,d:b.note||'',rest:+x.rest||0,fullRest:rest,g:group,sourceId:b.sourceId||null,...equipment,...ef,tempo:x.tempo||tempo,method:b.method,mode:'reps',set:[{n:1,role:x.role,w:+x.w||0,...programWorkoutRepTarget(b,q,x),rpe:'',...ef,...programCycleSetTargets(b,q,x),ok:false}]})})
 });
 const first=blocks[0],firstResolved=first?resolved(first):null,firstEffort=first?effort(first,firstResolved):{target:8,targetRpeMin:8,targetRpeMax:8,targetRirMin:2,targetRirMax:2};
 return {ex,firstEffort};
}
window.programWorkoutEntriesV799=programWorkoutEntriesV799;
function beginProgramDay(pid,wi,di){
 if(window.intakeDraftBlocked?.(programById(pid)))return;
 const p=programById(pid),d=p?.weeks?.[wi]?.days?.[di];if(!p||!d)return;if(st.current){toast('У вас есть незавершённая тренировка');nav('start');return;}
 let conditioning=[];try{conditioning=(d.conditioning||[]).map(x=>window.ConditioningClock.create(x))}catch(e){toast(e.message);return}
 const {ex,firstEffort}=programWorkoutEntriesV799(pid,wi,d.ex);
 st.current={id:uid('s'),date:iso(),w:wi+1,c:d.name,name:p.name,...firstEffort,tempo:'',started:Date.now(),ended:null,programId:String(p.id),programDayId:String(d.id),programName:p.name,programSchemaVersion:programModel.SCHEMA_VERSION,dayRole:d.role||'Middle',weeklyLoadProfile:p.weeks[wi].weeklyLoadProfile,deload:!!p.weeks[wi].deload,testWeek:!!p.weeks[wi].testWeek,ex,conditioning};save();closeModal();nav('start')
}
window.programBeginDayCoreV382=beginProgramDay;
function programActionSource(id){if(id!=='__builtin_cycle__')return programById(id);const p=buildBuiltInTemplate();p.id=id;p.name=window.unvrslBuiltInProgramName?.()||st.builtinProgramName||'Мой 8-недельный цикл';return p}
const savingTemplates=new Set();
async function saveProgramAsTemplate(id){
 const p=programActionSource(id);if(!p||window.intakeDraftBlocked?.(p)||savingTemplates.has(id))return;
 savingTemplates.add(id);const t=clone(p);delete t.intakeDraft;delete t.intakeSourceKey;t.id=uid('tpl');t.sourceProgramId=p.id;t.created=Date.now();
 st.programTemplates.push(t);st.templateVisibility={...(st.templateVisibility||{}),['saved:'+t.id]:{hidden:false,at:Math.max(Date.now(),Number(st.templateVisibility?.['catalog:custom']?.at||0)+1)}};
 try{const ok=window.persistWorkoutState?await window.persistWorkoutState():save();if(ok===false)throw Error('Не удалось сохранить шаблон');toast('Шаблон сохранён');return t}
 catch(error){st.programTemplates=st.programTemplates.filter(x=>x.id!==t.id);delete st.templateVisibility['saved:'+t.id];toast(error.message);return null}
 finally{setTimeout(()=>savingTemplates.delete(id),800)}
}

const templateOptions=new Map([['builtin:cycle','Мой 8-недельный цикл']]);
window.renderTemplateCard=function({title,description='',weeks,frequency,action,key,source,sourceName}){
 const shortDescription=description.length>140?description.slice(0,137).trim()+'…':description;
 const info=[weeks?`${weeks} нед.`:'',frequency?`${frequency} тренировок/нед.`:''].filter(Boolean).join(' · ');
 return `<div class="card program-template-card"><div class="title">${esc(title)}</div>${info?`<p class="muted small">${esc(info)}</p>`:''}${description?`<p class="muted small">${esc(shortDescription)}</p>${description.length>140?`<details class="template-description"><summary>Полное описание</summary><p class="muted small">${esc(description)}</p></details>`:''}`:''}${source?`<a class="muted small" href="${esc(source)}" target="_blank" rel="noopener">Источник: ${esc(sourceName||'Программа')}</a>`:''}<button class="btn primary full" onclick="${action}">Добавить в мои программы</button>${key?window.templateHideButton(key):''}</div>`;
};
const templateAdds=new Set();
window.addIndependentTemplate=async function(key,factory){
 if(templateAdds.has(key))return null;templateAdds.add(key);let p;
 try{
  p=window.prepareProgramWeights(factory(),'auto');
  for(const field of ['cloudPlanId','cloudVersion','trainerId','trainerName','seedId','isMasterPlan','templateKey','sessions','history','current','calibrationSessions','intakeDraft'])delete p[field];
  p.id=uid('prog');p.independentCopy=true;p.created=p.updated=p.updatedAt=Date.now();
  for(const w of p.weeks||[])for(const d of w.days||[]){d.id=uid('day');for(const e of d.ex||[])e.id=uid('pex')}
  st.programs.push(p);const ok=window.persistWorkoutState?await window.persistWorkoutState():save();
  if(ok===false)throw Error('Не удалось сохранить программу. Повтори добавление.');
  openProgramEditor(p.id);toast('Программа добавлена');return p;
 }catch(error){if(p)st.programs=st.programs.filter(x=>x!==p);toast(error.message);return null}
 finally{setTimeout(()=>templateAdds.delete(key),800)}
};
window.registerTemplateOption=(key,title)=>templateOptions.set(String(key),String(title));
window.templateIsHidden=key=>{
 if(st.templateDeletedAt?.[key])return true;
 const value=st.templateVisibility?.[key],all=st.templateVisibility?.['catalog:custom'];
 return value&&Number(value.at||0)>=Number(all?.at||0)?value.hidden===true:all?.hidden===true;
};
const templateToken=key=>encodeURIComponent(key).replace(/'/g,'%27');
window.templateHideButton=key=>`<button class="btn tiny" style="margin-top:10px" onclick="hideTemplateOption('${templateToken(key)}')">Убрать из шаблонов</button>`;
function allTemplateOptions(){return new Map([...templateOptions,...(st.programTemplates||[]).map(t=>['saved:'+t.id,t.name||'Шаблон'])].filter(([key])=>!st.templateDeletedAt?.[key]))}
let templateVisibilityBusy=false;
async function changeTemplateVisibility(keys,hidden){
 if(templateVisibilityBusy)return false;
 const catalog=allTemplateOptions(),valid=keys.filter(key=>catalog.has(key)||key==='catalog:custom');if(!valid.length)return false;
 templateVisibilityBusy=true;const previous=st.templateVisibility||{},next={...previous};
 const at=Math.max(Date.now(),...Object.values(previous).map(value=>Number(value?.at||0)+1));
 for(const key of valid)next[key]={hidden,at};
 st.templateVisibility=next;
 try{
  const ok=window.persistWorkoutState?await window.persistWorkoutState():save();
  if(ok===false)throw Error('Не удалось сохранить список шаблонов. Повтори попытку.');
  templatesSheet();toast(hidden?'Шаблоны убраны. Их можно вернуть через «Скрытые».':'Шаблон возвращён');return true;
 }catch(error){st.templateVisibility=previous;toast(error.message);return false}
 finally{templateVisibilityBusy=false}
}
window.hideTemplateOption=token=>changeTemplateVisibility([decodeURIComponent(token)],true);
window.restoreTemplateOption=token=>changeTemplateVisibility([decodeURIComponent(token)],false);
window.keepOnlyPopularTemplates=()=>changeTemplateVisibility([...allTemplateOptions().keys(),'catalog:custom'],true);
window.hiddenTemplateOptionsSheet=function(){
 const hidden=[...allTemplateOptions()].filter(([key])=>window.templateIsHidden(key));
 modal(`<div class="row between"><h2>Скрытые шаблоны</h2><button class="btn tiny" onclick="templatesSheet()">Назад</button></div><p class="muted small">Добавленные программы сохранятся при удалении шаблона.</p>${hidden.length?'<button class="btn danger full" onclick="clearHiddenTemplates()">Удалить все скрытые</button>':''}${hidden.map(([key,title])=>`<div class="card program-template-card"><b>${esc(title)}</b><div class="program-action-row"><button class="btn" onclick="restoreTemplateOption('${templateToken(key)}')">Вернуть в шаблоны</button><button class="btn danger" onclick="deleteHiddenTemplate('${templateToken(key)}')">Удалить</button></div></div>`).join('')||'<p class="muted">Скрытых шаблонов нет.</p>'}`);
};
async function removeTemplateOptions(keys){
 if(templateVisibilityBusy)return false;
 const catalog=allTemplateOptions(),valid=keys.filter(key=>catalog.has(key));if(!valid.length)return false;
 if(!confirm(valid.length===1?`Удалить шаблон «${catalog.get(valid[0])}» навсегда? Добавленные программы сохранятся.`:`Удалить все скрытые шаблоны (${valid.length})? Добавленные программы сохранятся.`))return false;
 templateVisibilityBusy=true;
 const previous={programTemplates:st.programTemplates,templateDeletedAt:st.templateDeletedAt};
 st.templateDeletedAt={...(st.templateDeletedAt||{})};
 for(const key of valid)st.templateDeletedAt[key]=Math.max(Date.now(),Number(st.templateDeletedAt[key]||0)+1);
 st.programTemplates=(st.programTemplates||[]).filter(t=>!valid.includes('saved:'+t.id));
 try{if((window.persistWorkoutState?await window.persistWorkoutState():save())===false)throw Error('Не удалось удалить шаблоны. Повтори попытку.');window.hiddenTemplateOptionsSheet();toast(valid.length===1?'Шаблон удалён':'Скрытые шаблоны удалены');return true}
 catch(error){Object.assign(st,previous);toast('Не удалось удалить шаблоны. Повтори попытку.');return false}
 finally{templateVisibilityBusy=false}
}
window.deleteHiddenTemplate=token=>removeTemplateOptions([decodeURIComponent(token)]);
window.clearHiddenTemplates=()=>removeTemplateOptions([...allTemplateOptions().keys()].filter(window.templateIsHidden));

function templatesSheet(){
 const visible=(st.programTemplates||[]).filter(t=>!window.templateIsHidden('saved:'+t.id)),hidden=[...allTemplateOptions().keys()].filter(window.templateIsHidden).length;
 const cards=visible.map(t=>window.renderTemplateCard({title:t.name,description:t.description||'Ваш сохранённый шаблон',weeks:t.weeks.length,frequency:t.weeks[0]?.days?.length,key:'saved:'+t.id,action:`createFromTemplate('${t.id}')`})).join('');
 const builtin=window.templateIsHidden('builtin:cycle')?'':window.renderTemplateCard({title:'Мой 8-недельный цикл',description:'Редактируемая копия встроенного цикла.',weeks:8,frequency:5,key:'builtin:cycle',action:"addIndependentTemplate('builtin:cycle',buildBuiltInTemplate)"});
 modal(`<div class="sheet-grabber"></div><div class="row between"><h2>Шаблоны</h2><button class="btn tiny" onclick="closeModal()">✕</button></div><div class="coach-actions" data-template-catalog><button class="btn" onclick="keepOnlyPopularTemplates()">Оставить только популярные</button><button class="btn" onclick="hiddenTemplateOptionsSheet()">Скрытые · ${hidden}</button></div>${cards}${builtin}`);
 if(!window.__unvrslDeferredModulesReadyV320&&!window.__templateCatalogLoading){
  window.__templateCatalogLoading=true;
  Promise.resolve(window.unvrslWarmDeferredModulesV320?.()).then(()=>{
   if(document.querySelector('#modal.show [data-template-catalog]'))window.templatesSheet();
  }).finally(()=>{window.__templateCatalogLoading=false});
 }
}
function createFromTemplate(id){const t=templateById(id);if(!t)return;return window.addIndependentTemplate('saved:'+id,()=>t)}

function deleteTemplate(id){return removeTemplateOptions(['saved:'+id])}
function buildBuiltInTemplate(){const weeks=[];for(let wi=1;wi<=8;wi++){const rs=ROUTINES.filter(r=>r.w===wi);weeks.push({n:wi,days:rs.map(r=>({id:uid('day'),name:`${r.c} · ${r.t}`,ex:groupIndexedEntries(routineEntries(r)).map(g=>builtInGroupToProgramExercise(r,g))}))})}const p={id:uid('prog'),name:'Мой 8-недельный цикл — копия',created:Date.now(),updated:Date.now(),weeks};return p}
let builtinCopyBusy=false;
async function cloneBuiltInCycle(weightMode){
 if(!weightMode&&window.chooseProgramWeights)return window.chooseProgramWeights(mode=>cloneBuiltInCycle(mode));
 if(builtinCopyBusy)return;builtinCopyBusy=true;
 const p=window.prepareProgramWeights?window.prepareProgramWeights(buildBuiltInTemplate(),weightMode):buildBuiltInTemplate();p.independentCopy=true;st.programs.push(p);
 try{const ok=window.persistWorkoutState?await window.persistWorkoutState():save();if(ok===false)throw Error('Не удалось сохранить копию');closeModal();openProgramEditor(p.id);toast('Создана редактируемая копия');return p}
 catch(error){st.programs=st.programs.filter(x=>x.id!==p.id);toast(error.message);return null}
 finally{setTimeout(()=>builtinCopyBusy=false,800)}
}
function builtInGroupToProgramExercise(r,g){const method=methodType(g.entries)||'STANDARD',sets=[];g.entries.forEach((e,li)=>{const cnt=Math.max(1,e.s||1);for(let i=0;i<cnt;i++)sets.push({label:variantLabel(e.n,i),w:+e.w||0,r:+e.r||0,rest:rest(r,routineEntries(r)[g.indices[li]],g.indices[li])})});const meta=inferCustomMeta(g.base);return{id:uid('pex'),n:displayExerciseName(g.base),sourceId:g.entries[0]?.sourceId||null,bp:meta.bp,tg:meta.tg,eq:meta.eq,method,rpe:RPE[r.w],tempo:tempoOnly(r.p||''),rest:sets.at(-1)?.rest||90,note:g.entries.map(e=>e.d||'').filter(Boolean).join(' · '),sets}}
async function encodeSharedPayload(obj){const text=JSON.stringify(obj),bytes=new TextEncoder().encode(text);if('CompressionStream'in window){const cs=new CompressionStream('deflate-raw'),writer=cs.writable.getWriter();writer.write(bytes);writer.close();const buf=await new Response(cs.readable).arrayBuffer();return'c.'+bytesToBase64Url(new Uint8Array(buf))}return'u.'+bytesToBase64Url(bytes)}
async function decodeSharedPayload(s){const [kind,data]=s.split('.',2);let bytes=base64UrlToBytes(data||kind);if(kind==='c'&&'DecompressionStream'in window){const ds=new DecompressionStream('deflate-raw'),writer=ds.writable.getWriter();writer.write(bytes);writer.close();bytes=new Uint8Array(await new Response(ds.readable).arrayBuffer())}return JSON.parse(new TextDecoder().decode(bytes))}
function bytesToBase64Url(bytes){let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function base64UrlToBytes(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s);return Uint8Array.from(bin,c=>c.charCodeAt(0))}
async function shareProgram(id,weightMode){if(!weightMode&&window.chooseProgramWeights)return window.chooseProgramWeights(mode=>shareProgram(id,mode));const p=programActionSource(id);if(!p||window.intakeDraftBlocked?.(p))return;const clean=window.prepareProgramWeights?window.prepareProgramWeights(p,weightMode):clone(p);delete clean.id;delete clean.cloudPlanId;delete clean.cloudVersion;delete clean.trainerId;delete clean.intakeDraft;delete clean.intakeSourceKey;const payload=await encodeSharedPayload({type:'unvrsl-program',v:1,program:clean});const url=`${location.origin}${location.pathname}#plan=${payload}`;try{if(navigator.share)await navigator.share({title:`UNVRSL FIT · ${p.name}`,text:`Программа «${p.name}»`,url});else{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}}catch(e){if(e.name!=='AbortError')prompt('Скопируй ссылку',url)}}
async function handleSharedProgram(){
 if(!window.__unvrslStartupComplete)return;
 const hash=location.hash||'',preset=new URLSearchParams(location.search).get('program');
 if(!hash.startsWith('#plan=')&&preset!=='functional-8')return;
 try{
  let payload;
  if(preset==='functional-8'){const r=await fetch('./programs/functional-8.json');if(!r.ok)throw Error('Не удалось загрузить программу');payload={type:'unvrsl-program',program:await r.json()}}
  else payload=await decodeSharedPayload(hash.slice(6));
  if(payload?.type!=='unvrsl-program'||!Array.isArray(payload.program?.weeks)||!payload.program.weeks.length)throw Error('Неверный формат программы');
  const p=payload.program;window.__sharedProgram=payload;
  modal(`<h2>Добавить программу</h2><div class="card"><div class="title">${esc(p.name||'Программа')}</div><div class="muted">${p.weeks.length} нед. · ${p.weeks.reduce((a,w)=>a+(w.days?.length||0),0)} тренировок</div></div><button class="btn primary full" onclick="importSharedProgram()">Добавить к себе</button><p id="programImportStatus" role="status"></p><button class="btn full" onclick="dismissSharedProgram()">Не сейчас</button>`)
 }catch(e){console.error(e);modal('<h2>Не удалось открыть программу</h2><p>Проверь соединение и повтори загрузку.</p><button class="btn primary full" onclick="handleSharedProgram()">Повторить</button>')}
}
let programImportBusy=false;
async function importSharedProgram(){
 const payload=window.__sharedProgram;if(!payload?.program||programImportBusy)return;
 programImportBusy=true;
 const backup=clone(st),deletedKey='unvrsl-fit-deleted-programs-v2',deletedBackup=localStorage.getItem(deletedKey);
 try{
  const incoming=clone(payload.program),rawId=String(incoming.id||''),stableId=/^[a-zA-Z0-9_-]{1,100}$/.test(rawId)?rawId:'';
  incoming.id=stableId;
  let p=stableId?st.programs.find(x=>String(x.id)===stableId&&!x.cloudPlanId):null;
  if(!p&&st.programs.some(x=>String(x.id)===stableId))incoming.id=uid('prog');
  if(!p){p=incoming;p.id=incoming.id||stableId||uid('prog');p.name=p.name||'Полученная программа';p.created=p.updated=p.createdAt=p.updatedAt=Date.now();ensureProgramShape(p);p.weeks.forEach(w=>w.days.forEach(d=>d.id=uid('day')));st.programs.push(p)}
  // A standalone link imports a personal copy, with no trainer assignment.
  for(const field of ['cloudPlanId','cloudVersion','autoWeightCloudPlanId','autoWeightCloudVersion','trainerId','pendingCloudUpdate'])delete p[field];
  p.importedFromLink=true;
  window.unvrslRestoreProgramKeys?.(p);
  st.deletedProgramKeys=(st.deletedProgramKeys||[]).filter(k=>k!==`id:${p.id}`);
  try{const key='unvrsl-fit-deleted-programs-v2';const keys=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify(keys.filter(k=>k!==`id:${p.id}`)))}catch(_){}
  const client=typeof window.unvrslTrainerMode==='function'&&!window.unvrslTrainerMode();
  if(client)st.clientPrimaryProgramKey=st.clientPlanViewKey='coach:'+p.id;
  const ok=window.persistWorkoutState?await window.persistWorkoutState():save();if(ok===false)throw Error('Не удалось сохранить. Повтори добавление.');
  clearSharedProgramUrl();window.__sharedProgram=null;closeModal();
  if(client){nav('plan');window.clientCleanPlanPage?.()}
  else{nav('programs');window.trainerProgramsPage?.();openProgramEditor(p.id,0,0)}
  toast('Программа сохранена');
  if(window.cloud?.user)window.accountSyncNow?.({quiet:true});
 }catch(e){Object.keys(st).forEach(key=>delete st[key]);Object.assign(st,backup);try{if(deletedBackup==null)localStorage.removeItem(deletedKey);else localStorage.setItem(deletedKey,deletedBackup)}catch(_){}const status=document.getElementById('programImportStatus');if(status)status.textContent=e.message||'Не удалось сохранить программу';else toast('Не удалось сохранить программу')}
 finally{programImportBusy=false}
}
function clearSharedProgramUrl(){const u=new URL(location.href);u.searchParams.delete('program');u.hash='';history.replaceState(null,'',u.pathname+u.search)}
function dismissSharedProgram(){window.__sharedProgram=null;clearSharedProgramUrl();closeModal()}
window.addEventListener('unvrsl:app-ready',handleSharedProgram);
window.addEventListener('hashchange',handleSharedProgram);
save();setTimeout(()=>{planPage();if(window.__unvrslStartupComplete)handleSharedProgram()},0);

// Cycle UI delegates all training arithmetic to WorkoutDomain.
window.cycleEditorHtml=function(p,wi){
 const w=p.weeks[wi],profile=w?.weeklyLoadProfile;
 if(p.cycleOptions?.periodizationMode==='none')return `<div class="card wp-cycle"><details class="wp-cycle-details"><summary><span><b>Без периодизации</b><small>Параметры задаются в каждом упражнении</small></span><i aria-hidden="true">⌄</i></summary><div class="wp-cycle-content"><button class="btn full" onclick="cycleSettingsSheet('${p.id}')">Срок и режим программы</button>${p.previousCycle?`<button class="btn full" onclick="cycleUndo('${p.id}')">Отменить последнее изменение цикла</button>`:''}</div></details></div>`;
 const phases=Object.values(WorkoutDomain.weekProfiles);
 const labels=(spec,test=false)=>test?'90–100%+ · 2×2–3 + 1×1 · RPE 9–10':spec.sets?`${spec.pct.join('–')}% · ${spec.sets}×${spec.reps.join('–')} · RPE ${spec.rpe.join('–')} · RIR ${spec.rir.join('–')}`:'не назначается';
 const warnings=profile?['base','isolation'].flatMap(k=>WorkoutDomain.validatePrescription(profile[k]).warnings.map(x=>`${k==='base'?'База':'Изоляция'}: ${x}`)):[];
 return `<div class="card wp-cycle"><details class="wp-cycle-details"><summary><span><b>Периодизация</b><small>${p.weeks.length} нед. · ${w.days.length} трен. в неделю</small></span><i aria-hidden="true">⌄</i></summary><div class="wp-cycle-content"><p class="small muted">${esc([p.cycleOptions?.goal,p.cycleOptions?.startDate,p.cycleOptions?.targetDate].filter(Boolean).join(' · ')||'Без привязки к датам')}</p>${p.weeks.map((x,i)=>`<div class="listline small">W${i+1} · ${esc(x.weeklyLoadProfile?.focus||x.focus||'Ручная неделя')}${x.deload?' · разгрузка':''}${x.testWeek?' · тест':''}${x.weeklyLoadProfile?`<br>База: ${labels(x.weeklyLoadProfile.base,x.testWeek)}<br>Изоляция: ${labels(x.weeklyLoadProfile.isolation)}`:''}<br>${(x.days||[]).map(d=>esc(d.role||'Middle')).join(' / ')}</div>`).join('')}<button class="btn full" onclick="cycleSettingsSheet('${p.id}')">Настроить срок и периодизацию</button><div class="field"><label>Фаза выбранной недели</label><select onchange="cycleReplacePhase('${p.id}',${wi},this.value)">${phases.map(x=>`<option value="${x.phase}" ${profile?.phase===x.phase?'selected':''}>${esc(x.focus)}</option>`).join('')}</select></div>${warnings.map(x=>`<p class="small" style="color:var(--orange)">${esc(x)}</p>`).join('')}<p class="small muted">Добавь упражнения в первую неделю и сформируй цикл. Повторения одного упражнения в разные дни делят его недельные подходы. Во всех нетестовых фазах подходы, повторы и RPE задаёт общая таблица процентов; спецметоды сохраняют свои схемы. Ручные веса сохраняются.</p>${p.previousCycle?`<button class="btn full" onclick="cycleUndo('${p.id}')">Отменить формирование цикла</button>`:''}<button class="btn full" onclick="cycleBuildFromFirstWeek('${p.id}')">Сформировать цикл из первой недели</button></div></details></div>`;
};
window.cycleBuildFromFirstWeek=function(pid){
 const p=programById(pid);if(!p||p.cycleOptions?.periodizationMode==='none')return;
 const first=p.weeks[0],source=new Map();
 first.days.forEach((d,di)=>(d.ex||[]).forEach(e=>{
  const key=[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',e.method||'STANDARD'].join('|');
  const old=source.get(key);if(old)old.dayIndices.push(di);else source.set(key,{...clone(e),dayIndices:[di]});
 }));
 if(!source.size)return toast('Сначала добавь упражнения в первую неделю');
 try{
  const options={startDate:iso(),testWeek:true,...p.cycleOptions,weeks:p.weeks.length,daysPerWeek:first.days.length,exercises:[...source.values()]};
  if(p.cycleOptions?.weeks!==options.weeks){options.targetDate=null;if(options.periodizationMode==='manual'){const auto=WorkoutDomain.cycleProfiles(options.weeks,{testWeek:options.testWeek});options.weekProfiles=p.weeks.map((w,i)=>clone(w.weeklyLoadProfile||auto[i]));options.phaseSchedule=options.weekProfiles.map(pr=>pr.phase);}}
  options.weekExercises=window.builtinEngineWeekRecipes?.(p,options.exercises);
  const cycle=WorkoutDomain.generateCycle(options);
  // Keep one reversible program snapshot, never modify performed workouts.
  p.previousCycle={weeks:clone(p.weeks),cycleOptions:clone(p.cycleOptions||{}),cycleSources:clone(p.cycleSources||[]),cycleWeekSources:clone(p.cycleWeekSources||[])};
  p.weeks=cycle.weeks;p.cycleOptions=cycle.cycleOptions;p.cycleSources=cycle.cycleSources;p.cycleWeekSources=cycle.cycleWeekSources||[];
  p.weeks.forEach((w,wi)=>w.days.forEach((d,i)=>{const oldDay=p.previousCycle.weeks[wi]?.days[i];d.id=oldDay?.id||uid('day');d.name=oldDay?.name||first.days[i]?.name||d.name;if(oldDay?.conditioning)d.conditioning=clone(oldDay.conditioning);d.ex.forEach(e=>{const old=oldDay?.ex.find(x=>cycleExerciseIdentity(x)===cycleExerciseIdentity(e));e.id=old?.id||uid('pex');if(old)cyclePreserveExerciseEdits(e,old);});}));
  p.updated=Date.now();save();renderProgramEditor();toast('Цикл сформирован');
 }catch(error){toast(error.message)}
};
window.cycleReplacePhase=function(pid,wi,phase){
 const p=programById(pid),w=p?.weeks[wi],profile=Object.values(WorkoutDomain.weekProfiles).find(x=>x.phase===phase);if(!w||!profile||p.cycleOptions?.periodizationMode==='none')return;
 const prior=clone(w);WorkoutDomain.applyWeekProfile(w,profile);w.loadProfileManual=false;w.repGuidanceManual=false;
 const sources=new Map();prior.days.forEach((d,di)=>(d.ex||[]).forEach(e=>{const key=[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',e.method||'STANDARD'].join('|');const old=sources.get(key);if(old)old.dayIndices.push(di);else sources.set(key,{...clone(e),dayIndices:[di]});}));
 if(prior.testWeek&&!profile.test)for(const e of p.cycleSources||[]){const key=[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',e.method||'STANDARD'].join('|');if(!sources.has(key))sources.set(key,clone(e));}
 // Reuse the same allocator for a replacement phase.
 const chosen=WorkoutDomain.allocateWeek(w.weeklyLoadProfile,w.days,[...sources.values()]);
 w.days=chosen;w.days.forEach((d,di)=>d.ex.forEach(e=>{const old=prior.days[di]?.ex.find(x=>cycleExerciseIdentity(x)===cycleExerciseIdentity(e));e.id=old?.id||uid('pex');if(old)cyclePreserveExerciseEdits(e,old);}));w.previousPhase=prior;cycleRememberManualProfiles(p);p.updated=Date.now();save();renderProgramEditor();
};

window.cycleUndo=function(pid){const p=programById(pid);if(!p?.previousCycle)return;Object.assign(p,p.previousCycle);delete p.previousCycle;p.updated=Date.now();save();renderProgramEditor();};

window.cycleExercisePreview=function(p,d,e){
 if(!p.cycleOptions||e.method==='SUPERSET'||e.kind==='cardio'||e.targetIntensityMax===0)return '';
 const w=p.weeks[programUi.week],spec=w?.weeklyLoadProfile?.[WorkoutDomain.exerciseKind(e,workoutRegistry)];if(!spec?.sets)return '';
 const weekIndex=programUi.week,owner=window.cloud?.user?.id||st.accountOwnerId;
 const userId=p.assignedUserId||p.clientId||p.userId||owner;
 const personal=!userId||userId===owner;
 const {ex,firstEffort}=programWorkoutEntriesV799(p.id,weekIndex,[e]);
 const movement=ex[0],target=movement?.set[0];
 if(!target)return '';
 const current={id:'cycle-preview',date:iso(),started:Date.now(),userId,...firstEffort,dayRole:d.role||'Middle',
   weeklyLoadProfile:w.weeklyLoadProfile,deload:w.deload,testWeek:w.testWeek,programId:p.id,programDayId:d.id,
   programName:p.name,w:weekIndex+1,programWeekIntensityMin:w.intensityMin,programWeekIntensityMax:w.intensityMax,
   programWeekUseIntensity:w.useIntensity,percentageBasis:w.percentageBasis??p.percentageBasis,ex};
 window.equipmentAttachDefaults405?.(current);
 window.trainingInitializeSetWeights?.(current);
 const history=(window.trainingLoadModel292?.history?.()||st.sessions||[]).filter(x=>x.userId?(!userId||x.userId===userId):personal);
 const rec=WorkoutDomain.recommend(movement,target,current,history,workoutRegistry,st.exerciseWeightProfiles||{},undefined,personal?(st.bw||[]):[]);
 const fmt=(x,digits=1)=>x==null?'нет данных':Number(x).toLocaleString('ru-RU',{maximumFractionDigits:digits});
 const oneRepMax=rec.systemLoadPrescription?.totalOneRepMax??rec.currentOneRepMax;
 const weight=rec.canApply!==false?WorkoutDomain.applicationWeight(rec):null;
 return `<details class="small muted" style="margin-top:8px"><summary>${esc(d.role||'Middle')} · ${rec.systemLoadPrescription?.totalOneRepMax>0?'1ПМ полной нагрузки':'1ПМ'} ${fmt(oneRepMax)}${oneRepMax!=null?' кг':''}</summary><p>Расчёт: ${fmt(rec.calculatedWeight,6)} · рекомендация: ${weight!=null&&rec.sessionIds.length?fmt(weight,6)+' кг':rec.systemLoadPrescription?.blocked?'нужен замер массы тела и сопоставимая история':'после первой тренировки'}${rec.allowedWeightRange?` · коридор ${fmt(rec.allowedWeightRange.min)}–${fmt(rec.allowedWeightRange.max)} кг`:''}</p><p>${spec.reps.join('–')} повторений · RPE ${spec.rpe.join('–')} · RIR ${spec.rir.join('–')}</p><p>${esc(rec.evidence[0]||'Нет сопоставимой истории')}</p><p>${esc(rec.reason)}</p></details>`;
};

// A week edit becomes part of the saved manual schedule, including independent
// isolation intensity. Rebuilding a cycle must never silently reset that edit.
window.cycleRememberManualProfiles=function(p){
 if(p?.cycleOptions?.periodizationMode==='none'||!p?.weeks?.every(w=>w.weeklyLoadProfile))return;
 p.cycleOptions={...p.cycleOptions,weeks:p.weeks.length,periodizationMode:'manual',weekProfiles:p.weeks.map(w=>clone(w.weeklyLoadProfile)),phaseSchedule:p.weeks.map(w=>w.weeklyLoadProfile.phase),testWeek:p.weeks.some(w=>w.testWeek)};
 delete p.cycleOptions.priority;
};
window.cycleSettingsSheet=function(pid){
 const p=programById(pid);if(!p)return;
 modal(`<div class="sheet-grabber"></div><h2>Настройки цикла</h2>${cycleOptionsFields({...p.cycleOptions,weeks:p.weeks.length,daysPerWeek:p.weeks[0]?.days.length||3,weekProfiles:p.weeks.map(w=>w.weeklyLoadProfile||null)})}<p class="small muted">Настройки применятся к программе. Упражнения и ручные веса сохранятся.</p><button class="btn primary full" onclick="cycleSaveSettings('${p.id}')">Применить</button><button class="btn full" onclick="openProgramEditor('${p.id}')">Назад</button>`);
 cycleOptionsChanged(false,p.weeks.map(w=>w.weeklyLoadProfile?.phase));
};
window.cycleSaveSettings=function(pid){
 const p=programById(pid);if(!p)return;
 try{
  const options=readCycleOptions(),before=clone(p),profiles=WorkoutDomain.cycleProfiles(options.weeks,options);
  if(options.periodizationMode==='manual')options.weekProfiles=profiles;
  if(options.periodizationMode==='none'){
    const cycle=WorkoutDomain.generateCycle(options);
    if(before.weeks.some((w,i)=>w.days.some((d,j)=>(d.ex||[]).length&&(i>=options.weeks||j>=options.daysPerWeek)))&&!confirm('При уменьшении срока или числа дней часть тренировок будет удалена из программы. Продолжить?'))return;
    cycle.weeks.forEach((w,wi)=>w.days.forEach((d,di)=>{
      const old=before.weeks[wi]?.days[di];if(!old){d.id=uid('day');return}
      d.id=old.id;d.name=old.name;if(old.conditioning)d.conditioning=clone(old.conditioning);
      d.ex=clone(old.ex||[]).map((e,j)=>{
        if(before.cycleOptions?.periodizationMode!=='none'){
          const q=window.programResolveExerciseParametersV381?.(p.id,wi,old.ex[j]);
          if(q){
            const div=WorkoutDomain.planRepDivisor(e);
            if(q.reps.mode!=='method')e.reps={mode:'manual',min:q.reps.min*div,max:q.reps.max*div};
            e.parameterOverrides={...e.parameterOverrides,reps:{mode:e.reps?.mode||'manual'},effort:{mode:'manual',type:'rpe',rpeMin:q.effort.rpeMin,rpeMax:q.effort.rpeMax},tempo:{mode:'manual',value:q.tempo.value},rest:{mode:'manual',min:q.rest.min,max:q.rest.max}};
            e.effortSourceMode='manual';e.effortType='rpe';e.rpeMin=q.effort.rpeMin;e.rpeMax=q.effort.rpeMax;e.tempoMode='manual';e.tempo=q.tempo.value;e.restMode='manual';e.rest=q.rest.value;
          }
          for(const set of e.sets||[])if(set.testGenerated){if(set.r===''||set.r==null)set.r=set.plannedReps||1;for(const k of ['role','setRole','testGenerated','attemptNumber','preparationNumber','backoffPercent','warmup','allowFailure'])delete set[k];}
        }
        e.cycleManaged=false;delete e.targetIntensityMin;delete e.targetIntensityMax;delete e.weeklySets;return e;
      });
    }));
    p.previousCycle={weeks:before.weeks,cycleOptions:before.cycleOptions||{},cycleSources:before.cycleSources||[],cycleWeekSources:before.cycleWeekSources||[]};Object.assign(p,cycle);p.cycleWeekSources=[];p.updated=Date.now();save();openProgramEditor(p.id,Math.min(programUi.week,p.weeks.length-1));toast('Программа без периодизации сохранена');return;
  }
  const identity=e=>[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',e.method||'STANDARD'].join('|');
  const collect=week=>{const sources=new Map();(week?.days||[]).forEach((d,di)=>(d.ex||[]).forEach((e,order)=>{const k=identity(e),old=sources.get(k);if(old){old.dayIndices.push(di);old.builtinOrderByDay[di]=order;}else sources.set(k,{...clone(e),dayIndices:[di],builtinOrderByDay:{[di]:order}});}));return [...sources.values()];};
  const first=collect(before.weeks[0]),recipes=profiles.map((pr,i)=>{const old=before.weeks[i];return old&&!old.testWeek?collect(old):clone(first);});
  const cycle=WorkoutDomain.generateCycle({...options,exercises:first,weekExercises:recipes});
  cycle.weeks.forEach((w,wi)=>w.days.forEach((d,di)=>{
   const oldDay=before.weeks[wi]?.days[di];d.id=oldDay?.id||uid('day');d.name=oldDay?.name||before.weeks[0]?.days[di]?.name||d.name;
   if(oldDay?.conditioning)d.conditioning=clone(oldDay.conditioning);
   d.ex.forEach(e=>{const old=oldDay?.ex.find(x=>identity(x)===identity(e));e.id=old?.id||uid('pex');if(old)cyclePreserveExerciseEdits(e,old);});
  }));
  p.previousCycle={weeks:before.weeks,cycleOptions:before.cycleOptions||{},cycleSources:before.cycleSources||[],cycleWeekSources:before.cycleWeekSources||[]};Object.assign(p,cycle);p.updated=Date.now();programUi.week=Math.min(programUi.week,p.weeks.length-1);save();openProgramEditor(p.id,programUi.week);toast('Настройки цикла сохранены');
 }catch(error){toast(error.message);}
};

window.cycleReapplyWeek=function(p,wi){
 if(p.cycleOptions?.periodizationMode==='none')return;
 const w=p.weeks[wi],before=clone(w.days),sources=new Map(),identity=e=>[e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',e.method||'STANDARD'].join('|');
 before.forEach((d,di)=>(d.ex||[]).forEach(e=>{const key=identity(e),old=sources.get(key);if(old)old.dayIndices.push(di);else sources.set(key,{...clone(e),dayIndices:[di]});}));
 if(!w.testWeek)for(const e of p.cycleSources||[])if(!sources.has(identity(e)))sources.set(identity(e),clone(e));
 w.days=WorkoutDomain.allocateWeek(w.weeklyLoadProfile,w.days,[...sources.values()]);
 w.days.forEach((d,di)=>d.ex.forEach(e=>{const old=before[di]?.ex.find(x=>identity(x)===identity(e));e.id=old?.id||uid('pex');if(old)cyclePreserveExerciseEdits(e,old);}));
};

function cycleExerciseIdentity(e){return [e.exerciseId||e.sourceId||e.n,e.equipmentProfileId||'',e.techniqueId||'',e.loadType||'',e.method||'STANDARD'].join('|');}
function cyclePreserveExerciseEdits(e,old){
 e.sets.forEach((s,k)=>s.w=old.sets?.[k]?.w??old.sets?.[0]?.w??s.w);
 if(old.reps?.mode==='manual')e.reps=clone(old.reps);
 for(const key of ['reps','effort','tempo','rest','weight'])if(old.parameterOverrides?.[key]?.mode==='manual')e.parameterOverrides={...e.parameterOverrides,[key]:clone(old.parameterOverrides[key])};
 if(old.parameterOverrides?.version)e.parameterOverrides.version=old.parameterOverrides.version;
 for(const key of ['effortSourceMode','effortType','rpeMin','rpeMax','tempoMode','tempo','restMode','rest','weightMode'])if(old[key]!=null)e[key]=old[key];
}

