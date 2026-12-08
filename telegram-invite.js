'use strict';
(function(W,D){
 const BOT='https://t.me/unvrsl_fit_bot',PROJECT='https://fibvmnkxvhthqopwknfv.supabase.co',pattern=/^uf[ct]_[a-f0-9]{48}$/;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const toast=s=>W.toast?.(s);
 const sheet=html=>W.modal?.('<div class="sheet-grabber"></div>'+html);
 const button=(label,action,primary=false)=>'<button type="button" class="btn '+(primary?'primary ':'')+'full" style="margin-top:9px" onclick="'+action+'">'+label+'</button>';
 const tg=()=>W.Telegram?.WebApp;
 const raw=()=>typeof tg()?.initData==='string'?tg().initData:'';
 const project=()=>{try{return new URL(W.cloudConfig?.().url||W.UNVRSL_CLOUD?.url||'').origin===PROJECT}catch{return false}};
 const signed=()=>!!W.cloud?.user?.id&&!!W.cloud?.client&&project()&&!W.cloud?.offlineIdentity;
 const ready=()=>!!W.cloud?.ready&&!!W.cloud?.client&&project();
 let pending='',done='',presented='',busy=false,shareLink='',timer=null;
 function discover(){
  try{
   const search=new URLSearchParams(W.location.search||''),hash=new URLSearchParams((W.location.hash||'').replace(/^#/,'')),inner=new URLSearchParams(hash.get('tgWebAppData')||search.get('tgWebAppData')||'');
   const token=[new URLSearchParams(raw()).get('start_param'),tg()?.initDataUnsafe?.start_param,search.get('tgWebAppStartParam'),hash.get('tgWebAppStartParam'),inner.get('start_param')].find(x=>typeof x==='string'&&pattern.test(x));
   if(token&&token!==done&&token!==pending){pending=token;presented=''}
  }catch{}
  return pending;
 }
 const messages={auth_required:'Войди в подтверждённый аккаунт UNVRSL FIT.',trainer_access_required:'Приглашения доступны только тренеру.',owner_required:'Тренерский доступ выдаёт только владелец UNVRSL FIT.',invite_invalid:'Приглашение просрочено, отозвано или уже использовано.',own_invite:'Нельзя принять своё приглашение.',consent_required:'Подтверди условия приглашения.',invalid_telegram_proof:'Открой исходную ссылку в Telegram заново, чтобы подтвердить личность.',already_linked:'В этом аккаунте уже привязан другой Telegram.',link_conflict:'Этот Telegram уже связан с другим аккаунтом.',proof_used:'Подтверждение уже использовано. Открой приглашение заново.',already_accepted:'Приглашение уже было принято.',trainer_already_active:'У аккаунта уже есть тренерский доступ.',invite_not_revocable:'Эту ссылку уже нельзя отозвать.',invite_rate_limit:'Слишком много приглашений. Попробуй позже.',profile_required:'Профиль ещё не готов. Открой аккаунт повторно.'};
 async function call(action,data={}){
  if(!signed())throw Error(messages.auth_required);
  const r=await W.cloud.client.functions.invoke('unvrsl-telegram-invite',{body:{action,...data}});let b=r.data;
  if(r.error){try{b=await r.error.context?.json()}catch{}}
  if(r.error||!b||b.error){const code=b?.error||'invite_service_error';const e=Error(messages[code]||'Не удалось обработать приглашение. Проверь подключение.');e.code=code;throw e}
  return b;
 }
 function statusName(item){if(item.accepted_at)return 'Принято';if(item.revoked_at)return 'Отозвано';return Date.parse(item.expires_at)<=Date.now()?'Истекло':'Ожидает принятия'}
 function dateLabel(v){try{return new Date(v).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})}catch{return ''}}
 W.unvrslTelegramInviteSettingsHtml=function(){
  discover();
  const trainer=W.cloud?.profile?.role==='trainer'||String(W.cloud?.user?.email||'').toLowerCase()==='butafutsiy@mail.ru';
  if(!trainer&&!pending)return '';
  return '<div class="section">ПРИГЛАШЕНИЯ</div><div class="settings-card">'+(trainer?'<div class="setting"><div><b>Приглашения в Telegram</b><div class="muted small">Клиенты'+(String(W.cloud?.user?.email||'').toLowerCase()==='butafutsiy@mail.ru'?' и тренеры':'')+'</div></div><button class="btn tiny" onclick="unvrslTelegramInviteMenu()">Открыть</button></div>':'')+(pending?'<div class="setting"><div><b>Полученное приглашение</b><div class="muted small">Подтвердить привязку</div></div><button class="btn tiny" onclick="unvrslTelegramInviteOpen()">Открыть</button></div>':'')+'</div>';
 };
 W.unvrslTelegramInviteMenu=async function(source){
  if(!signed())return W.openCloudAccount?.();
  if(busy)return;
  busy=true;const actor=W.cloud.user.id;
  try{
   const r=await call('list');if(W.cloud?.user?.id!==actor)return;
   const ownerView=source==='owner'&&r.owner,items=Array.isArray(r.items)?r.items:[];
   const visible=ownerView?items.filter(item=>item.kind==='trainer'):items;
   const list=visible.length?visible.map(item=>{
    const state=statusName(item),safeId=String(item.id||'');
    const revoke=state==='Ожидает принятия'&&/^[a-f0-9-]{36}$/.test(safeId)?'<button class="btn tiny" onclick="unvrslTelegramInviteRevoke(\''+safeId+'\''+(ownerView?",'owner'":'')+')">Отозвать</button>':'';
    return '<div class="setting"><div style="min-width:0;overflow-wrap:anywhere"><b>'+esc(item.kind==='trainer'?'Тренер':'Клиент')+(item.accepted_name?' · '+esc(item.accepted_name):'')+'</b><div class="muted small">'+esc(state)+' · '+esc(dateLabel(item.created_at))+'</div></div>'+revoke+'</div>';
   }).join(''):'<div class="muted small" style="padding:12px">Приглашений пока нет.</div>';
   const actions=ownerView?button('Пригласить тренера',"unvrslTelegramInviteIssue('trainer','owner')",true):
    button('＋ Пригласить клиента',"unvrslTelegramInviteIssue('client')",true)+(r.owner?button('＋ Пригласить тренера',"unvrslTelegramInviteIssue('trainer')"):'');
   sheet('<h2>'+(ownerView?'Приглашения тренерам':'Приглашения')+'</h2><p class="muted small">Одноразовые ссылки на мини-приложение. Действуют 7 дней.</p>'+actions+'<div class="section">ИСТОРИЯ</div><div class="settings-card">'+list+'</div>'+button('Назад',ownerView?'unvrslOwnerDashboard()':'settingsSheet()'));
  }catch(e){toast(e.message)}finally{busy=false}
 };
 W.unvrslTelegramInviteIssue=async function(kind,source){
  if(!signed())return W.openCloudAccount?.();if(busy)return;
  if(kind!=='client'&&kind!=='trainer')return;
  busy=true;const actor=W.cloud.user.id;
  try{
   const r=await call('issue',{kind});if(W.cloud?.user?.id!==actor)return;
   if(!pattern.test(r.token)||r.kind!==kind)throw Error('Ссылка не получена.');
   shareLink=BOT+'?startapp='+r.token;
   sheet('<h2>'+(kind==='trainer'?'Пригласить тренера':'Пригласить клиента')+'</h2><p class="muted">'+(kind==='trainer'?'После входа и подтверждения приглашения человек получит отдельный тренерский аккаунт.':'После входа и подтверждения приглашения клиент появится в твоём списке «Клиенты».')+'</p><div class="card"><div class="muted small">Одноразовая ссылка · 7 дней</div><input id="tgInviteShareLink" readonly value="'+esc(shareLink)+'" style="box-sizing:border-box;width:100%;min-width:0;max-width:100%;margin-top:8px;font-size:13px" aria-label="Ссылка приглашения" onclick="this.select()"></div>'+button('Отправить в Telegram','unvrslTelegramInviteShare()',true)+button('Скопировать ссылку','unvrslTelegramInviteCopy()')+button('К приглашениям',source==='owner'?"unvrslTelegramInviteMenu('owner')":'unvrslTelegramInviteMenu()'));
  }catch(e){toast(e.message)}finally{busy=false}
 };
 W.unvrslTelegramInviteShare=function(){
  if(!shareLink)return;
  const url='https://t.me/share/url?url='+encodeURIComponent(shareLink);
  if(tg()?.openTelegramLink)tg().openTelegramLink(url);else W.location.href=url;
 };
 W.unvrslTelegramInviteCopy=async function(){
  if(!shareLink)return;
  try{if(W.navigator?.clipboard?.writeText){await W.navigator.clipboard.writeText(shareLink);toast('Ссылка скопирована');return}}catch{}
  const input=D.getElementById('tgInviteShareLink');try{input?.focus();input?.select();if(D.execCommand?.('copy'))return toast('Ссылка скопирована')}catch{}
  toast('Выдели и скопируй ссылку вручную.');
 };
 W.unvrslTelegramInviteRevoke=async function(id,source){
  if(!signed()||busy||!W.confirm('Отозвать неиспользованное приглашение?'))return;
  busy=true;try{await call('revoke',{id});toast('Приглашение отозвано')}catch(e){toast(e.message)}finally{busy=false}
  return W.unvrslTelegramInviteMenu(source);
 };
 W.unvrslTelegramInviteOpen=async function(){
  discover();if(!pending||busy||!ready())return;
  const token=pending,kind=token.startsWith('uft_')?'trainer':'client';
  if(!signed()){
   presented=token+':guest';
   sheet('<h2>'+(kind==='trainer'?'Тренерское приглашение':'Приглашение от тренера')+'</h2><p class="muted">Войди в свой аккаунт UNVRSL FIT или создай новый. После входа подтверди приглашение и связь с Telegram.</p>'+button('Войти','cloudAccountSheet()',true)+button('Создать аккаунт','cloudRegistrationSheet()')+button('Позже','closeModal()'));
   return;
  }
  busy=true;const actor=W.cloud.user.id;
  try{
   const r=await call('preview',{token});if(W.cloud?.user?.id!==actor||pending!==token)return;
   presented=token+':'+actor;
   if(r.accepted){done=token;pending='';toast('Приглашение уже принято');W.unvrslIntakeRefresh?.(true);return}
   const coach=r.kind==='trainer';
   sheet('<h2>'+(coach?'Активировать тренерский доступ':'Добавиться к тренеру')+'</h2><div class="card"><b>'+esc(r.issuer||'Тренер')+'</b><div class="muted small">'+(coach?'Приглашает в UNVRSL FIT в качестве тренера.':'Приглашает тебя в список своих клиентов.')+'</div></div><p class="muted">'+(coach?'У тебя будет собственный кабинет. Чужие клиенты и программы не добавляются.':'Тренер получит доступ к твоим тренировочным данным в рамках приложения. Другие имеющиеся связи не удаляются.')+'</p><label style="display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;margin:12px 0"><input type="checkbox" id="tgInviteConsent" style="width:20px;height:20px;flex:0 0 20px;margin-top:1px;accent-color:var(--accent)"><span>Подтверждаю приглашение и разрешаю привязку моего Telegram к этому аккаунту. <a href="./legal.html#telegram" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline">Условия Telegram</a> · <a href="./legal.html#privacy" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline">Политика данных</a>.</span></label>'+button(coach?'Активировать доступ':'Принять приглашение','unvrslTelegramInviteAccept()',true)+button('Позже','closeModal()'));
  }catch(e){
   presented=token+':'+actor;
   sheet('<h2>Приглашение</h2><p class="muted">'+esc(e.message)+'</p>'+button('Закрыть','closeModal()'));
  }finally{busy=false}
 };
 W.unvrslTelegramInviteAccept=async function(){
  if(!signed()||busy||!pending)return;
  if(D.getElementById('tgInviteConsent')?.checked!==true)return toast('Подтверди приглашение.');
  const token=pending,actor=W.cloud.user.id,proof=raw();
  if(!proof||new URLSearchParams(proof).get('start_param')!==token)return toast(messages.invalid_telegram_proof);
  busy=true;
  try{
   const r=await call('accept',{token,initData:proof,consent:true});if(W.cloud?.user?.id!==actor)return;
   if(!r.ok)throw Error('Приглашение не принято.');
   done=token;pending='';presented='';
   try{const p=await W.cloud.client.from('profiles').select('*').eq('id',actor).single();if(!p.error&&p.data&&W.cloud?.user?.id===actor)W.cloud.profile=p.data}catch{}
   W.cloudDeferProfile?.('telegram-invite');W.renderCloudAffordances?.();W.refreshTrainerNav?.();try{W.render?.()}catch{}
   sheet('<h2>'+(r.kind==='trainer'?'Тренерский доступ активирован':'Ты добавлен к тренеру')+'</h2><p class="muted">'+(r.kind==='trainer'?'Теперь у тебя собственный тренерский кабинет и персональные приглашения для клиентов.':'Тренер: '+esc(r.issuer||'Тренер')+'. Заполни анкету, чтобы он смог назначить программу.')+'</p><p class="muted small">Telegram привязан. Уведомления можно включить отдельно в настройках.</p>'+(r.kind==='client'?button('Заполнить анкету','unvrslIntakeRefresh(true)',true):button('Готово','closeModal()',true))+button('Настроить уведомления','unvrslTelegramSettings()'));
  W.dispatchEvent?.(new CustomEvent('unvrsl:telegram-invite-accepted'));
  }catch(e){toast(e.message)}finally{busy=false}
 };
 function prompt(){
  const token=discover();if(!token||!ready()||busy)return;
  const key=token+':'+(signed()?W.cloud.user.id:'guest');
  if(presented===key)return;
  // Do not interrupt the email confirmation, password setup, or active workout.
  const current=D.querySelector?.('#sheet h2')?.textContent||'';
  const visible=D.querySelector?.('#modal.show');
  if(visible&&/Пароль|Проверь почту|Вход подтверждён|Вход в UNVRSL FIT|Создание аккаунта|Вход по ссылке/i.test(current))return;
  W.unvrslTelegramInviteOpen();
 }
 function schedule(){if(timer)W.clearTimeout?.(timer);timer=W.setTimeout?.(prompt,1100)}
 discover();
 for(const event of ['unvrsl:cloud-ready','unvrsl:auth-changed','unvrsl:app-ready'])W.addEventListener?.(event,schedule);
 D.addEventListener?.('visibilitychange',()=>{if(!D.hidden)schedule()});
 let attempts=0;const watcher=W.setInterval?.(()=>{if(++attempts>30){W.clearInterval?.(watcher);return}prompt()},1500);
})(window,document);
