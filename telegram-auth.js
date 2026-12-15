'use strict';
(function(W,D){
 const BOT='https://t.me/unvrsl_fit_bot',PROJECT='https://fibvmnkxvhthqopwknfv.supabase.co';
 const icon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 7 11l-5 1 4 2 2 7 4-5 6 5 4-19Z"/><path d="M7 11 19 5 9 15"/></svg>';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const notify=s=>W.toast?.(s);
 const sheet=html=>W.modal?.('<div class="sheet-grabber"></div>'+html);
 const close=()=>W.closeModal?.();
 const tg=()=>W.Telegram?.WebApp;
 const init=()=>typeof tg()?.initData==='string'?tg().initData:'';
 const project=()=>{try{return new URL(W.cloudConfig?.().url||W.UNVRSL_CLOUD?.url||'').origin===PROJECT}catch{return false}};
 const available=()=>!!W.cloud?.client&&project()&&!W.cloud?.offlineIdentity;
 const signed=()=>available()&&!!W.cloud?.user?.id;
 let busy=false;
 const button=(label,action,style='')=>'<button class="btn full" style="margin-top:10px;'+style+'" onclick="'+action+'">'+label+'</button>';
 W.unvrslTelegramLoginButton=()=>button(icon+' <span>Войти через Telegram</span>','unvrslTelegramLogin()','display:flex;align-items:center;justify-content:center;gap:9px');
 const errText={not_linked:'Telegram ещё не привязан к аккаунту.',invalid_telegram_proof:'Срок подтверждения Telegram истёк. Закрой и заново открой мини-приложение.',proof_used:'Подтверждение уже использовано. Закрой и заново открой мини-приложение.',link_conflict:'Этот Telegram уже связан с другим аккаунтом.',already_linked:'К аккаунту уже привязан другой Telegram. Сначала отвяжи его в настройках.',email_verification_required:'Сначала подтверди почту аккаунта.',use_normal_login:'Для этого аккаунта требуется обычный защищённый вход.',notifications_disabled:'Сначала включи и сохрани уведомления.',auth_required:'Войди в аккаунт UNVRSL FIT.',invalid_settings:'Проверь время и дни напоминаний.',invalid_timezone:'Проверь часовой пояс, например Asia/Irkutsk.',consent_required:'Подтверди согласие на привязку.'};
 async function call(action,data={}){
  if(!available())throw Error('Облако недоступно или выбран другой проект.');
  const result=await W.cloud.client.functions.invoke('unvrsl-telegram-auth',{body:{action,...data}});
  let body=result.data;
  if(result.error){try{body=await result.error.context?.json()}catch{}}
  if(result.error||body?.error){const code=body?.error||'service_unavailable';const e=Error(errText[code]||'Сервис Telegram пока недоступен. Попробуй позже.');e.code=code;throw e}
  if(!body)throw Error('Нет ответа сервера.');return body;
 }
 function launch(){W.location.href=BOT+'?startapp';}
 function loginHelp(){sheet('<h2>Первый вход через Telegram</h2><p class="muted">Сначала войди по почте и паролю или создай аккаунт. Затем в настройках открой Telegram и привяжи его. После этого сможешь входить без пароля.</p>'+button('Войти обычным способом','cloudPasswordLoginSheet()')+button('Создать аккаунт','cloudRegistrationSheet()'))}
 W.unvrslTelegramLogin=async function(){
  if(!init()){
   if(tg()||new URLSearchParams(W.location.search).get('telegram')==='1'){notify('Открой UNVRSL FIT через бота Telegram заново.');return}
   launch();return;
  }
  if(busy)return;
  if(!available())return notify('Подключение к облаку пока недоступно.');
  if(W.cloud.user)return W.unvrslTelegramSettings();
  busy=true;
  try{
   const r=await call('login',{initData:init()});
   if(!r.access_token||!r.refresh_token)throw Error('Не удалось получить сессию.');
   const result=await W.cloud.client.auth.setSession({access_token:r.access_token,refresh_token:r.refresh_token});
   if(result.error||!result.data?.user)throw Error('Не удалось выполнить вход.');
   W.cloud.user=result.data.user;W.cloud.profile=null;W.cloud.offlineIdentity=false;
   W.cloudMarkHealthy?.();W.authRememberLogin?.(result.data.user.email||'');W.authRememberTrustedDevice?.(result.data.user,null);
   close();W.renderCloudAffordances?.();W.cloudDeferProfile?.('telegram-signin');try{W.render?.()}catch{}notify('Вход через Telegram выполнен');
  }catch(e){if(e.code==='not_linked')loginHelp();else notify(e.message)}finally{busy=false}
 };
 function check(id,text,checked=false){return '<label class="tg-consent"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'><span>'+text+'</span></label>'}
 function toggle(id,title,description,checked=false){return '<label class="tg-switch-row"><span class="tg-row-copy"><strong>'+title+'</strong>'+(description?'<small>'+description+'</small>':'')+'</span><span class="tg-switch"><input type="checkbox" id="'+id+'" role="switch" '+(checked?'checked':'')+'><i aria-hidden="true"></i></span></label>'}
 function field(label,id,type,value){return '<label class="tg-field" for="'+id+'"><span>'+label+'</span><input id="'+id+'" type="'+type+'" value="'+esc(value)+'" '+(type==='text'?'autocapitalize="off" autocomplete="off" spellcheck="false"':'')+'></label>'}
 function timezoneField(tz,zones){
  let all=[];try{all=Intl.supportedValuesOf('timeZone')}catch{};all=[...new Set(['UTC','Europe/Kaliningrad','Europe/Moscow','Europe/Samara','Asia/Yekaterinburg','Asia/Omsk','Asia/Novosibirsk','Asia/Krasnoyarsk','Asia/Irkutsk','Asia/Yakutsk','Asia/Vladivostok','Asia/Magadan','Asia/Kamchatka',...(zones||[]),...all,tz])].filter(Boolean).sort();
  return '<label class="tg-field"><span>Часовой пояс</span><select id="tgReminderTz">'+all.map(z=>{let offset='';try{offset=new Intl.DateTimeFormat('en',{timeZone:z,timeZoneName:'shortOffset'}).formatToParts(new Date()).find(p=>p.type==='timeZoneName')?.value||''}catch{}return '<option value="'+esc(z)+'" '+(z===tz?'selected':'')+'>'+esc(z.replace(/_/g,' ')+(offset?' · '+offset:''))+'</option>'}).join('')+'</select></label>';
 }
 function wrap(html){return '<div class="tg-settings">'+html+'</div>'}
 function section(title,html){return '<div class="tg-heading">'+title+'</div><div class="tg-group">'+html+'</div>'}
 function action(label,fn,cls=''){return '<button type="button" class="tg-action '+cls+'" onclick="'+fn+'">'+label+'</button>'}
 function footerIcon(name){
  const paths={bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',down:'<path d="m6 9 6 6 6-6"/>',message:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.5 9.5 0 0 1-3-.5L3 21l1.5-5A8 8 0 0 1 3 11.5a9 9 0 0 1 18 0Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',telegram:'<path d="m22 3-7 18-4-7-8-4 19-7ZM11 14l5-5"/>',external:'<path d="M7 17 17 7M7 7h10v10"/>',back:'<path d="m12 19-7-7 7-7M5 12h14"/>',unlink:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1M3 3l18 18"/>'};
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';
 }
 function footerAction(label,fn,leading,trailing='external'){return '<button type="button" class="tg-footer-row" onclick="'+fn+'"><span class="tg-footer-icon">'+footerIcon(leading)+'</span><span class="tg-footer-label">'+label+'</span><span class="tg-row-trailing">'+footerIcon(trailing)+'</span></button>'}
 const tick='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
 let shown=null;
 function renderSettings(status){
  shown=status;
  if(!status.linked){
   sheet('<h2>Telegram</h2>'+wrap('<div class="tg-status"><span class="tg-status-icon">'+icon+'</span><span class="tg-row-copy"><strong>Подключи Telegram</strong><small>Вход в существующий аккаунт и уведомления от бота.</small></span></div>'+(init()?'<div class="tg-group">'+check('tgLinkConsent','Разрешаю хранение Telegram ID для входа в мой аккаунт. Ознакомился с <a href="./legal.html#telegram" target="_blank" rel="noopener noreferrer">условиями Telegram</a>.')+'</div>'+action('Привязать Telegram','unvrslTelegramLink()','tg-primary'):action('Открыть мини-приложение','unvrslTelegramLaunch()','tg-primary')+'<p class="tg-note">Войди в тот же аккаунт внутри Telegram, затем открой эти настройки.</p>')+action('Назад к настройкам','settingsSheet()','tg-link')));return
  }
  const days=Array.isArray(status.reminder_days)?status.reminder_days:[];
  let tz=status.reminder_tz;try{if(!tz)tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch{}
  const role=status.account_type||(status.is_trainer?'trainer':'standalone');const online=role==='online';
  const dayLabels=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const dayControls=dayLabels.map((s,i)=>'<label class="tg-day"><input type="checkbox" id="tgDay'+(i+1)+'" aria-label="'+['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'][i]+'" '+(days.includes(i+1)?'checked':'')+'><span>'+s+'</span></label>').join('');
  const ui=W.UNVRSLNotificationSettings;
  sheet('<h2>Telegram</h2>'+wrap('<div class="tg-status"><span class="tg-status-icon tg-linked">'+tick+'</span><span class="tg-row-copy"><strong>Аккаунт привязан</strong><small>'+({trainer:'Тренерский аккаунт',online:'Онлайн-клиент',standalone:'Самостоятельные тренировки'}[role]||'Личный аккаунт')+'</small></span></div>'+
   section('Уведомления',toggle('tgEnabled','Уведомления от бота','Разрешить отправку сообщений',status.notification_enabled)+ (online?toggle('tgPrograms','Тренировочные программы от тренера','Новые и обновлённые',status.notify_programs):'')+(status.is_trainer?toggle('tgWorkouts','Завершение онлайн-тренировки клиента','По факту завершения',status.notify_workouts):''))+
   (status.is_trainer?section('Рабочие сводки',toggle('tgCoachMorning','Утреннее расписание клиентов','09:00 · Иркутск',status.notify_coach_morning!==false)+toggle('tgCoachEvening','Вечерняя сводка онлайн-клиентов','22:00 · Иркутск',status.notify_coach_evening!==false)):'')+
   section('Личные уведомления',toggle('tgMorning','Утром в день тренировки','По календарю или выбранным ниже дням',status.notify_morning!==false)+ui.timeInput('tgReminderTime','tgMorning',status.reminder_time,{enabled:status.notify_morning!==false,suffix:'по твоему часовому поясу'})+(online?toggle('tgWeekly','Еженедельный чек-ин тренеру','Понедельник 09:00 и повтор в 21:00 по Иркутску, если не заполнен',status.notify_weekly_checkin!==false):'')+toggle('tgWeight','Вес и замеры','Недельное напоминание и новые замеры · по Иркутску',status.notify_weight!==false)+toggle('tgWeeklyRecap','Еженедельные итоги','Понедельник · 09:00 по твоему часовому поясу',status.notify_weekly_recap??status.notify_own_workouts)+toggle('tgAchievements','Личные рекорды','В сообщении о завершённой тренировке',status.notify_achievements!==false)+toggle('tgSmartEnabled','Напоминать о возвращении','По последней записанной тренировке, даже без календаря',status.smart_inactivity_enabled)+toggle('tgOwnWorkouts','После моей тренировки','Сообщение после сохранения завершённого занятия',status.notify_own_workouts)+toggle('tgRecovery','Дни восстановления','После завершённой тренировки, только в свободный день',status.notify_recovery!==false)+'<div class="tg-field-caption">Стиль личных сообщений</div>'+ui.choices('tgPersonal',ui.select(status.tone_styles,status.smart_inactivity_tone))+'<div class="tg-schedule">'+field('Пауза по (включительно)','tgSmartPause','date',status.smart_inactivity_paused_until||'')+'<div class="tg-note">Можно отключить в любой момент. После длительной паузы бот перестанет писать до новой тренировки.</div></div>')+
   section('Личное расписание','<div class="tg-schedule"><div class="tg-field-caption">Дополнительные дни тренировок</div><div class="tg-days" role="group" aria-label="Дни напоминаний">'+dayControls+'</div>'+timezoneField(tz||'Asia/Irkutsk',status.timezones)+'<div class="tg-note">В выбранные дни бот напомнит о тренировке даже без записи в календаре. Если есть занятие в календаре, придёт одно напоминание. Время местное; с 22:00 до 07:00 напоминания не отправляются.</div></div>')+
   '<div class="tg-footer">'+action('Сохранить настройки','unvrslTelegramSave()','tg-primary tg-save')+
   '<details class="tg-test-panel"><summary><span class="tg-footer-icon">'+footerIcon('bell')+'</span><span class="tg-footer-copy"><strong>Проверить уведомления</strong><small>Отправить пробное сообщение себе</small></span><span class="tg-chevron">'+footerIcon('down')+'</span></summary><div class="tg-test-options">'+
   footerAction('Обычное','unvrslTelegramTest()','message')+
   footerAction('Напоминание о тренировке','unvrslTelegramTest(true)','clock')+
   footerAction('После тренировки','unvrslTelegramTest(2)','check')+
   '</div></details>'+
   '<div class="tg-footer-links">'+footerAction('Открыть бота','unvrslTelegramBot()','telegram','external')+'<p class="tg-note tg-bot-hint">Не приходят сообщения? Нажми /start в чате с ботом.</p></div>'+
   '<div class="tg-account-actions">'+action(footerIcon('back')+'<span>Назад</span>','settingsSheet()','tg-link tg-back')+action(footerIcon('unlink')+'<span>Отвязать Telegram</span>','unvrslTelegramUnlink()','tg-link tg-danger')+'</div></div>'));
 }
 W.unvrslTelegramLaunch=launch;
 W.unvrslTelegramBot=()=>{if(tg()?.openTelegramLink)tg().openTelegramLink(BOT);else W.location.href=BOT};
 W.unvrslTelegramSettings=async function(){
  if(busy)return;if(!signed()){if(W.cloud?.offlineIdentity)return notify('Подключи облако для настроек Telegram.');return W.openCloudAccount?.()}
  busy=true;const owner=W.cloud.user.id;try{const status=await call('status');if(W.cloud?.user?.id===owner)renderSettings(status)}catch(e){notify(e.message)}finally{busy=false}
 };
 W.unvrslTelegramLink=async function(){
  if(busy||!signed())return;
  if(!D.getElementById('tgLinkConsent')?.checked)return notify('Подтверди согласие на привязку.');
  if(!init())return notify('Открой приложение внутри Telegram.');
  const owner=W.cloud.user.id;
  busy=true;try{const status=await call('link',{initData:init(),consent:true});if(W.cloud?.user?.id===owner){renderSettings(status);notify('Telegram привязан')}}catch(e){notify(e.message)}finally{busy=false}
 };
 W.unvrslTelegramSave=async function(){
  if(busy||!signed()||!shown?.linked)return;
  const checked=id=>D.getElementById(id)?.checked===true,enabled=checked('tgEnabled');
  const ui=W.UNVRSLNotificationSettings,styles=ui.selected(D.getElementById('tgPersonal-styles'));
  if(!styles.length)return notify('Выбери хотя бы один стиль сообщений.');
  const body={notify_morning:checked('tgMorning'),notify_weekly_checkin:D.getElementById('tgWeekly')?checked('tgWeekly'):shown.notify_weekly_checkin===true,notify_weight:checked('tgWeight'),notify_weekly_recap:checked('tgWeeklyRecap'),notify_achievements:checked('tgAchievements'),notify_coach_morning:shown.is_trainer?checked('tgCoachMorning'):shown.notify_coach_morning??false,notify_coach_evening:shown.is_trainer?checked('tgCoachEvening'):shown.notify_coach_evening??false,notification_enabled:enabled,notify_programs:D.getElementById('tgPrograms')?checked('tgPrograms'):shown.notify_programs===true,notify_workouts:shown.is_trainer?checked('tgWorkouts'):shown.notify_workouts===true,reminder_days:Array.from({length:7},(_,i)=>i+1).filter(d=>checked('tgDay'+d)),reminder_time:D.getElementById('tgReminderTime')?.value||'',reminder_tz:D.getElementById('tgReminderTz')?.value.trim()||'',smart_inactivity_enabled:checked('tgSmartEnabled'),notify_own_workouts:checked('tgOwnWorkouts'),notify_recovery:checked('tgRecovery'),smart_inactivity_tone:shown.smart_inactivity_tone||'mix',smart_inactivity_paused_until:D.getElementById('tgSmartPause')?.value||null};
  if(styles.join(',')!==ui.select(shown.tone_styles,shown.smart_inactivity_tone).join(',')){body.tone_styles=styles;body.smart_inactivity_tone=ui.legacyTone(styles);}
  if(!ui.validClock(body.reminder_time))return notify('Выбери время напоминания с 07:00 до 21:59.');
  const owner=W.cloud.user.id;busy=true;
  try{
   if(enabled&&!shown.notification_enabled&&init()&&typeof tg()?.requestWriteAccess==='function'){
    const allowed=await new Promise(resolve=>{let settled=false;const finish=v=>{if(settled)return;settled=true;resolve(v===true)};try{tg().requestWriteAccess(finish);setTimeout(()=>finish(false),30000)}catch{finish(false)}});
    if(!allowed)return notify('Разреши боту отправлять сообщения или включи уведомления после /start.');
   }
   if(W.cloud?.user?.id!==owner)return;
   const status=await call('settings',body);if(W.cloud?.user?.id===owner){renderSettings(status);notify('Настройки сохранены')}
  }catch(e){notify(e.message)}finally{busy=false}
 };
 W.unvrslTelegramTest=async function(smart=false){if(busy||!signed())return;busy=true;try{await call('test',{smart:smart===true,completion:smart===2});notify('Тестовое сообщение поставлено в очередь. Проверь чат с ботом.')}catch(e){notify(e.message)}finally{busy=false}};
 W.unvrslTelegramUnlink=async function(){if(busy||!signed()||!W.confirm('Отвязать Telegram? Вход через него и уведомления будут отключены. Почта и пароль останутся.'))return;busy=true;try{const status=await call('unlink');renderSettings(status);notify('Telegram отвязан')}catch(e){notify(e.message)}finally{busy=false}};
})(window,document);
