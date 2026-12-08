'use strict';
(function(W,D){
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const idOk=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
 const c=()=>W.cloud, uid=()=>c()?.user?.id||'', online=()=>!!uid()&&!!c()?.client&&!c()?.offlineIdentity;
 const trainer=()=>c()?.profile?.role==='trainer';
 const isOwner=()=>String(c()?.user?.email||'').trim().toLowerCase()==='butafutsiy@mail.ru';
 const say=s=>W.toast?.(s), modal=html=>W.modal?.('<div class="sheet-grabber"></div>'+html);
 const B=(label,action,cls='')=>'<button type="button" class="btn '+cls+'" onclick="'+action+'">'+label+'</button>';
 const goals={muscle:'Набор мышечной массы',strength:'Развитие силы',fitness:'Общая физическая форма',fatloss:'Снижение жировой массы'};
 const experience={beginner:'Начинающий / после перерыва',regular:'Регулярно тренируюсь'};
 const equipment={dumbbells:'Гантели',bench:'Скамья',barbell:'Штанга',rack:'Стойки',cable:'Блочные тренажёры',legpress:'Жим ногами',legcurl:'Сгибание ног',chestpress:'Жим от груди',kettlebells:'Гири',pullup_dip:'Турник и брусья'};
 const focus={back:'Спина',chest:'Грудь',shoulders:'Плечи',arms:'Руки',legs:'Ноги',core:'Кор'};
 const formats={balanced:'Баланс',concentrated:'Меньше упражнений',varied:'Больше разнообразия'};
 const sex={male:'Мужской',female:'Женский',unspecified:'Не указывать'};
 const options=o=>Object.entries(o).map(([v,n])=>'<option value="'+E(v)+'">'+E(n)+'</option>').join('');
 const select=(name,label,o)=>'<label class="uf-field"><span>'+label+'</span><select name="'+name+'" required><option value="">Выбери</option>'+options(o)+'</select></label>';
 const input=(name,label,type,attrs='',value='')=>'<label class="uf-field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" '+attrs+' value="'+E(value)+'"></label>';
 const checks=(name,o)=>Object.entries(o).map(([v,n])=>'<label class="uf-option"><input type="checkbox" name="'+name+'" value="'+E(v)+'"><span>'+E(n)+'</span></label>').join('');
 const heading=s=>'<div class="uf-heading">'+s+'</div>';
 const group=s=>'<div class="uf-group">'+s+'</div>';
 const wrap=s=>'<div class="uf-intake">'+s+'</div>';
 const state={owner:'',clientRows:[],trainerRows:[],loading:null,opened:'',autoPrompt:true};
 function reset(){if(state.owner===uid())return;state.owner=uid();state.clientRows=[];state.trainerRows=[];state.loading=null;state.opened='';state.autoPrompt=true}
 function pending(){reset();return state.clientRows.filter(x=>x.status==='pending')}
 function waiting(){reset();return state.clientRows.filter(x=>x.status==='submitted')}
 async function readClient(){
  reset();if(!online())return [];
  if(state.loading)return state.loading;
  const owner=uid();
  state.loading=(async()=>{const r=await c().client.from('unvrsl_client_intakes').select('id,trainer_id,status,created_at').eq('client_id',owner).order('created_at',{ascending:true});if(uid()!==owner)return [];if(r.error)throw r.error;state.clientRows=Array.isArray(r.data)?r.data:[];return state.clientRows})().finally(()=>{if(uid()===owner)state.loading=null});
  return state.loading;
 }
 function statusBanner(){
  if(!online()||trainer())return '';
  const row=pending()[0]||waiting()[0];
  if(!row||!idOk(row.id))return '';
  return '<div class="card uf-client-status"><div class="uf-heading">'+(row.status==='pending'?'ПЕРВЫЙ ШАГ':'ПРОГРАММА')+'</div><div class="title">'+(row.status==='pending'?'Заполни анкету':'Анкета отправлена')+'</div><div class="muted small">'+(row.status==='pending'?'Тренер сможет составить программу после заполнения.':'Тренер готовит твою программу.')+'</div>'+(row.status==='pending'?B('Заполнить анкету',"unvrslClientIntakeOpen('"+row.id+"')",'primary full'):'')+'</div>';
 }
 function inject(){
  if(!D.getElementById)return;
  for(const name of ['home','plan','start']){
   const host=D.getElementById(name);if(!host)continue;
   const content=statusBanner(),old=host.querySelector?.('.uf-client-status');
   if(old&&old.outerHTML===content)continue;
   if(!content){old?.remove();continue}
   const node=D.createElement('div');node.innerHTML=content;const card=node.firstElementChild;
   if(old)old.replaceWith(card);else host.prepend(card);
  }
 }
 function renderStatus(){
  // Avoid replacing other app content; the status is mounted as one independent card.
  inject();
 }
 W.unvrslIntakeRefresh=async function(open=false){
  if(!online())return;
  try{await readClient();renderStatus();const row=pending()[0];if(open&&row&&!trainer()&&state.autoPrompt){
   const active=D.querySelector?.('#modal.show'),heading=active?.querySelector?.('h2')?.textContent||'';
   if(!active||/Ты добавлен к тренеру|Анкета отправлена/.test(heading)){state.autoPrompt=false;W.unvrslClientIntakeOpen(row.id)}
  }}catch{}
 };
 W.unvrslIntakeGate=function(pid){
  if(!online()||trainer())return false;
  const rows=pending();if(!rows.length)return false;
  const p=W.programById?.(pid);const row=p?.trainerId?rows.find(x=>x.trainer_id===p.trainerId):rows[0];
  if(!row)return false;
  W.unvrslClientIntakeOpen(row.id);say('Сначала заполни анкету для тренера');return true;
 };
 W.unvrslClientIntakeOpen=function(id){
  if(!online()||!idOk(id)||!pending().some(x=>x.id===id))return say('Анкета пока недоступна');
  state.opened=id;
  const name=c()?.profile?.display_name||'';
  modal('<h2>Твоя анкета</h2>'+wrap('<p class="uf-note">Заполни информацию для персональной программы. Анкета будет доступна только тебе и пригласившему тренеру. Возраст – от 18 лет.</p><form id="ufClientForm" onsubmit="event.preventDefault();unvrslClientIntakeSubmit()">'+heading('01 · О тебе')+group(input('name','Имя и фамилия','text','required minlength="2" maxlength="100" autocomplete="name"',name)+
   '<div class="uf-grid">'+input('age','Возраст','number','required min="18" max="100" step="1" inputmode="numeric"')+select('sex','Пол',sex)+'</div><div class="uf-grid">'+input('height','Рост, см (по желанию)','number','min="120" max="230" step="0.1" inputmode="decimal"')+input('weight','Вес, кг (по желанию)','number','min="35" max="300" step="0.1" inputmode="decimal"')+'</div>')+
   heading('02 · Цель и опыт')+group(select('goal','Цель',goals)+select('experience','Опыт',experience)+select('days','Тренировок в неделю',{'2':'2','3':'3','4':'4'})+select('minutes','Время на занятие',{'30':'30 минут','45':'45 минут','60':'60 минут','75':'75 минут'}))+
   heading('03 · Оборудование')+group('<p class="uf-note">Отметь доступное оборудование. Если ничего не выбрано – собственный вес.</p>'+checks('equipment',equipment))+
   heading('04 · Акценты')+group('<p class="uf-note">До двух мышечных групп или равномерная нагрузка.</p>'+checks('focus',focus)+select('format','Формат',formats))+
   group('<p class="uf-note">Медицинские сведения здесь не собираются. Ограничения, боль и допустимость нагрузок обсуди с тренером отдельно до занятия.</p><label class="uf-option uf-consent"><input name="consent" type="checkbox" required><span>Подтверждаю отправку ответов моему тренеру и ознакомление с <a href="./legal.html#privacy" target="_blank" rel="noopener noreferrer">политикой обработки данных</a>.</span></label>')+'<button type="submit" class="btn primary full">Отправить анкету тренеру</button><p id="ufFormError" role="alert" class="uf-note"></p></form>'));
 };
 let submitting=false;
 W.unvrslClientIntakeSubmit=async function(){
  if(submitting||!online()||!idOk(state.opened))return;
  const f=D.getElementById('ufClientForm');if(!f||!f.reportValidity())return;
  const fd=new FormData(f),number=k=>fd.get(k)===''?null:Number(fd.get(k));
  const a={name:String(fd.get('name')||'').trim(),age:number('age'),sex:fd.get('sex'),height:number('height'),weight:number('weight'),goal:fd.get('goal'),experience:fd.get('experience'),days:number('days'),minutes:number('minutes'),equipment:fd.getAll('equipment'),focus:fd.getAll('focus'),format:fd.get('format')};
  const err=D.getElementById('ufFormError');if(!fd.get('consent')||a.focus.length>2){err.textContent='Подтверди отправку и выбери не больше двух акцентов.';return}
  const owner=uid(),id=state.opened,btn=f.querySelector('button[type=submit]');submitting=true;btn.disabled=true;btn.textContent='Отправляю…';
  try{
   const r=await c().client.rpc('unvrsl_submit_client_intake',{p_id:id,p_answers:a});
   if(r.error)throw r.error;if(uid()!==owner)return;if(!r.data?.ok)throw Error('Не сохранено');
   state.opened='';state.clientRows=state.clientRows.map(x=>x.id===id?{...x,status:'submitted'}:x);
   renderStatus();modal('<h2>Анкета отправлена</h2>'+wrap(group('<b>Готово</b><p class="uf-note">Тренер получил анкету. Когда он проверит ответы и назначит программу, она появится в приложении.</p>')+B('Готово','closeModal()','primary full')));
   say('Анкета сохранена');await W.unvrslIntakeRefresh(false);
  }catch(e){if(err)err.textContent=e?.message==='ADULT_ONLY'?'Анкета доступна с 18 лет.':'Не удалось отправить. Проверь ответы и подключение.';btn.disabled=false;btn.textContent='Отправить анкету тренеру'}finally{submitting=false}
 };
 function counts(rows){return {pending:rows.filter(x=>x.status==='pending').length,new:rows.filter(x=>x.status==='submitted').length,assigned:rows.filter(x=>x.status==='assigned').length}}
 async function readTrainer(){
  if(!online()||!trainer())return [];
  const owner=uid(),r=await c().client.from('unvrsl_client_intakes').select('id,client_id,trainer_id,status,answers,created_at,submitted_at,assigned_at').eq('trainer_id',owner).order('created_at',{ascending:false}).limit(150);
  if(r.error)throw r.error;if(uid()!==owner)return [];state.trainerRows=r.data||[];return state.trainerRows;
 }
 const statusLabel=s=>({pending:'Ожидает заполнения',submitted:'Новая анкета',assigned:'Программа назначена'}[s]||'');
 const metric=(label,value)=>'<div class="uf-metric"><span>'+E(label)+'</span><b>'+E(value)+'</b></div>';
 W.unvrslTrainerIntakeRefresh=async function(){
  const target=D.getElementById('unvrslIntakePanel'),ownerTarget=D.getElementById('unvrslOwnerPanel');if(!target||!online()||!trainer())return;
  const owner=uid();
  try{
   const rows=await readTrainer();if(uid()!==owner||!target.isConnected)return;
   const m=counts(rows);
   target.innerHTML='<div class="card uf-trainer-panel"><div class="row between"><div><div class="uf-heading">АНКЕТЫ КЛИЕНТОВ</div><div class="title">'+(m.new?m.new+' к составлению программы':'Новые анкеты')+'</div></div><span class="uf-count">'+m.new+'</span></div><div class="uf-metrics">'+metric('Ожидают заполнения',m.pending)+metric('Программы назначены',m.assigned)+'</div>'+B('Открыть анкеты','unvrslTrainerIntakeList()','full')+'</div>';
  }catch{if(target.isConnected)target.innerHTML='<div class="card"><b>Анкеты клиентов</b><p class="muted small">Не удалось загрузить</p>'+B('Повторить','unvrslTrainerIntakeRefresh()','full')+'</div>'}
  if(!ownerTarget)return;
  if(!isOwner()){ownerTarget.innerHTML='';return}
  try{
   const r=await c().client.rpc('unvrsl_owner_dashboard');if(r.error||!r.data?.metrics)throw Error('dashboard');
   if(uid()!==owner||!ownerTarget.isConnected)return;
   const m=r.data.metrics;
   ownerTarget.innerHTML='<div class="uf-owner"><div class="uf-owner-kicker">UNVRSL FIT <span>OWNER</span></div><div class="uf-owner-title">Центр управления</div><div class="uf-owner-sub">Тренерская сеть · доступы · клиенты</div><div class="uf-owner-grid">'+metric('Тренеры',m.trainers)+metric('Клиенты сети',m.network_clients)+metric('Мои клиенты',m.own_clients)+metric('Приглашения',m.pending_trainer_invites)+'</div><div class="uf-owner-actions">'+B('＋ Тренер',"unvrslTelegramInviteIssue('trainer')")+B('Управление','unvrslOwnerDashboard()')+'</div></div>';
  }catch{if(ownerTarget.isConnected)ownerTarget.innerHTML='<div class="card"><b>Центр управления</b><p class="muted small">Не удалось загрузить статистику</p>'+B('Открыть','unvrslOwnerDashboard()','full')+'</div>'}
 };
 W.unvrslOwnerDashboard=async function(){
  if(!online()||!isOwner())return say('Доступно владельцу');
  const owner=uid();
  try{const r=await c().client.rpc('unvrsl_owner_dashboard');if(r.error||!r.data?.metrics)throw Error('dashboard');if(uid()!==owner)return;
   const m=r.data.metrics,rows=Array.isArray(r.data.trainers)?r.data.trainers:[];
   modal('<h2>Центр управления</h2>'+wrap('<div class="uf-owner"><div class="uf-owner-kicker">UNVRSL FIT <span>OWNER</span></div><div class="uf-owner-title">Тренерская сеть</div><div class="uf-owner-grid">'+metric('Тренеры',m.trainers)+metric('Клиенты сети',m.network_clients)+metric('Мои клиенты',m.own_clients)+metric('Новые анкеты',m.own_new_intakes)+'</div></div>'+B('＋ Пригласить тренера',"unvrslTelegramInviteIssue('trainer')",'primary full')+B('История приглашений','unvrslTelegramInviteMenu()','full')+B('Мои анкеты','unvrslTrainerIntakeList()','full')+heading('Подключённые тренеры')+group(rows.length?rows.map(t=>'<div class="uf-listrow"><div><b>'+E(t.name)+'</b><small>'+E(t.client_count)+' клиентов · '+E(t.intake_count)+' новых анкет</small></div><span>Активен</span></div>').join(''):'<p class="uf-note">Пока нет подключённых тренеров. Создай первое приглашение.</p>')+'<p class="uf-note">Сводная статистика сети не открывает чужие анкеты, программы и индивидуальные результаты.</p>'));
  }catch{say('Не удалось загрузить центр управления')}
 };
 W.unvrslTrainerIntakeList=async function(){
  if(!online()||!trainer())return say('Доступно тренеру');
  const owner=uid();
  try{const rows=await readTrainer();if(uid()!==owner)return;
   const ids=[...new Set(rows.map(r=>r.client_id))];
   let names={};if(ids.length){const p=await c().client.from('profiles').select('id,display_name').in('id',ids);if(!p.error)for(const x of p.data||[])names[x.id]=x.display_name}
   if(uid()!==owner)return;
   const rank={submitted:0,pending:1,assigned:2};
   rows.sort((a,b)=>(rank[a.status]??9)-(rank[b.status]??9));
   modal('<h2>Анкеты клиентов</h2>'+wrap(B('＋ Пригласить клиента',"unvrslTelegramInviteIssue('client')",'primary full')+group(rows.length?rows.map(r=>'<div class="uf-listrow"><div><b>'+E(r.answers?.name||names[r.client_id]||'Клиент')+'</b><small>'+E(statusLabel(r.status))+'</small></div>'+(r.status!=='pending'&&idOk(r.id)?B('Открыть',"unvrslTrainerIntakeOpen('"+r.id+"')",'tiny'):'<span>Ожидание</span>')+'</div>').join(''):'<p class="uf-note">Отправь приглашение клиенту. После заполнения анкета появится здесь.</p>')+B('Обновить','unvrslTrainerIntakeList()','full')));
  }catch{say('Не удалось загрузить анкеты')}
 };
 let selected=null;
 const list=(a,map)=>Array.isArray(a)&&a.length?a.map(x=>map[x]||x).join(', '):'Не выбрано';
 const detail=(k,v)=>'<div class="uf-detail"><span>'+E(k)+'</span><b>'+E(v??'Не указано')+'</b></div>';
 W.unvrslTrainerIntakeOpen=async function(id){
  if(!online()||!trainer()||!idOk(id))return;
  const owner=uid(),r=await c().client.from('unvrsl_client_intakes').select('*').eq('trainer_id',owner).eq('id',id).single();
  if(uid()!==owner)return;if(r.error||!r.data?.answers)return say('Анкета недоступна');
  selected=r.data;const a=selected.answers,p=(W.st?.programs||((typeof st!=='undefined'&&st.programs)||[])).find(p=>p.intakeRequestId===id);
  modal('<h2>Анкета клиента</h2>'+wrap(group('<div class="uf-heading">'+E(statusLabel(selected.status))+'</div><div class="title">'+E(a.name)+'</div>'+detail('Возраст',a.age+' лет')+detail('Пол',sex[a.sex])+detail('Рост',a.height==null?null:a.height+' см')+detail('Вес',a.weight==null?null:a.weight+' кг')+detail('Цель',goals[a.goal])+detail('Опыт',experience[a.experience])+detail('График',a.days+' × '+a.minutes+' мин')+detail('Оборудование',list(a.equipment,equipment))+detail('Акценты',list(a.focus,focus))+detail('Формат',formats[a.format]))+'<p class="uf-note">Сведения о здоровье не собирались. До назначения уточни ограничения и готовность к нагрузкам отдельно.</p>'+
   (p?B('Открыть '+(p.intakeDraft?.status==='approved'?'программу':'черновик'),"unvrslOpenIntakeDraft()", 'primary full')+(p.intakeDraft?.status==='approved'?B('Назначить этому клиенту','unvrslAssignIntakeDraft()','full'):''): '<label class="uf-option uf-consent"><input id="ufTrainerConfirmed" type="checkbox"><span>Я отдельно уточнил допустимость тренировок и ограничения; могу сформировать черновик по правилам.</span></label>'+B('Создать тренировочную программу','unvrslCreateIntakeDraft()','primary full')+B('Создать вручную','unvrslCreateIntakeDraft(true)','full'))+
   B('К списку анкет','unvrslTrainerIntakeList()','full')));
 };
 const programs=()=>typeof st!=='undefined'&&Array.isArray(st.programs)?st.programs:[];
 const findDraft=()=>selected&&programs().find(p=>p.intakeRequestId===selected.id);
 W.unvrslOpenIntakeDraft=()=>{const p=findDraft();if(p)W.openProgramEditor?.(p.id)};
 W.unvrslAssignIntakeDraft=()=>{const p=findDraft();if(!selected||!p||p.intakeDraft?.status!=='approved')return say('Сначала утверди программу');W.trainerAssignProgram?.(selected.client_id,p.id)};
 W.unvrslCreateIntakeDraft=function(manual=false){
  if(!selected||selected.trainer_id!==uid()||!trainer())return;
  if(!manual&&!D.getElementById('ufTrainerConfirmed')?.checked)return say('Уточни ограничения или выбери ручное создание');
  if(typeof W.intakeOpenStoredDraft!=='function')return say('Редактор ещё загружается');
  W.intakeOpenStoredDraft(selected,!!manual);
 };
 let queued=false;
 function queueRefresh(){if(queued)return;queued=true;W.setTimeout(()=>{queued=false;W.unvrslIntakeRefresh(true);if(D.getElementById('unvrslIntakePanel'))W.unvrslTrainerIntakeRefresh()},800)}
 for(const event of ['unvrsl:cloud-ready','unvrsl:auth-changed','unvrsl:app-ready','unvrsl:telegram-invite-accepted'])W.addEventListener(event,queueRefresh);
 D.addEventListener('visibilitychange',()=>{if(!D.hidden)queueRefresh()});
 W.setInterval(()=>{if(!D.hidden&&online())W.unvrslIntakeRefresh(false)},30000);
 // A render can replace page HTML; restore only the single missing onboarding card.
 if(typeof W.MutationObserver==='function'){
  const observe=()=>{for(const n of ['home','plan','start']){const el=D.getElementById(n);if(el)new W.MutationObserver(()=>{if(statusBanner()&&!el.querySelector('.uf-client-status'))inject()}).observe(el,{childList:true})}};
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',observe,{once:true});else observe();
 }
})(window,document);
