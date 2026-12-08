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
 function check(id,text,checked=false){return '<label style="display:flex;align-items:flex-start;gap:10px;padding:10px 0;line-height:1.45;font-size:14px"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+' style="width:20px;height:20px;flex:0 0 20px;accent-color:var(--accent);margin:1px 0"><span>'+text+'</span></label>'}
 function field(label,id,type,value){return '<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" value="'+esc(value)+'"></div>'}
 let shown=null;
 function renderSettings(status){
  shown=status;
  if(!status.linked){
   sheet('<h2>Telegram</h2><p class="muted">Привяжи Telegram к существующему аккаунту UNVRSL FIT. Новый аккаунт не создаётся. Уведомления можно включить отдельно.</p>'+(init()?check('tgLinkConsent','Разрешаю хранение Telegram ID для входа в мой аккаунт. Ознакомился с <a href="./legal.html#telegram" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:inherit">условиями Telegram</a>.')+button('Привязать Telegram','unvrslTelegramLink()'):button(icon+' Открыть мини-приложение','unvrslTelegramLaunch()')+'<p class="muted small">В мини-приложении войди в этот же аккаунт, затем открой настройки Telegram.</p>')+button('Назад','settingsSheet()'));return
  }
  const days=Array.isArray(status.reminder_days)?status.reminder_days:[];
  let tz=status.reminder_tz;try{if(!days.length)tz=Intl.DateTimeFormat().resolvedOptions().timeZone||tz}catch{}
  const dayLabels=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  sheet('<h2>Telegram</h2><div class="card"><b>Аккаунт привязан</b><div class="muted small" style="margin-top:5px">Можно входить через Telegram без пароля. Обычный вход сохранён.</div></div><div class="section">УВЕДОМЛЕНИЯ</div><div class="settings-card">'+check('tgEnabled','Получать сообщения от бота',status.notification_enabled)+check('tgPrograms','Новые и обновлённые программы',status.notify_programs)+check('tgWorkouts','Завершённые тренировки моих клиентов',status.notify_workouts)+'</div><div class="section">НАПОМИНАНИЯ О ТРЕНИРОВКАХ</div><div class="settings-card" style="padding:12px"><div class="muted small">Выбери дни своего недельного расписания. Пустой выбор – без напоминаний.</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0">'+dayLabels.map((s,i)=>'<label style="display:flex;align-items:center;gap:4px;padding:8px 4px"><input type="checkbox" id="tgDay'+(i+1)+'" '+(days.includes(i+1)?'checked':'')+' style="accent-color:var(--accent)"><span>'+s+'</span></label>').join('')+'</div>'+field('Время','tgReminderTime','time',String(status.reminder_time||'18:00').slice(0,5))+field('Часовой пояс','tgReminderTz','text',tz||'Asia/Irkutsk')+'</div><p class="muted small">Для сообщений бот должен иметь разрешение писать тебе. Если сообщения не приходят, открой @unvrsl_fit_bot и нажми /start.</p>'+button('Сохранить настройки','unvrslTelegramSave()','background:var(--action,var(--accent));color:var(--action-text,var(--bg))')+button('Отправить тестовое уведомление','unvrslTelegramTest()')+button('Открыть бота','unvrslTelegramBot()')+button('Отвязать Telegram','unvrslTelegramUnlink()','color:var(--red)')+button('Назад','settingsSheet()'));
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
  const body={notification_enabled:enabled,notify_programs:checked('tgPrograms'),notify_workouts:checked('tgWorkouts'),reminder_days:Array.from({length:7},(_,i)=>i+1).filter(d=>checked('tgDay'+d)),reminder_time:D.getElementById('tgReminderTime')?.value||'',reminder_tz:D.getElementById('tgReminderTz')?.value.trim()||''};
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
 W.unvrslTelegramTest=async function(){if(busy||!signed())return;busy=true;try{await call('test');notify('Тестовое сообщение поставлено в очередь. Проверь чат с ботом.')}catch(e){notify(e.message)}finally{busy=false}};
 W.unvrslTelegramUnlink=async function(){if(busy||!signed()||!W.confirm('Отвязать Telegram? Вход через него и уведомления будут отключены. Почта и пароль останутся.'))return;busy=true;try{const status=await call('unlink');renderSettings(status);notify('Telegram отвязан')}catch(e){notify(e.message)}finally{busy=false}};
})(window,document);
