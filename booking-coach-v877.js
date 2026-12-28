'use strict';
(function(W,D){
 const dayOffset=(d,n)=>{const a=new Date(d+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};
 const now=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
 const valid=s=>s&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(s.date)&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s.time);
 const label=d=>d.slice(8)+'.'+d.slice(5,7);
 const key=s=>s.date+' '+s.time,minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
 const sort=slots=>slots.slice().sort((a,b)=>key(a).localeCompare(key(b)));
 const inWeek=(s,w)=>valid(s)&&s.date>=w&&s.date<=dayOffset(w,6)&&s.time>='06:00'&&s.time<='23:00';
 const future=(s,at=Date.now())=>Date.parse(s.date+'T'+s.time+':00+08:00')>at;
 const paused=(c,d)=>!!(c?.pauseFrom?c.pauseFrom<=d:c?.paused);
 const overlap=(a,b)=>a.date===b.date&&Math.abs(minutes(a.time)-minutes(b.time))<60;
 // Match the server's actual journal guard, not a calendar ghost or visual status.
 function availability(payload,slot,at=Date.now()){
  const clients=new Map((payload?.clients||[]).map(c=>[c.id,c]));
  const busy=(payload?.sessions||[]).some(r=>r.date===slot.date&&r.status!=='cancelled'&&
   (r.status!=='planned'||!paused(clients.get(r.clientId),r.date))&&(!valid(r)||overlap(r,slot)));
  if(busy)return 'busy';
  return future(slot,at)?'open':'past';
 }
 function mount({root,cloud,week,doc,view,onSync}){
  const owner=cloud.user.id,viewKey=owner+'|'+week;
  if(view.key!==viewKey)Object.assign(view,{key:viewKey,slots:null,dirty:false,custom:[],showAll:false,loading:false,data:null});
  const generation=(view.generation||0)+1;view.generation=generation;view.loading=false;
  const live=()=>view.generation===generation&&root.isConnected&&W.cloud?.user?.id===owner;
  const el=(tag,txt,parent,cls)=>{let e=D.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e};
  const button=(txt,parent,fn,cls)=>{const b=el('button',txt,parent,cls);b.type='button';b.addEventListener('click',fn);return b};
  const panel=el('section',null,root,'ufb-week-panel');panel.setAttribute('aria-label','Выбор свободных окон недели');
  const status=el('p','Загружаем окна…',panel,'ufb-week-status');status.setAttribute('role','status');
  const range=el('div',null,panel,'journal786-scroll ufb-week-table-wrap');range.tabIndex=0;range.setAttribute('role','region');range.setAttribute('aria-label','Сетка свободных окон недели');
  const table=el('table',null,range,'journal-grid ufb-week-table'),thead=el('thead',null,table),head=el('tr',null,thead);el('th','Время',head).scope='col';
  const days=Array.from({length:7},(_,i)=>dayOffset(week,i)),dayNames=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  days.forEach((d,i)=>{const th=el('th',null,head,d===now()?'journal-selected-date':null);th.scope='col';const tag=el('div',null,th,'journal-day-link');el('small',dayNames[i],tag);el('strong',label(d),tag);if(d===now())th.setAttribute('aria-current','date')});
  const tbody=el('tbody',null,table);
  const tools=el('div',null,panel,'ufb-week-tools');
  const hours=button('Все часы',tools,()=>{view.showAll=!view.showAll;draw()},'ufb-hours-toggle');hours.setAttribute('aria-expanded',String(!!view.showAll));
  const custom=el('details',null,tools,'ufb-week-custom');el('summary','Другое время',custom);
  const customRow=el('div',null,custom,'ufb-week-custom-row'),input=el('input',null,customRow);Object.assign(input,{type:'time',value:'10:30',min:'06:00',max:'23:00'});input.setAttribute('aria-label','Добавить нестандартное время');
  button('Добавить строку',customRow,()=>{if(!valid({date:week,time:input.value})||input.value<'06:00'||input.value>'23:00')return;view.custom=[...new Set([...view.custom,input.value])];draw()});
  const actions=el('div',null,panel,'ufb-week-actions');
  const summary=el('small',null,tools,'ufb-week-count');
  const share=button('Поделиться в Telegram',actions,()=>publish(true),'btn primary ufb-booking-primary');
  const other=el('div',null,actions,'ufb-week-secondary');
  const save=button('Обновить публикацию',other,()=>publish(false));
  const clear=button('Закрыть запись',other,()=>{if(W.confirm('Закрыть все опубликованные окна этой недели? Существующие занятия останутся.'))publish(false,[])});
  const sync=button('Синхронизировать',other,()=>onSync?.());
  const pending=()=>Boolean(doc?.pendingCount||doc?.localError||W.UnvrslJournalLocal?.read(owner)?.queue?.length);
  const online=()=>!W.cloud?.offlineIdentity&&W.navigator?.onLine!==false;
  const fresh=()=>view.data&&view.data.revision===Number(doc.revision)&&!pending()&&online();
  const url=()=>view.data?.id?'https://t.me/unvrsl_fit_bot?startapp=ufb_'+view.data.id.replace(/-/g,''):'';
  const eligible=s=>inWeek(s,week)&&availability(doc.payload,s)==='open';
  function draw(){
   const scroll=range.scrollTop;tbody.replaceChildren();
   const picked=view.slots||[],published=view.data?.slots||[];
   const times=new Set(Array.from({length:view.showAll?18:14},(_,i)=>String(i+(view.showAll?6:8)).padStart(2,'0')+':00'));
   hours.textContent=view.showAll?'Обычные часы':'Все часы';hours.setAttribute('aria-expanded',String(!!view.showAll));
   for(const r of doc.payload?.sessions||[])if(inWeek(r,week))times.add(r.time);
   for(const r of [...picked,...published])if(inWeek(r,week))times.add(r.time);
   for(const t of view.custom||[])times.add(t);
   for(const time of [...times].sort()){
    const row=el('tr',null,tbody);const th=el('th',null,row);th.scope='row';el('span',time,th,'journal-time-button');
    for(const date of days){
     const slot={date,time},td=el('td',null,row,date===now()?'journal-today':null),avail=availability(doc.payload,slot);
     const selected=picked.some(x=>key(x)===key(slot)),conflict=picked.some(x=>key(x)!==key(slot)&&overlap(x,slot));
     const state=avail==='busy'?'busy':avail==='past'?'past':selected?'selected':conflict?'overlap':'open';
     const text=state==='busy'?'Занято':state==='selected'?'✓':state==='open'?'+':'—';
     const b=button(text,td,()=>{
      if(!fresh()||view.loading)return;
      if(selected)view.slots=picked.filter(x=>key(x)!==key(slot));
      else if(state==='open'&&picked.length<70)view.slots=sort([...picked,slot]);
      else return;
      view.dirty=true;draw();
     },'journal787-cell ufb-week-cell '+state);
     b.dataset.date=date;b.dataset.time=time;b.dataset.state=state;
     b.setAttribute('aria-label',label(date)+' '+time+' · '+({busy:'Занято',selected:'Выбрано для записи',open:'Добавить свободное окно',overlap:'Пересекается с выбранным окном',past:'Время прошло'}[state]));
     b.setAttribute('aria-pressed',String(selected));b.disabled=view.loading||!fresh()||!['open','selected'].includes(state)||(state==='open'&&picked.length>=70);
    }
   }
   range.scrollTop=scroll;
   const n=picked.length;summary.textContent=n?'Выбрано: '+n+(view.dirty?' · не опубликовано':' · опубликовано'):'Нажми «+», чтобы выбрать окно';
   share.disabled=view.loading||!fresh()||!n;save.disabled=view.loading||!fresh()||!view.dirty;
   save.hidden=!view.dirty;clear.hidden=!url();clear.disabled=view.loading||!fresh()||!published.length;
   sync.hidden=!!fresh();sync.disabled=view.loading||!online();
  }
  async function rpc(items,revision=null){const r=await cloud.client.rpc('unvrsl_booking_coach_v877',{p_week:week,p_slots:items,p_revision:revision});if(r.error)throw r.error;if(!r.data||r.data.week!==week||!Number.isInteger(r.data.revision))throw Error('response_invalid');return r.data}
  async function shareLink(){
   const link=url();if(!link)return;
   const text='Свободные окна на неделю '+label(week)+'–'+label(dayOffset(week,6))+' (Иркутск)\n'+sort(view.slots).map(s=>label(s.date)+' · '+s.time).join('\n')+'\nЗапись:';
   const target='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(text);
   if(W.Telegram?.WebApp?.initData){W.Telegram.WebApp.openTelegramLink(target);return}
   // Outside the mini-app offer a real anchor, preserving browser gesture restrictions.
   status.replaceChildren(D.createTextNode('Опубликовано. '));const a=el('a','Открыть Telegram',status);a.href=target;a.target='_blank';a.rel='noopener';
  }
  async function publish(toShare,items=view.slots||[]){
   if(view.loading||!fresh()||!live())return;
   if(items.some(s=>!eligible(s))){status.textContent='Одно из окон уже недоступно. Проверь сетку.';return}
   if(toShare&&!view.dirty&&url()){await shareLink();return}
   view.loading=true;draw();status.textContent='Проверяем расписание в Supabase…';
   try{const r=await rpc(items,view.data.revision);if(!live())return;view.data=r;view.slots=sort((r.slots||[]).filter(valid));view.dirty=false;status.textContent=view.slots.length?'':'Запись закрыта.';if(toShare&&view.slots.length)await shareLink()}
   catch(e){if(!live())return;status.textContent=String(e?.code)==='40001'?'Расписание изменилось. Синхронизируй журнал.':String(e?.message).includes('slot_unavailable')?'Одно из окон занято или уже прошло. Проверь расписание.':'Не удалось сохранить. Проверь интернет.';if(String(e?.code)==='40001'||String(e?.message).includes('slot_unavailable')){view.data=null;sync.hidden=false}}
   finally{if(live()){view.loading=false;draw()}}
  }
  async function refresh(){
   if(!online()||pending()||week<dayOffset(now(),-6)||dayOffset(week,6)<now()||week>dayOffset(now(),35)){status.textContent=!online()?'Для публикации нужен интернет.':pending()?'Сначала синхронизируй журнал.':'Выбери текущую или будущую неделю (до 5 недель).';view.data=null;draw();return}
   view.loading=true;draw();
   try{const r=await rpc(null);if(!live())return;view.data=r;
    if(r.revision!==Number(doc.revision)){status.textContent='Расписание обновилось. Синхронизируй журнал.';return}
    const remote=sort((r.slots||[]).filter(valid));
    if(!view.dirty)view.slots=remote;
    else{const before=(view.slots||[]).length;view.slots=sort((view.slots||[]).filter(eligible));if(before!==view.slots.length)status.textContent='Недоступные окна удалены из выбора.'}
    if(!status.textContent.includes('удалены'))status.textContent='';
   }catch(_){if(live()){view.data=null;status.textContent='Не удалось загрузить окна. Проверь интернет.'}}
   finally{if(live()){view.loading=false;draw()}}
  }
  draw();queueMicrotask(refresh);
 }
 W.UNVRSLBookingCoach={mount,availability};
})(window,document);
