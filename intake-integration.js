'use strict';
(()=>{
 const W=window,api=W.UNVRSLIntake,profile=W.UNVRSLIntakeProfile;let pending=null;
 const intakeUrl=()=>new URL('intake.html',location.href).href;
 W.intakeToolbarHtml=()=>`<div class="card"><div class="title">Программа по анкете</div><p class="muted small">Клиент заполнит анкету прямо в приложении, а ты получишь ответы в кабинете.</p><div class="coach-actions"><button class="btn primary" onclick="intakeShareLink()">Пригласить в Telegram</button><button class="btn" onclick="unvrslTrainerIntakeList()">Анкеты</button></div></div>`;
 W.intakeShareLink=()=>W.unvrslTelegramInviteIssue?.('client');
 W.intakeDraftBlocked=p=>{if(p?.intakeDraft?.status!=='review')return false;toast('Сначала проверь и утверди черновик в редакторе');return true};
 W.intakeClientActions=()=>{const owner=String(W.cloud?.user?.email||'').toLowerCase()==='butafutsiy@mail.ru';modal(`<div class="sheet-grabber"></div><h2>${owner?'Добавить':'Добавить клиента'}</h2><div class="uf-intake"><div class="uf-group"><b>Онлайн-клиент</b><p class="uf-note">Персональная Telegram-ссылка, регистрация и обязательная анкета в приложении.</p><button class="btn primary full" onclick="trainerCreateClientInvite()">Пригласить клиента</button></div><button class="btn full" onclick="unvrslTrainerIntakeList()">Анкеты клиентов</button>${owner?'<div class="uf-group"><b>Тренерский доступ</b><p class="uf-note">Создай приглашение для нового тренера.</p><button class="btn full" onclick="unvrslTelegramInviteIssue(\'trainer\')">＋ Пригласить тренера</button></div><button class="btn full" onclick="unvrslOwnerDashboard()">Центр управления</button>':''}<button class="btn full" onclick="offlineNewClientSheet()">Добавить офлайн-клиента</button><button class="btn full" onclick="closeModal()">Закрыть</button></div>`);return true};
 function details(a){
  const v2=a.schemaVersion===2;
  const equipment=v2?a.equipmentGroups.map(x=>profile.EQUIPMENT[x]):a.equipment.map(x=>api.EQUIPMENT[x]);
  const health=v2?[...a.conditions.map(x=>profile.CONDITIONS[x]),a.pain==='current'?'Боль есть сейчас':a.pain==='sometimes'?'Боль при отдельных движениях':'Боли нет',a.medicalRestrictions==='yes'?'Есть ограничения врача':a.medicalRestrictions==='unsure'?'Ограничения врача нужно уточнить':'Нет известных ограничений врача'].join('; '):a.limitations?'да / не уверен(а)':'не указаны';
  return `<div class="card">${a.focus?.length?`<p class="small">Акценты: ${esc(a.focus.map(k=>api.FOCUS[k]).join(", "))}</p>`:""}${a.format?`<p class="small">Формат: ${esc(api.FORMATS[a.format])}</p>`:""}<b>${esc(a.name)}</b><p>${a.age} лет · ${esc(api.GOALS[a.goal])} · ${a.days} дня · ${a.minutes} мин</p>${v2?`<p class="small">${a.sex==='male'?'Мужской':'Женский'} · ${a.height} см · ${a.weight} кг<br>Спортивный опыт: ${esc(profile.SPORT[a.sportExperience])}<br>Виды спорта: ${esc(a.sports||'не указаны')}<br>Силовые: ${esc(profile.SPORT[a.strengthExperience])}<br>Перерыв: ${esc(profile.BREAK[a.trainingBreak])}</p>`:`<p class="small">Опыт: ${a.experience==='beginner'?'начинающий / после перерыва':'регулярные тренировки'}</p>`}<p class="small">Оборудование: ${esc(equipment.join(', ')||'собственный вес')}${a.homeBench?'; есть скамья':''}${a.homeRack?'; есть стойки':''}<br>Исключения: ${esc(a.excluded.map(id=>W.UNVRSL_EXERCISES.find(e=>e.id===id)?.n||id).join(', ')||'нет')}</p><p class="small"><b>Здоровье:</b> ${esc(health)}${v2&&a.spineRegions.length?`<br>Отдел позвоночника: ${esc(a.spineRegions.map(x=>({neck:'шейный',chest:'грудной',lumbar:'поясничный / крестцовый'}[x])).join(', '))}`:''}${v2&&a.limitationNotes?`<br>Комментарий: ${esc(a.limitationNotes)}`:''}</p>${v2?`<p class="small"><b>Питание:</b> ${esc(profile.NUTRITION_GOALS[a.nutritionGoal])}<br>Лишний вес: ${{yes:'да',no:'нет',unsure:'нужно уточнить'}[a.overweight]}<br>Шаги: ${a.steps??'неизвестны'} · силовых сейчас: ${a.currentSessions}/нед.<br>${esc(profile.ACTIVITY[a.dailyActivity])}</p>`:''}</div>`
 }

 async function handle(){
  if(!location.hash.startsWith('#intakeReview='))return;
  try{
   const a=api.decode(location.hash.slice('#intakeReview='.length));pending=api.generate(a,W.UNVRSL_EXERCISES);
   modal(`<div class="sheet-grabber"></div><h2>Анкета на проверку</h2>${details(a)}${pending.issues.length?`<div class="card"><b>Нужно проверить</b><p>${pending.issues.map(esc).join('<br>')}</p></div>`:''}<p class="muted">${pending.program?'Сайт составил черновик на 4 недели. Открой его, проверь упражнения, объём, отдых и рабочие веса.':'Автоматический план не создан. Можно открыть пустую программу и заполнить её вручную.'}</p><button class="btn primary full" onclick="intakeImportDraft()">${pending.program?'Открыть черновик в редакторе':'Создать программу вручную'}</button><button class="btn full" onclick="closeModal()">Позже</button>`);
  }catch(e){modal(`<h2>Не удалось открыть анкету</h2><p>${esc(e.message)}</p><button class="btn full" onclick="closeModal()">Закрыть</button>`)}
 }
 W.intakeOpenStoredDraft=(row,manual)=>{
  if(!row?.answers||!row?.id||row.trainer_id!==W.cloud?.user?.id)return toast('Анкета недоступна');
  try{
   const raw=row.answers,a=api.validate({name:raw.name,age:raw.age,goal:raw.goal,experience:raw.experience,days:raw.days,minutes:raw.minutes,limitations:false,equipment:raw.equipment,excluded:[],focus:raw.focus,format:raw.format});
   pending=manual?{answers:a,program:null,issues:['Ограничения и допустимость нагрузок тренер уточняет отдельно.'],rationale:[]}:api.generate(a,W.UNVRSL_EXERCISES);
   pending.requestId=row.id;pending.clientId=row.client_id;W.intakeImportDraft();
  }catch(e){toast(e.message)}
 };
 W.intakeImportDraft=async()=>{
  if(!pending)return;
  const key=pending.requestId?'intake-request:'+pending.requestId:api.encode(pending.answers),existing=st.programs.find(p=>{if(pending.requestId)return p.intakeRequestId===pending.requestId;try{return p.intakeSourceKey&&api.encode(api.decode(p.intakeSourceKey))===key}catch(_){return false}});
  if(existing){openProgramEditor(existing.id);return}
  const p=pending.program?JSON.parse(JSON.stringify(pending.program)):{name:`${pending.answers.name} · ручной подбор`,weeks:Array.from({length:4},(_,wi)=>({n:wi+1,days:Array.from({length:pending.answers.days},(_,di)=>({name:`День ${di+1}`,ex:[]}))})),intakeDraft:{status:'review',version:api.VERSION,answers:pending.answers,issues:pending.issues,rationale:[]}};
  p.id=uid('prog');if(pending.requestId){p.intakeRequestId=pending.requestId;p.intakeClientId=pending.clientId}else p.intakeSourceKey=key;p.created=Date.now();p.updated=Date.now();ensureProgramShape(p);st.programs.push(p);
  try{const ok=W.persistWorkoutState?await W.persistWorkoutState():save();if(ok===false)throw Error('Недостаточно места для сохранения');history.replaceState(null,'',location.pathname+location.search);openProgramEditor(p.id);toast('Черновик сохранён для проверки')}
  catch(e){st.programs=st.programs.filter(x=>x!==p);toast('Не удалось сохранить: '+e.message)}
 };
 W.intakeReviewBanner=p=>p?.intakeDraft?.status==='review'?`<div class="card" style="border:1px solid var(--purple);background:var(--panel)"><b>Черновик · ожидает проверки</b><p class="small">Проверь все 4 недели, технику, объём и рабочие веса. До утверждения запуск и отправка программы заблокированы.</p><button class="btn" onclick="intakeReviewDetails('${p.id}')">Анкета и утверждение</button></div>`:'';
 W.intakeReviewDetails=id=>{
  const p=programById(id);if(!p?.intakeDraft)return;const x=p.intakeDraft;
  modal(`<h2>Проверка программы</h2>${details(x.answers)}${x.answers.schemaVersion===2?`<button class="btn full" onclick="intakeNutrition('${p.id}')">Рассчитать КБЖУ по анкете</button>`:''}${x.issues.length?`<p>${x.issues.map(esc).join('<br>')}</p>`:''}<ul>${(x.rationale||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ul><label class="row" style="margin:20px 0"><input id="intakeApproved" type="checkbox">Я проверил все недели, ограничения, упражнения, объём и подбор рабочих весов.</label><button class="btn primary full" onclick="intakeApprove('${p.id}')">Утвердить программу</button><button class="btn full" onclick="openProgramEditor('${p.id}')">Вернуться в редактор</button>`)
 };
 W.intakeNutrition=id=>{
  const p=programById(id),a=p?.intakeDraft?.answers;if(!a)return;
  try{
   const inputs=profile.nutritionInputs(a),calculator=W.unvrslNutritionPlannerV311;
   if(!calculator)throw Error('Калькулятор питания ещё загружается');
   const result=calculator.calculate(inputs),g=result.goals[a.nutritionGoal],f=x=>`${x[0]}–${x[1]}`;
   modal(`<h2>КБЖУ · ${esc(a.name)}</h2><p class="muted">Стартовая оценка для проверки тренером. Рассчитана по текущей активности.</p><div class="card"><b>${esc(result.bmr.formula)}</b><p>BMR: ${result.bmr.value} ккал<br>Активность: ×${result.activity.factor}<br>Поддержание: ${result.tdee} ккал</p></div><div class="card"><b>${esc(profile.NUTRITION_GOALS[a.nutritionGoal])}</b><p>${f(g.calories)} ккал<br>Белки: ${f(g.protein)} г<br>Жиры: ${f(g.fat)} г<br>Углеводы: ${f(g.carbs)} г</p><p class="small muted">Это диапазоны. Углеводы рассчитываются остатком после выбора калорий, белков и жиров; верхние границы всех показателей не складываются в один рацион.</p></div><button class="btn full" onclick="intakeReviewDetails('${p.id}')">Вернуться к анкете</button>`);
  }catch(e){modal(`<h2>Нужно уточнение для КБЖУ</h2><p>${esc(e.message)}</p><button class="btn full" onclick="intakeReviewDetails('${p.id}')">Вернуться к анкете</button>`)}
 };
 W.intakeApprove=async id=>{
  const p=programById(id);if(!p?.intakeDraft||!document.getElementById('intakeApproved')?.checked)return toast('Подтверди проверку программы');
  if(!p.weeks?.length||p.weeks.some(w=>!w.days?.length||w.days.some(d=>!d.ex?.length)))return toast('Сначала заполни упражнения во всех днях программы');
  const prev=p.intakeDraft.status;p.intakeDraft.status='approved';p.intakeDraft.reviewedAt=Date.now();
  try{const ok=W.persistWorkoutState?await W.persistWorkoutState():save();if(ok===false)throw Error('Не удалось сохранить');openProgramEditor(id);toast('Программа утверждена. Теперь можно отправить клиенту')}
  catch(e){p.intakeDraft.status=prev;delete p.intakeDraft.reviewedAt;toast(e.message)}
 };
 W.addEventListener('unvrsl:app-ready',handle,{once:true});W.addEventListener('hashchange',handle);
 if(W.__unvrslStartupComplete)setTimeout(handle,0);
})();
