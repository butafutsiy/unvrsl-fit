'use strict';
(function(W,D){
 const dayOffset=(d,n)=>{const a=new Date(d+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};
 const now=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
 const valid=s=>s&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(s.date)&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s.time);
 const label=d=>d.slice(8)+'.'+d.slice(5,7);
 const key=s=>s.date+' '+s.time,minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
 const sort=slots=>slots.slice().sort((a,b)=>key(a).localeCompare(key(b)));
 async function open({cloud,week,doc}){
  if(!cloud?.user?.id||!cloud.client||W.cloud?.offlineIdentity||W.navigator?.onLine===false)return W.toast?.('Для публикации свободных окон нужен интернет.');
  if(doc?.pendingCount||W.UnvrslJournalLocal?.read(cloud.user.id)?.queue?.length)return W.toast?.('Сначала синхронизируй журнал.');
  if(week<dayOffset(now(),-6)||dayOffset(week,6)<now())return W.toast?.('Выбери текущую или будущую неделю.');
  const owner=cloud.user.id,existing=D.querySelector('.ufb-booking-dialog');if(existing){existing.focus();return}
  const el=(tag,txt,parent,cls)=>{let e=D.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e};
  const dialog=el('dialog',null,D.body,'ufb-booking-dialog');dialog.setAttribute('aria-label','Свободные окна недели');
  let alive=true,loading=false,data=null,slots=[];
  const close=()=>{alive=false;try{dialog.close()}catch(_){}dialog.remove()};
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  const header=el('header',null,dialog,'ufb-booking-head');el('h2','Свободные окна',header);const button=(txt,parent,fn,cls)=>{const b=el('button',txt,parent,cls);b.type='button';b.addEventListener('click',fn);return b};
  button('Закрыть',header,close);
  el('p',label(week)+'–'+label(dayOffset(week,6))+' · Иркутск',dialog,'ufb-booking-status');
  el('p','Добавь только время, которое действительно хочешь предложить для записи. Длительность окна — 60 мин.',dialog,'ufb-booking-status');
  const status=el('p','Загружаем опубликованные окна…',dialog,'ufb-booking-status');status.setAttribute('role','status');
  const fields=el('div',null,dialog,'ufb-booking-fields'),field=(title,type,value,min,max)=>{const l=el('label',title,fields),i=el('input',null,l);Object.assign(i,{type,value,min:min||'',max:max||''});return i};
  const d=field('Дата','date',week<now()?now():week,week<now()?now():week,dayOffset(week,6)),t=field('Время','time','10:00','06:00','23:00');
  const add=button('Добавить',fields,()=>{
   const candidate={date:d.value,time:t.value};if(!valid(candidate)||candidate.date<week||candidate.date>dayOffset(week,6)||candidate.date<now()||candidate.time<'06:00'||candidate.time>'23:00'){status.textContent='Выбери дату недели и время с 06:00 до 23:00.';return}
   if(slots.some(s=>s.date===candidate.date&&Math.abs(minutes(s.time)-minutes(candidate.time))<60)){status.textContent='Окна не должны пересекаться.';return}
   slots=sort([...slots,candidate]);dirty=true;draw();
  });
  const list=el('ul',null,dialog,'ufb-booking-list'),actions=el('div',null,dialog,'ufb-booking-actions');
  let dirty=false;
  const save=button('Сохранить окна',actions,()=>publish(slots),'ufb-booking-primary');
  const copy=button('Скопировать ссылку',actions,()=>share(false));
  const send=button('Поделиться',actions,()=>share(true));
  const revoke=button('Закрыть запись',actions,()=>{if(W.confirm('Закрыть все свободные окна этой недели? Существующие занятия останутся.'))publish([])});
  const url=()=>data?.id?'https://t.me/unvrsl_fit_bot?startapp=ufb_'+data.id.replace(/-/g,''):'';
  function draw(){
   list.replaceChildren();if(!slots.length)el('li','Нет выбранных окон',list);
   for(const s of slots){const row=el('li',null,list);el('span',label(s.date)+' · '+s.time,row);const b=button('Убрать',row,()=>{slots=slots.filter(x=>key(x)!==key(s));dirty=true;draw()});b.disabled=loading}
   add.disabled=loading||!data;save.disabled=loading||!data||!dirty;copy.disabled=send.disabled=loading||dirty||!slots.length||!url();revoke.disabled=loading||!url()||!slots.length;
  }
  async function rpc(p_slots,revision=null){const r=await cloud.client.rpc('unvrsl_booking_coach_v877',{p_week:week,p_slots,p_revision:revision});if(r.error)throw r.error;if(!r.data||r.data.week!==week||!Number.isInteger(r.data.revision))throw Error('response_invalid');return r.data}
  async function publish(items){
   if(loading||!data||W.cloud?.user?.id!==owner)return;
   if(W.UnvrslJournalLocal?.read(owner)?.queue?.length){status.textContent='Сначала синхронизируй журнал.';return}
   loading=true;draw();status.textContent='Проверяем расписание в Supabase…';
   try{const r=await rpc(items,data.revision);if(!alive)return;data=r;slots=sort((data.slots||[]).filter(valid));dirty=false;status.textContent=slots.length?'Готово. Можно отправить ссылку.':'Запись закрыта.'}
   catch(e){if(!alive)return;status.textContent=String(e?.code)==='40001'?'Расписание изменилось. Нажми «Закрыть» и открой заново.':String(e?.message).includes('slot_unavailable')?'Одно из окон занято или уже прошло. Убери его и повтори.':'Не удалось сохранить. Проверь интернет.'}
   finally{loading=false;if(alive)draw()}
  }
  async function share(native){
   if(!url()||dirty||!slots.length)return;
   const content='Свободные окна на неделю '+label(week)+'–'+label(dayOffset(week,6))+' (Иркутск)\n'+sort(slots).map(s=>label(s.date)+' · '+s.time).join('\n')+'\nЗапись:';
   const link=url();try{
    if(native&&W.Telegram?.WebApp?.initData){W.Telegram.WebApp.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(content));return}
    if(native&&W.navigator.share){await W.navigator.share({title:'UNVRSL FIT · Свободные окна',text:content,url:link});return}
    await W.navigator.clipboard.writeText(link);status.textContent='Ссылка скопирована.';
   }catch(e){if(e?.name==='AbortError')return;status.replaceChildren(D.createTextNode('Скопируй ссылку: '));const a=el('a',link,status);a.href=link;a.target='_blank';a.rel='noopener'}
  }
  try{dialog.showModal()}catch(_){dialog.setAttribute('open','')}
  loading=true;draw();
  try{data=await rpc(null);if(!alive||W.cloud?.user?.id!==owner){close();return}slots=sort((data.slots||[]).filter(valid));status.textContent=slots.length?'Сохранённые свободные окна':'Добавь время, чтобы опубликовать расписание.'}
  catch(_){if(alive)status.textContent='Не удалось загрузить окна. Проверь интернет или доступ к обновлению.'}
  finally{loading=false;if(alive)draw()}
 }
 W.UNVRSLBookingCoach={open};
})(window,document);