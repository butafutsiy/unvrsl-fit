'use strict';
(function(W,D){
 const q=new URLSearchParams(W.location.search),h=new URLSearchParams(W.location.hash.slice(1));
 const supplied=new URLSearchParams(h.get('tgWebAppData')||q.get('tgWebAppData')||'');
 const app=W.Telegram?.WebApp,proof=String(app?.initData||''),signed=new URLSearchParams(proof);
 const launch=signed.get('start_param')||[supplied.get('start_param'),q.get('tgWebAppStartParam'),h.get('tgWebAppStartParam')].find(x=>/^ufb_[a-f0-9]{32}$/.test(x||''));
 const get=id=>D.getElementById(id),status=get('bookingStatus'),list=get('bookingSlots'),week=get('bookingWeek'),reload=get('bookingReload');
 const fmt=d=>new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
 const add=(tag,txt,parent,cls)=>{let e=D.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e};
 let busy=false;
 function message(text,state=''){status.textContent=text;status.dataset.state=state}
 function clear(){list.replaceChildren()}
 function validSlot(s){return s&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(s.date)&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s.time)}
 async function request(action,slot){
  const c=W.UNVRSL_CLOUD;const r=await fetch(c.url+'/functions/v1/unvrsl-offline-progress-view',{method:'POST',headers:{'Content-Type':'application/json','apikey':c.anonKey},body:JSON.stringify({action,launch,initData:proof,...(slot||{})}),signal:AbortSignal.timeout(12000)});
  const b=await r.json();if(!r.ok)throw Error(b.error||'service_unavailable');return b;
 }
 function fallback(){clear();message('Открой ссылку тренера в Telegram. Для записи нужна подтверждённая привязка профиля.','error');
  if(/^ufb_[a-f0-9]{32}$/.test(launch||'')){const a=add('a','Открыть в Telegram',list,'ufb-booking-primary');a.href='https://t.me/unvrsl_fit_bot?startapp='+launch}
 }
 async function refresh(){
  if(busy)return;if(!proof||signed.get('start_param')!==launch||!/^ufb_[a-f0-9]{32}$/.test(launch||'')){fallback();return}
  busy=true;reload.hidden=true;message('Проверяем свободные окна…');clear();
  try{
   const r=await request('booking_read');week.textContent='Неделя с '+fmt(r.week);
   const slots=Array.isArray(r.slots)?r.slots.filter(validSlot):[];
   if(!r.canBook)message('Свободное время видно, но для записи попроси тренера привязать твой профиль к боту.','warning');
   else message(slots.length?'Выбери удобное время.':'Свободных окон больше нет.');
   let group=null,d=null;for(const s of slots){if(s.date!==d){d=s.date;group=add('section',null,list,'ufb-booking-day');add('h2',fmt(d),group);group=add('div',null,group,'ufb-booking-times')}
    const b=add('button',s.time,group,'ufb-booking-slot');b.type='button';b.disabled=!r.canBook;b.setAttribute('aria-label','Записаться '+fmt(s.date)+' в '+s.time);b.addEventListener('click',()=>book(s))}
  }catch(e){if(e.message==='invalid_telegram_proof')fallback();else message(e.message==='link_invalid'?'Ссылка устарела. Попроси новое расписание у тренера.':'Расписание недоступно. Проверь интернет и повтори.','error')}
  finally{busy=false;reload.hidden=false}
 }
 async function book(s){
  if(busy)return;
  if(!W.confirm('Записаться '+fmt(s.date)+' в '+s.time+'?'))return;
  busy=true;for(const b of list.querySelectorAll('button'))b.disabled=true;message('Подтверждаем запись…');
  try{
   const r=await request('booking_book',s);
   if(r.status==='booked'){clear();message('Ты записан(а): '+fmt(r.date)+' в '+r.time+'. Подтверждение придёт в бота, если уведомления включены.','success');reload.hidden=false;return}
   if(r.status==='profile_required'){fallback();return}
   message('Это время уже недоступно. Обновляем свободные окна.','warning');
  }catch(e){message(e.message==='invalid_telegram_proof'?'Сеанс Telegram истёк. Открой ссылку заново.':'Ответ не получен. Повторно выбери то же время: запись не продублируется.','error');for(const b of list.querySelectorAll('button'))b.disabled=false;return}
  finally{busy=false}
  await refresh();
 }
 reload.addEventListener('click',refresh);try{app?.ready?.();app?.expand?.()}catch(_){}refresh();
})(window,document);