'use strict';
(()=>{
const W=window,D=document,T='offline_journal_state_v786';
const arr=x=>Array.isArray(x)?x:[];
const sortableBalance=x=>x==null||String(x).trim()===''||!Number.isFinite(Number(x))?Infinity:Number(x);
const byBalance=(a,b)=>(sortableBalance(a.balance)-sortableBalance(b.balance))||a.name.localeCompare(b.name,'ru');
const fmt=(x=0)=>Number(x).toLocaleString('ru-RU')+' ₽';
const pausedAt=(c,d)=>!!(c?.pauseFrom?c.pauseFrom<=d:c?.paused);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
const offset=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const start=d=>offset(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7));
const pretty=d=>d.slice(8,10)+'.'+d.slice(5,7);
const fullDate=d=>pretty(d)+'.'+d.slice(0,4);
const actionable=row=>row?.status==='planned'&&!row.locked&&row.date<=today();
const editable=row=>row?.status==='planned'&&!row.locked&&row.date>=today();
const id=()=>crypto.randomUUID();
const J=W.UnvrslJournalLocal;
const status={'moved-away':'Перенос',paused:'На паузе',cancelled:'Отменено',done:'Проведено',skip:'Пропуск',planned:'Запланировано',unmarked:'Без отметки'};
const tabs=[['day','Дни'],['grid','Сетка'],['clients','Клиенты'],['payments','Оплаты'],['finance','Финансы'],['history','История'],['evening','Вечерняя сводка']];
const paths={
 day:'m3 6 1.5 1.5L7 5m3 1h11M3 12l1.5 1.5L7 11m3 1h11m-18 6 1.5 1.5L7 17m3 1h11',
 grid:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-2v4m8-4v4M3 10h18m-12 0v11m6-11v11M3 15.5h18',
 clients:'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.9M13.5 7.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17 4a3.5 3.5 0 0 1 0 7',
 payments:'M20 9V7a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V8m18 5h-5a2 2 0 0 0 0 4h5',
 finance:'M3 21h18M4 13h4v8H4zm6-9h4v17h-4zm6 5h4v12h-4z',
 history:'M3 11a9 9 0 1 1 2.5 7.3M3 5v6h6m3-4v5l3 2',
 evening:'M3 18h18M5 22h14M6 15a6 6 0 1 1 12 0M12 2v3M4 7l2 2m14-2-2 2',
 check:'m5 12 4 4L19 6',
 plus:'M12 5v14M5 12h14',
 minus:'M5 12h14',
 skip:'M6 6l12 12M18 6 6 18',
 dot:'M12 12h.01',
 previous:'m15 6-6 6 6 6',
 next:'m9 6 6 6-6 6'
};
function icon(key){
 const svg=D.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=D.createElementNS(svg.namespaceURI,'path');
 svg.classList.add('journal-icon');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('focusable','false');
 path.setAttribute('d',paths[key]);
 svg.append(path);
 return svg;
}

/* Forecast only: the current balance already includes confirmed attendance.
   Future unlocked planned sessions consume the balance in chronological order.
   No forecast changes balances, payments or the journal's confirmed totals. */
function renewalForecast(clients,sessions,now){
 const byClient=new Map();
 for(const r of arr(sessions)){
  if(!r?.clientId||!r.date)continue;
  if(!byClient.has(r.clientId))byClient.set(r.clientId,[]);
  byClient.get(r.clientId).push(r);
 }
 const result=[];
 for(const c of arr(clients)){
  if(!c||!c.id||pausedAt(c,now)||c.balance==null||c.balance==='')continue;
  const balance=Number(c.balance);
  if(!Number.isInteger(balance))continue;
  const entries=byClient.get(c.id)||[];
  const byTime=(a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||''));
  const scheduled=entries.filter(r=>r.status==='planned'&&!r.locked&&r.date>=now&&!pausedAt(c,r.date)).sort(byTime);
  const completedToday=entries.filter(r=>r.status==='done'&&r.date===now).sort(byTime);
  let target=null,reason='';
  if(balance<=0){
   if(completedToday.length){target=completedToday.at(-1);reason='ended'}
   else if(scheduled.length){target=scheduled[0];reason='next'}
   else reason='undated';
  }else if(scheduled.length>=balance){target=scheduled[balance-1];reason='last'}
  else if(balance<=2){reason='insufficient'}
  else continue;
  const price=Number(c.price);
  result.push({clientId:c.id,name:String(c.name||'Клиент'),balance,amount:Number.isFinite(price)&&price>0?price:null,
   block:c.block??null,date:target?.date||null,time:target?.time||null,reason});
 }
 return result.sort((a,b)=>(a.date||'9999-12-31').localeCompare(b.date||'9999-12-31')||
  String(a.time||'').localeCompare(String(b.time||''))||a.balance-b.balance||a.name.localeCompare(b.name,'ru'));
}

// Closed-day summaries already include imported sessions and payments. Only add later ledger entries.
function financeDays(payload,first,last){
 const valid=x=>x?.date>=first&&x.date<=last;
 const bag=new Map(), get=d=>{if(!bag.has(d))bag.set(d,{date:d,done:0,skips:0,rows:0,summary:null,accrued:null,received:null,advances:0});return bag.get(d)};
 for(const x of arr(payload.daySummaries).filter(valid)){
  const r=get(x.date);r.summary=x;r.done=Number(x.done)||0;r.skips=Number(x.skips)||0;
  if(x.accrued!=null)r.accrued=Math.round(Number(x.accrued)*100);
  if(x.received!=null)r.received=Math.round(Number(x.received)*100);
 }
 for(const x of arr(payload.sessions).filter(valid)){
  if(x.status==='cancelled')continue;
  const r=get(x.date);r.rows++;if(r.summary&&(x.locked||x.imported))continue;
  if(x.status==='done'){r.done++;if(x.accruedCents!=null)r.accrued=(r.accrued??0)+Number(x.accruedCents)}
  if(x.status==='skip')r.skips++;
 }
 for(const x of arr(payload.payments).filter(valid)){
  const r=get(x.date);if(r.summary&&x.imported)continue;
  const cents=Math.round(Number(x.amount||0)*100);r.received=(r.received??0)+cents;
  if(x.kind==='advance')r.advances+=cents;
 }
 return bag;
}
function lessonPriceCents(row,client){
 if(row?.status==='done'&&row.accruedCents!=null&&Number.isFinite(Number(row.accruedCents)))return Number(row.accruedCents);
 const count=Number(client?.block),amount=Number(client?.price);
 return Number.isFinite(count)&&count>0&&Number.isFinite(amount)&&amount>0?Math.round(amount*100/count):null;
}
function financeTotal(rows){
 const a=[...rows];
 const sum=k=>a.some(x=>x[k]!=null)?a.reduce((n,x)=>n+(x[k]??0),0):null;
 const done=sum('done')??0,accrued=sum('accrued');
 return {done,accrued,received:sum('received'),advances:sum('advances')??0,average:done&&accrued!=null?Math.round(accrued/done):null};
}

const views=new WeakMap();
// Derive the journal index once per received payload, not once per tab or slot.
function slotState(r,c,H,now){
 if(r.status!=='planned'||r.locked)return r.status;
 if(r.date>=now)return pausedAt(c,r.date)?'paused':r.status;
 const changes=H.filter(x=>x.clientId===r.clientId&&String(x.id||'').startsWith('pause:'))
  .sort((a,b)=>a.date.localeCompare(b.date));
 let paused=false,known=false;
 for(const x of changes){
  if(x.date>r.date)continue;
  if(String(x.change)==='true'){paused=(x.pauseFrom||x.date)<=r.date;known=true}
  else if(String(x.change)==='false'){paused=false;known=true}
 }
 if(!known&&c?.pauseFrom)paused=c.pauseFrom<=r.date;
 return paused?'paused':r.status;
}
function movedOrigin(r){
 const x=r?.scopeOrigin;
 return r?.scopeMode==='once'&&r.status!=='cancelled'&&x?.date&&x?.time&&(x.date!==r.date||x.time!==r.time)?x:null;
}
function journalModel(s,now){
 const p=s.doc.payload;
 if(s.model?.payload===p&&s.model.now===now)return s.model;
 const C=arr(p.clients),clients=new Map(C.map(c=>[c.id,c])),H=arr(p.history),sessions=arr(p.sessions).filter(a=>a.status!=='cancelled').map(r=>{const state=slotState(r,clients.get(r.clientId),H,now);return state===r.status?r:{...r,status:state}});
 const byDay=new Map(),bySlot=new Map(),ghostByDay=new Map(),ghostBySlot=new Map();
 for(const row of sessions){
  if(!byDay.has(row.date))byDay.set(row.date,[]);
  byDay.get(row.date).push(row);
  const key=row.date+'|'+row.time;
  if(!bySlot.has(key))bySlot.set(key,[]);
  bySlot.get(key).push(row);
  const original=movedOrigin(row);
  if(original){
   const ghost={...row,date:original.date,time:original.time,status:'moved-away',targetDate:row.date,targetTime:row.time};
   const gkey=ghost.date+'|'+ghost.time;
   if(!ghostByDay.has(ghost.date))ghostByDay.set(ghost.date,[]);
   if(!ghostBySlot.has(gkey))ghostBySlot.set(gkey,[]);
   ghostByDay.get(ghost.date).push(ghost);ghostBySlot.get(gkey).push(ghost);
  }
 }
 const moneyCache=new Map();
 const moneyDays=(first,last)=>{
  const key=first+'|'+last;
  if(!moneyCache.has(key)){
   if(moneyCache.size>=12)moneyCache.delete(moneyCache.keys().next().value);
   moneyCache.set(key,financeDays(p,first,last));
  }
  return moneyCache.get(key);
 };
 return s.model={payload:p,now,C,sessions,clients,byDay,bySlot,ghostByDay,ghostBySlot,moneyDays,pay:arr(p.payments),H:arr(p.history),renewals:renewalForecast(C,sessions,now)};
}
function hasView(root,owner){
 return views.get(root)?.owner===owner&&!!root.querySelector('.journal786');
}
// Keep the first visible visit at the same viewport offset across data refreshes.
function captureViewport(root){
 const scroll=D.scrollingElement||D.documentElement;
 const anchor=[...root.querySelectorAll('[data-journal-session]')].find(el=>{
  const rect=el.getBoundingClientRect();return rect.bottom>0&&rect.top<W.innerHeight;
 });
 const grid=root.querySelector('.journal786-scroll');
 return {top:scroll.scrollTop,left:scroll.scrollLeft,anchor:anchor?.dataset.journalSession,
  anchorTop:anchor?.getBoundingClientRect().top,gridLeft:grid?.scrollLeft,gridTop:grid?.scrollTop};
}
function restoreViewport(root,snapshot){
 if(!snapshot)return;
 const scroll=D.scrollingElement||D.documentElement;
 const grid=root.querySelector('.journal786-scroll');
 if(grid&&snapshot.gridLeft!=null){grid.scrollLeft=snapshot.gridLeft;grid.scrollTop=snapshot.gridTop}
 const anchor=snapshot.anchor&&[...root.querySelectorAll('[data-journal-session]')].find(el=>el.dataset.journalSession===snapshot.anchor);
 const target=anchor?scroll.scrollTop+anchor.getBoundingClientRect().top-snapshot.anchorTop:snapshot.top;
 scroll.scrollTop=Math.max(0,target);scroll.scrollLeft=snapshot.left;
}
function el(tag,txt,parent,css){const n=D.createElement(tag);if(txt!=null)n.textContent=txt;if(css)n.className=css;if(parent)parent.append(n);return n}
function button(parent,txt,fn,css='btn'){const b=el('button',txt,parent,css);b.type='button';b.addEventListener('click',fn);return b}
function iconButton(parent,key,label,fn,css='btn'){
 const b=button(parent,null,fn,css);
 b.append(icon(key));
 b.setAttribute('aria-label',label);
 return b;
}
function field(form,title,type,opts={}){const l=el('label',title,form),n=el(type==='select'?'select':'input',null,l);if(type!=='select')n.type=type;Object.assign(n,opts);return n}
async function loadRemote(cloud){
 if(!cloud?.user?.id||!cloud?.client)return null;
 const {data,error}=await cloud.client.from(T).select('trainer_id,revision,payload,updated_at').eq('trainer_id',cloud.user.id).maybeSingle();
 if(error&&['42P01','PGRST205','PGRST116'].includes(error.code))return null;if(error)throw error;
 return data?.trainer_id===cloud.user.id&&data.payload?data:null
}
async function load(cloud){
 const owner=cloud?.user?.id,cached=J?.read(owner);
 if(cached){J.sync(cloud,loadRemote);return J.view(J.read(owner)||cached)}
 const doc=await loadRemote(cloud);
 if(!doc||!J)return doc;
 try{return J.accept(owner,doc)}catch(_){return {...doc,cloudSyncState:'synced'}}
}
function syncPresentation(doc){
 const count=doc.pendingCount||0,state=doc.cloudSyncState||'unknown';
 return {
  label:doc.localError?'Нужна сверка с Supabase':count?(state==='checking'?'Отправка в Supabase · ':'Ожидает отправки в Supabase · ')+count+' в очереди':state==='synced'?'Синхронизировано с Supabase':state==='checking'?'Синхронизация с Supabase…':state==='unavailable'?'Supabase недоступен · офлайн-копия':'Проверка данных Supabase…',
  tone:doc.localError?'conflict':count?'pending':state,
  busy:state==='checking'&&!doc.localError
 };
}
function render({root,cloud,doc}){
 const owner=cloud.user.id;
 let s=views.get(root);
 if(!s||s.owner!==owner){s?.unsubscribe?.();const date=today();s={owner,tab:'grid',week:start(date),date,historyLegacy:false,filter:'all',payMode:'block'};views.set(root,s);
  s.unsubscribe=J?.subscribe(owner,next=>{
   if(views.get(root)!==s||W.cloud?.user?.id!==owner||!root.isConnected||s.pending)return;
   if(!s.form||s.form.type==='clientHistory'&&!s.form.dayPayment)render({root,cloud,doc:next});
   else{
    // Do not replace an open payment/schedule form when the connection state changes.
    const presentation=syncPresentation(next),label=root.querySelector('.journal-cloud-status'),btn=root.querySelector('.journal-cloud-sync');
    if(label){label.textContent=presentation.label;label.dataset.state=presentation.tone}
    if(btn)btn.disabled=presentation.busy;
   }
  });
 }
 if(s.pending)return;
 const mounted=hasView(root,owner);
 if(mounted&&s.doc&&Number(doc.revision)<Number(s.doc.revision))return;
 if(mounted&&s.doc&&Number(doc.revision)===Number(s.doc.revision)&&doc.localVersion===s.doc.localVersion&&doc.cloudSyncVersion===s.doc.cloudSyncVersion)return;
 s.doc=doc;
 function paint(preserveViewport=false){
  if(views.get(root)!==s||W.cloud?.user?.id!==owner||!root.isConnected)return;
  const viewport=preserveViewport?captureViewport(root):null;
  if(J&&(!s.form||s.form.type==='clientHistory'||s.form.type==='slot')){
   const cached=J.read(owner);
   if(cached&&cached.base.revision>=s.doc.revision){
    const latest=J.view(cached);
    if(cached.version>(s.doc.localVersion||0)||latest.cloudSyncVersion!==s.doc.cloudSyncVersion)s.doc=latest;
   }
  }
  const p=s.doc.payload,{C,sessions,pay,H,clients,byDay,bySlot,ghostByDay,ghostBySlot,moneyDays,renewals}=journalModel(s,today());
  const name=c=>clients.get(c)?.name||'Клиент';
  const date=s.date,days=Array.from({length:byDay.has(offset(s.week,6))||ghostByDay.has(offset(s.week,6))||date===offset(s.week,6)?7:6},(_,i)=>offset(s.week,i));
  const week=days.flatMap(d=>byDay.get(d)||[]),weekGhosts=days.flatMap(d=>ghostByDay.get(d)||[]);
  const info=(a,n)=>el('p',a,n,'muted');
  const section=el('section',null,null,'journal786'),head=el('header',null,section,'journal-header');
  el('h2','Журнал офлайн-клиентов',head);
  el('p',pretty(days[0])+'–'+fullDate(days.at(-1)),head,'journal-period');
  function setTab(k){s.tab=k;s.form=null;paint();root.querySelector('[data-journal-tab="'+k+'"]')?.focus({preventScroll:true})}
  const activeWeek=week.filter(x=>x.status!=='paused');
  const weekDone=week.filter(x=>x.status==='done').length,weekSkip=week.filter(x=>x.status==='skip').length;
  const weekLast=offset(s.week,6),monthBegin=date.slice(0,7)+'-01',monthNext=new Date(monthBegin+'T12:00:00Z');
  monthNext.setUTCMonth(monthNext.getUTCMonth()+1);
  const monthLast=offset(monthNext.toISOString().slice(0,10),-1);
  const topRows=[...moneyDays(monthBegin<s.week?monthBegin:s.week,monthLast>weekLast?monthLast:weekLast).values()];
  const weekCash=financeTotal(topRows.filter(r=>r.date>=s.week&&r.date<=weekLast));
  const dayCash=financeTotal(topRows.filter(r=>r.date===date));
  const monthCash=financeTotal(topRows.filter(r=>r.date>=monthBegin&&r.date<=monthLast));
  const forecast=(rows,actual)=>{
   const open=rows.filter(r=>r.status==='planned'&&!r.locked&&!pausedAt(clients.get(r.clientId),r.date));
   const amounts=open.map(r=>lessonPriceCents(r,clients.get(r.clientId))).filter(x=>x!=null);
   return {total:actual!=null||amounts.length?(actual??0)+amounts.reduce((n,x)=>n+x,0):null,pending:open.length,missing:open.length-amounts.length};
  };
  const dayForecast=forecast(week.filter(r=>r.date===date),dayCash.accrued),weekForecast=forecast(week,weekCash.accrued);
  const renewalRows=renewals.filter(x=>x.date>=s.week&&x.date<=weekLast);
  const dayRenewals=renewalRows.filter(x=>x.date===date);
  const metrics=el('section',null,section,'journal-finance-overview');
  metrics.setAttribute('aria-label','Финансовая сводка офлайн-журнала');if(!['day','grid'].includes(s.tab)||s.tab==='grid'&&s.bookingMode)metrics.hidden=true;
  const shortMoney=v=>v==null?'—':fmt(v/100);
  const active=C.filter(c=>!pausedAt(c,today()));
  const currentPasses=active.filter(c=>Number.isInteger(Number(c.balance))&&Number(c.balance)>0);
  const knownTariffs=currentPasses.filter(c=>Number.isFinite(Number(c.price))&&Number(c.price)>0);
  const cardHead=el('header',null,metrics,'journal-overview-head');
  el('strong','Сводка недели',cardHead);
  el('small',active.length+' активных клиентов',cardHead);
  const summaryBody=el('div',null,metrics,'journal-overview-content');
  summaryBody.id='journal-overview-expanded';
  summaryBody.hidden=!!s.summaryCollapsed;
  const summaryToggle=button(cardHead,s.summaryCollapsed?'Развернуть':'Свернуть',()=>{
   s.summaryCollapsed=!s.summaryCollapsed;summaryBody.hidden=s.summaryCollapsed;
   summaryToggle.textContent=s.summaryCollapsed?'Развернуть':'Свернуть';
   summaryToggle.setAttribute('aria-expanded',String(!s.summaryCollapsed));
  },'journal-summary-toggle');
  summaryToggle.setAttribute('aria-expanded',String(!s.summaryCollapsed));
  summaryToggle.setAttribute('aria-label','Развернуть или свернуть сводку недели');
  summaryToggle.setAttribute('aria-controls',summaryBody.id);
  const cards=el('div',null,summaryBody,'journal-hero-cards');
  const selectedLabel=date===today()?'Сегодня':'Выбранный день';
  const dayLabel=selectedLabel+' · '+pretty(date);
  for(const [label,value,detail,style] of [
   ['Действующие абонементы',currentPasses.length&&!knownTariffs.length?'—':fmt(knownTariffs.reduce((n,c)=>n+Number(c.price),0)),
    'Клиентов с остатком: '+currentPasses.length+(knownTariffs.length<currentPasses.length?' · Без тарифа: '+(currentPasses.length-knownTariffs.length):''),''],
   ['Начислено за неделю',shortMoney(weekCash.accrued),null,''],
   ['Получено оплат',shortMoney(weekCash.received),weekCash.advances?'В т. ч. авансы '+shortMoney(weekCash.advances):null,'received'],
   ['Проведено занятий',String(weekDone),null,'']
  ]){const tile=el('div',null,cards,'journal-hero-card '+style);el('small',label,tile);el('strong',value,tile);if(detail)el('span',detail,tile);}
  const periods=el('div',null,summaryBody,'journal-overview-periods');periods.setAttribute('aria-label','Итоги за день и месяц');
  for(const [label,amounts,cls] of [[dayLabel,dayCash,'day'],['За месяц',monthCash,'month']]){
   const line=el('div',null,periods,'journal-overview-period '+cls);
   const desc=el('div',null,line);el('strong',label,desc);if(amounts.received!=null)el('small','Получено '+shortMoney(amounts.received),desc);
   const numbers=el('div',null,line,'journal-overview-amount');el('strong',shortMoney(amounts.accrued),numbers).setAttribute('aria-label','Начислено '+shortMoney(amounts.accrued));el('small',amounts.average==null?'Начислено':shortMoney(amounts.average)+' / занятие',numbers);
  }
  const stat=el('div',null,summaryBody,'journal-overview-progress'),caption=el('div',null,stat,'journal787-plan-head');
  el('strong','Выполнение плана недели',caption);el('b',weekDone+' / '+activeWeek.length,caption);
  const bar=el('div',null,stat,'journal787-plan-bar');bar.setAttribute('aria-hidden','true');
  el('span',null,bar,'done').style.width=(activeWeek.length?100*weekDone/activeWeek.length:0)+'%';
  el('span',null,bar,'skip').style.width=(activeWeek.length?100*weekSkip/activeWeek.length:0)+'%';
  const legend=el('div',null,stat,'journal787-legend');
  el('span','Были '+weekDone,legend,'done');el('span','Пропустили '+weekSkip,legend,'skip');el('span','Без отметки '+(activeWeek.length-weekDone-weekSkip),legend,'planned');
  const expanded=el('details',null,summaryBody,'journal-overview-details');
  expanded.open=!!s.overviewExpanded;
  el('summary','Прогноз и долги',expanded);
  expanded.addEventListener('toggle',()=>{s.overviewExpanded=expanded.open});
  const outlook=el('div',null,expanded,'journal-outlook');
  const projection=(label,model,rr,past)=>{
   const row=el('div',null,outlook,'journal-outlook-row');
   const title=el('div',null,row);el('strong',label,title);
   if(model.pending)el('small',model.pending+' без отметки'+(model.missing?' · без тарифа '+model.missing:''),title);
   const vals=el('div',null,row,'journal-outlook-values');
   el('strong',shortMoney(model.total),vals);
   el('small',past?'':('Продления '+(rr.length?forecastAmount(rr):fmt(0))),vals);
  };
  projection('Прогноз на '+pretty(date),dayForecast,dayRenewals,date<today());
  projection('Прогноз на неделю',weekForecast,renewalRows,weekLast<today());
  const debt=el('div',null,outlook,'journal-outlook-row journal-outlook-debt');
  el('span','Долги по оплатам',debt);el('strong',fmt(C.reduce((sum,c)=>sum+Number(c.debt||0),0)),debt);
  const detail=button(outlook,'Финансы подробно',()=>{setTab('finance');root.querySelector('.journal786-body h3')?.scrollIntoView?.({block:'start'})},'btn journal-finance-detail');detail.prepend(icon('finance'));
  const nav=el('nav',null,section,'journal787-tiles');nav.setAttribute('aria-label','Разделы журнала');section.insertBefore(nav,metrics);
  for(const [k,l] of tabs){const b=button(nav,l,()=>setTab(k));b.prepend(icon(k));b.dataset.journalTab=k;b.setAttribute('aria-pressed',String(k===s.tab))}
  const errs=el('div',s.error||'',section,'journal-error');errs.setAttribute('role','status');
  const body=el('div',null,section,'journal786-body');
  if(J){
   const syncBar=el('div',null,section,'journal-sync-bar');section.insertBefore(syncBar,body);
   const presentation=syncPresentation(s.doc);
   const syncLabel=el('span',presentation.label,syncBar,'journal-cloud-status');
   syncLabel.dataset.state=presentation.tone;
   syncLabel.setAttribute('role','status');
   const syncButton=button(syncBar,'Синхр.',()=>J.sync(cloud,loadRemote,true),'btn journal-cloud-sync');
   syncButton.title='Синхронизировать журнал с Supabase';
   syncButton.disabled=presentation.busy;
   if(J.read(owner)?.queue.some(q=>q.event.scope==='future'))el('p','Постоянные изменения применятся ко всем будущим неделям после отправки.',syncBar);
   if(s.doc.localError){
    el('p',s.doc.localError,syncBar,'journal-error');
    const pending=J.read(owner)?.queue[0], e=pending?.event;
    const c=e&&clients.get(e.clientId||arr(p.sessions).find(r=>r.id===e.sessionId)?.clientId);
    if(e)el('p',(c?.name||'Клиент')+' · '+({undo_balance:'Возврат ручного списания',undo_visit:'Возврат занятия',record_visit:'Посещение из календаря',attendance:'Посещение',pause:'Пауза',balance:'Остаток',reconcile:'Сверка',payment:'Оплата',advance:'Аванс',schedule:'Запись',move:'Перенос',remove:'Отмена'}[e.type]||e.type)+(e.amount!=null?' · '+fmt(e.amount):''),syncBar);
    if(e&&c){try{const expected=JSON.parse(pending.expected||'{}');el('p','До операции: '+(expected.balance??'—')+' зан. · Сейчас в облаке: '+(c.balance??'—')+' зан.'+(expected.row?' · '+(expected.row.date||'')+' '+(expected.row.time||''):''),syncBar)}catch(_){}}
    button(syncBar,'Применить после сверки',()=>{if(W.confirm('Подтверждаешь применение этой операции к текущим данным сервера?'))try{J.review(owner,'reapply');J.sync(cloud,loadRemote)}catch(e){W.alert?.(e.message)}});
    button(syncBar,'Отменить ожидающую',()=>{if(W.confirm('Удалить только эту неотправленную операцию?')){J.review(owner,'discard');J.sync(cloud,loadRemote)}});
   }
  }
  function formStart(title){const f=el('form',null,body,'journal-edit-form');const h=el('div',null,f,'journal-edit-head');el('h3',title,h);button(h,'Отмена',()=>{s.form=s.form?.returnHistory||null;paint()},'btn journal-edit-cancel');return f}
  function choose(f,selected='',inactive=false,excluded=[]){const select=field(f,'Клиент','select',{required:true});el('option','Выбери клиента',select).value='';for(const c of C){const o=el('option',c.name,select);o.value=c.id;o.disabled=(!inactive&&pausedAt(c,today()))||excluded.includes(c.id)}select.value=selected;return select}
  function submit(f,txt,action){const b=el('button',txt,f,'btn primary');b.type='submit';f.addEventListener('submit',e=>{e.preventDefault();action()})}
  function scopePicker(f){
   const select=field(f,'Область изменения','select');
   el('option','Только на эту неделю',select).value='once';
   if(p.repeatWeek?.enabled===true)el('option','С этой недели и далее',select).value='future';
   const hint=info('Разовое изменение не затронет постоянное расписание.',f);
   select.onchange=()=>{hint.textContent=select.value==='future'?'Обновит будущие повторяющиеся записи этого клиента. Ручные исключения и проведённые занятия сохранятся.':'Разовое изменение не затронет постоянное расписание.'};
   return select;
  }
  function scopedQuestion(action,c,scope){return action+' '+c+'? '+(scope==='future'?'С этой недели и далее; только будущие повторяющиеся записи.':'Только это занятие; шаблон сохранится.')+' Списания не изменятся.'}
  async function openProfile(c){
   if(!c||s.pending)return;
   if(c.profileId){if(typeof W.offlineClientDetail==='function')W.offlineClientDetail(c.profileId);else W.toast?.('Профили ещё загружаются');return}
   const form={type:'profile',clientId:c.id,loading:true,existing:[]};s.form=form;paint();
   try{const r=await cloud.client.from('offline_clients').select('id,display_name').eq('trainer_id',owner).is('archived_at',null).order('display_name');if(r.error)throw r.error;if(s.form!==form||W.cloud?.user?.id!==owner)return;const used=new Set(C.map(x=>x.profileId).filter(Boolean));form.existing=arr(r.data).filter(x=>!used.has(x.id))}catch(_){form.error='Не удалось загрузить список существующих профилей.'}finally{if(s.form===form&&W.cloud?.user?.id===owner){form.loading=false;paint()}}
  }
  function profileActions(parent,c,share=false){if(!c)return;button(parent,c.profileId?'Профиль':'Создать профиль',()=>openProfile(c));if(c.profileId&&share)button(parent,'Поделиться',()=>{if(typeof W.offlineProgressShareV321==='function')W.offlineProgressShareV321(c.profileId);else W.toast?.('Профили ещё загружаются')})}
  async function commit(event,question){
   if(s.pending||!W.confirm(question)||W.cloud?.user?.id!==owner)return;
   s.error='';
   if(J?.supported.has(event.type)){
    if(['schedule','move','remove'].includes(event.type)){
     const clientKey=event.clientId||arr(p.sessions).find(r=>r.id===event.sessionId)?.clientId;
     const waiting=J.read(owner)?.queue.some(q=>q.event.scope==='future'&&(q.event.clientId||arr(p.sessions).find(r=>r.id===q.event.sessionId)?.clientId)===clientKey);
     if(waiting){s.error='Сначала синхронизируй изменение постоянного расписания этого клиента.';paint(true);return}
    }
    try{
     s.pending=true;try{s.doc=J.enqueue(owner,s.doc,event)}finally{s.pending=false};if(s.form?.type==='clientHistory'){s.form.visitSelection=null;delete s.form.visitTime;s.form.dayPayment=false}else if(s.form?.returnHistory){s.form=s.form.returnHistory}else s.form=['schedule','move','remove'].includes(event.type)&&s.form?.type==='slot'?s.form:null;
     if(['payment','advance'].includes(event.type))s.paymentNotice={id:event.id,amount:event.amount,clientName:name(event.clientId)};
     paint(true);
     const result=await J.sync(cloud,loadRemote);
     if(W.cloud?.user?.id===owner){
      const base=J.read(owner)?.base?.payload;
      const confirmed=base&&J.applied(base,event);
      W.toast?.(confirmed?'Сохранено в Supabase':result?.localError?'Нужна сверка с Supabase':'Ожидает отправки в Supabase');
     }
    }catch(e){s.error=e.message||'Не удалось сохранить на устройстве';paint(true)}
    return;
   }
   if(W.cloud?.offlineIdentity||W.navigator?.onLine===false){s.error='Для этой операции нужно подключение к облаку.';paint(true);return}
   if(s.doc.pendingCount){s.error='Сначала синхронизируй ожидающие операции.';paint(true);return}
   s.pending=true;let openProfileId=null;const rev=s.doc.revision;for(const b of section.querySelectorAll('button,input,select'))b.disabled=true;
   try{
    const {data,error}=await cloud.client.rpc('offline_journal_action_v786',{p_revision:rev,p_event:event});
    if(error)throw error;
    const row=(Array.isArray(data)?data[0]:data)||await loadRemote(cloud);
    if(!row||row.trainer_id!==owner)throw Error('Не удалось проверить результат');
    if(['payment','advance'].includes(event.type)){
     if(!arr(row.payload?.payments).some(x=>x.id===event.id))throw Error('Оплата не найдена в журнале');
     s.paymentNotice=(event.type==='advance'?'Аванс внесён':'Оплата внесена')+' · '+fmt(event.amount)+' · '+name(event.clientId);
    }
    if(event.type==='repeat_week'){
     if(row.payload?.repeatWeek?.enabled!==true||row.payload.repeatWeek.source!==event.week)throw Error('Шаблон не сохранён');
     s.date=row.payload.repeatWeek.first;s.week=start(s.date);s.gridScroll=s.gridScrollTop=0;
    }
    if(event.type==='repeat_time'){
     if(row.payload?.repeatRolloverTime!==event.time)throw Error('Время не сохранено');
     W.toast?.('Время обновления сохранено · '+event.time);
    }
    if(event.type==='stop_repeat_week'&&row.payload?.repeatWeek?.enabled!==false)throw Error('Не удалось выключить повтор');
    if(event.type==='pause'){const c=arr(row.payload?.clients).find(x=>x.id===event.clientId);if(event.paused?event.pauseFrom?c?.pauseFrom!==event.pauseFrom:!pausedAt(c,today()):!!c?.pauseFrom||!!c?.paused)throw Error('Статус паузы не сохранён')}
    if(event.type==='profile'){openProfileId=arr(row.payload?.clients).find(x=>x.id===event.clientId)?.profileId;if(!openProfileId)throw Error('Профиль не найден после сохранения')}
    s.doc=row;if(J)try{s.doc=J.accept(owner,row)}catch(_){};s.form=['schedule','move','remove'].includes(event.type)&&s.form?.type==='slot'?s.form:null;
   }catch(e){try{const fresh=await loadRemote(cloud);if(fresh)s.doc=J?J.accept(owner,fresh):fresh}catch(_){}
    s.error=event.type==='profile'&&/Профиль|Журнал изменился/.test(String(e?.message||''))?String(e.message):'Не удалось подтвердить операцию. Проверь журнал перед повтором.';s.form=null;
   }finally{s.pending=false;paint(event.type!=='repeat_week');if(openProfileId){W.toast?.('Профиль связан с журналом');W.offlineClientDetail?.(openProfileId)}}
  }
  const rate=(c,row)=>{const cents=lessonPriceCents(row,c);return cents==null?'—':fmt(cents/100)};
  function openSlot(date,time){
   const grid=section.querySelector('.journal786-scroll');
   if(grid){s.gridScroll=grid.scrollLeft;s.gridScrollTop=grid.scrollTop}
   s.form={type:'slot',date,time};paint();
   root.querySelector('.journal787-slot-editor h3')?.focus();
  }
  const moveTo=r=>'→ '+(r.date===r.targetDate?'':pretty(r.targetDate)+' ')+r.targetTime;
  const moveFrom=r=>{const x=movedOrigin(r);return x?'С '+(x.date===r.date?'':pretty(x.date)+' ')+x.time:''};
  function visitGhost(row,parent,compact=false){
   const n=el('div',null,parent,compact?'journal786-slot journal-moved-ghost':'journal787-visit journal-moved-ghost');
   if(!compact)n.append(icon('next'));
   const main=el('div',null,n,compact?'':'journal787-visit-main');
   el('strong',row.displayName||name(row.clientId),main);
   el('small',compact?moveTo(row):'Перенос '+moveTo(row),main);
   n.title=(row.displayName||name(row.clientId))+' · Постоянное время · '+fullDate(row.date)+' '+row.time+' · Разово '+moveTo(row)+' · без списания';
   return n;
  }
  function visit(row,parent){
   const b=el('span',null,parent,'journal786-slot '+row.status);
   b.append(icon(row.status==='done'?'check':row.status==='skip'?'skip':'dot'));
   const fullName=row.displayName||name(row.clientId);
   const parts=String(fullName).trim().split(/\s+/);
   const rest=parts.slice(1).map(part=>part.replace(/^[^\p{L}\p{N}]+/u,'')).filter(Boolean);
   const shortName=rest.length?parts[0]+' '+rest.map(part=>part[0]+'.').join(''):fullName;
   b.title=fullName;
   el('strong',fullName,b,'journal-slot-full');
   el('strong',shortName,b,'journal-slot-compact');
   const tariff=rate(clients.get(row.clientId),row);
   const p=el('small',row.status==='paused'?'Пауза':tariff,b,'journal-slot-rate');p.title=row.status==='paused'?'На паузе · без списания':tariff==='—'?'Тариф не задан':tariff+' за занятие';
   b.title=fullName+' · '+p.title;
   if(movedOrigin(row)){el('small',moveFrom(row),b,'journal-moved-origin');b.title+=' · '+moveFrom(row)}
  }
  function attendanceEvent(row,state){return row.lastReversal?{type:'record_visit',id:id(),clientId:row.clientId,sessionId:row.id,date:row.date,time:row.time,status:state}:{type:'attendance',sessionId:row.id,status:state}}
  function canUndo(row){
   if(row.status!=='done'||row.pending||row.locked||row.imported||!row.recordedAt||row.accruedCents==null||arr(p.daySummaries).some(x=>x.date===row.date&&x.closed))return false;
   const visitId=row.recordVisitId?'record_visit:'+row.recordVisitId:'attendance:'+row.id,idx=H.findIndex(x=>x.id===visitId);
   return idx>=0&&!H.slice(idx+1).some(x=>x.clientId===row.clientId&&String(x.id||'').startsWith('reconcile:'));
  }
  function undoVisit(row){commit({type:'undo_visit',id:id(),sessionId:row.id},'Отменить списание '+name(row.clientId)+' за '+fullDate(row.date)+' '+row.time+'? Вернётся ровно одно занятие и отменится начисление за него. Полученная оплата не меняется.')}
  function balanceAfter(row){
   if(row.balanceAfter!=null&&Number.isInteger(Number(row.balanceAfter)))return Number(row.balanceAfter);
   const visitId=row.recordVisitId?'record_visit:'+row.recordVisitId:'attendance:'+row.id;
   const legacy=H.find(x=>x.id===visitId)?.details?.match(/ · остаток (-?\d+)(?:$| ·)/);
   return legacy?Number(legacy[1]):null;
  }
  function visitDay(row,parent){
   const c=clients.get(row.clientId),can=actionable(row)&&!pausedAt(c,row.date);
   const box=el('div',null,parent,'journal787-visit '+row.status);box.dataset.journalSession=String(row.id);
   if(can)iconButton(box,'check','Отметить посещение: '+(c?.name||'клиент'),()=>commit(attendanceEvent(row,'done'),'Подтвердить посещение и списать одно занятие?'),'journal787-round');
   else el('span',null,box,'journal787-round').append(icon(row.status==='done'?'check':row.status==='skip'?'skip':'dot'));
   const main=el('div',null,box,'journal787-visit-main');
   el('strong',row.displayName||name(row.clientId),main);
   const meta=el('div',null,main,'journal-visit-meta');
   el('small',rate(c,row)+' / занятие',meta,'journal-visit-tariff');
   const side=el('div',null,box,'journal-visit-balance');
   const balance=c?.balance,balanceKnown=balance!=null&&balance!==''&&Number.isFinite(Number(balance));
   el('strong',balanceKnown?String(balance):'—',side,balanceKnown?(Number(balance)<0?'negative':Number(balance)<=2?'low':''):'');
   el('small','Остаток сейчас',side);
   const detail=row.status==='paused'?'На паузе · не списано':row.status==='done'?(row.pending?'Списано локально · ожидает отправки':row.recordedAt?'Занятие списано':'Проведено · время списания неизвестно'):row.status==='skip'?'Пропуск · не списано':row.date>today()?'Запланировано':'Без отметки';
   el('small',detail,meta,'journal-visit-status');
   if(movedOrigin(row))el('small','Разовый перенос · '+moveFrom(row),meta,'journal-moved-origin');
   const actions=el('div',null,box,'journal787-visit-actions');profileActions(actions,c);
   if(canUndo(row))button(actions,'Отменить списание',()=>undoVisit(row),'btn journal-undo-visit');
   if(can){
    button(actions,'Пропустил',()=>commit(attendanceEvent(row,'skip'),'Отметить пропуск без списания?'));
    button(actions,'Оплата',()=>{s.tab='payments';openPayment(c)});
   }
  }
  function paymentForm(parent=body,inline=false,dayContext=null){
   const title=dayContext?null:el('h3',inline?'Добавить оплату':'Оплаты и остатки',parent);
   if(inline&&title){title.tabIndex=-1;title.className='journal-quick-payment-title'}
   const f=el('form',null,parent,'journal787-payment'),client=choose(f,s.payClient||'',true);
   if(dayContext){f.classList.add('journal-day-payment-form');client.value=dayContext.clientId;client.disabled=true;client.closest('label').hidden=true}
   if(inline&&!dayContext)button(f,'Закрыть форму',()=>{s.form=null;paint()});
   client.onchange=()=>{s.payClient=client.value;if(inline&&s.payMode!=='advance')s.payMode=Number(clients.get(client.value)?.debt)>0?'topup':'block';paint()};
   const c=clients.get(client.value);
   if(c&&dayContext){const tile=el('div',null,f,'journal-day-payment-balances');for(const [label,value,cls] of [['Долг',c.debt,'debt'],['Аванс',c.advanceBalance||0,'advance']]){const cell=el('div',null,tile,cls);el('small',label,cell);el('strong',fmt(value),cell)}}else if(c){const tile=el('div',null,f,'journal787-payment-tile');el('small','Текущий остаток',tile);el('strong',(c.balance??'—')+' зан.',tile);el('small',fmt(c.price)+' / '+(c.block??'—')+' зан. · Долг '+fmt(c.debt),tile);el('small','Аванс: '+fmt(c.advanceBalance||0),tile)}
   const seg=el('div',null,f,'journal787-segments');
   for(const [k,l] of [['block','Абонемент'],['topup','Доплата'],['advance','Аванс'],...(!dayContext?[['reconcile','Сверка']]:[]) ] ){const n=button(seg,l,()=>{s.payMode=k;paint()});n.setAttribute('aria-pressed',String(s.payMode===k))}
   if(!c){info('Выбери клиента, чтобы записать операцию.',f);return}
   const key=id();
   if(s.payMode==='reconcile'){
    const n=field(f,'Подтверждённый остаток','number',{required:true,step:'1',value:String(c.balance??0)});
    submit(f,'Подтвердить сверку',()=>commit({type:'reconcile',id:key,clientId:c.id,balance:Number(n.value)},'Зафиксировать остаток '+n.value+' для '+c.name+'?'));return;
   }
   const blockFields=dayContext&&s.payMode==='block'?el('div',null,f,'journal-day-fields journal-day-block-fields'):f;
   const n=s.payMode==='block'?field(blockFields,dayContext?'Занятий':'Занятий в новом блоке','number',{required:true,min:'1',step:'1',value:c.block||''}):null;
   const price=n?field(blockFields,dayContext?'Цена блока, ₽':'Полная цена блока, ₽','number',{required:true,min:'1',step:'1',value:c.price||''}):null;
   const deposit=s.payMode==='advance',advanceBalance=Number(c.advanceBalance)||0;
   const credit=!deposit&&advanceBalance>0?field(f,'Зачесть из аванса, ₽','number',{min:'0',max:String(advanceBalance),step:'1',value:'0'}):null;
   const amountRow=dayContext?el('div',null,f,'journal-day-amount-row'):f;
   const a=field(amountRow,'Получено, ₽','number',{required:!credit,min:credit?'0':'1',step:'1'}),d=field(f,'Дата','date',{required:true,value:dayContext?.date||today()});
   if(dayContext){d.readOnly=true;d.closest('label').hidden=true}
   if(deposit)info('Аванс поступит в кассу, но не изменит долг или число занятий. Его можно зачесть при следующей оплате.',f);
   if(s.payMode==='topup'&&!credit&&Number(c.debt)>0)a.max=String(c.debt);
   if(inline&&!deposit&&(price||Number(c.debt)>0))button(amountRow,'Внести всю сумму',()=>{a.value=String(Math.max(0,Number(price?price.value:c.debt)-Number(credit?.value||0)));a.dispatchEvent(new Event('input',{bubbles:true}));a.focus()});
   if(price||credit){
    const hint=info('',f),update=()=>{hint.textContent='Остаток к доплате: '+fmt(Math.max(0,Number(c.debt||0)+Number(price?.value||0)-Number(a.value)-Number(credit?.value||0)))};
    a.oninput=update;if(price)price.oninput=update;if(credit)credit.oninput=update;update();
   }
   submit(f,deposit?'Записать аванс':'Записать оплату',()=>{
    const event={type:deposit?'advance':'payment',id:key,clientId:c.id,date:d.value,amount:Number(a.value),addedSessions:n?Number(n.value):0};
    if(price)event.blockPrice=Number(price.value);if(credit)event.advanceUsed=Number(credit.value||0);
    if(!deposit&&(event.amount+(event.advanceUsed||0))<1){a.setCustomValidity('Укажи поступление или сумму из аванса');a.reportValidity();a.setCustomValidity('');return}
    const applied=event.advanceUsed?' и зачесть '+fmt(event.advanceUsed)+' из аванса':'';
    commit(event,(deposit?'Записать аванс ':'Записать ')+fmt(event.amount)+applied+' для '+c.name+(dayContext?' · '+fullDate(dayContext.date):'')+'?');
   });
  }

  function openPayment(c,mode){
   s.payClient=c?.id||'';s.payMode=mode||(Number(c?.debt)>0?'topup':'block');s.paymentNotice='';
   s.form={type:'billingPayment'};paint();
   root.querySelector('.journal-quick-payment-title')?.focus();
  }
  function forecastTotal(rows){return rows.reduce((total,x)=>total+(x.amount??0),0)}
  function forecastAmount(rows){return rows.length&&rows.every(x=>x.amount==null)?'Тариф не задан':fmt(forecastTotal(rows))+(rows.some(x=>x.amount==null)?' + тариф не задан':'')}
  function renderBilling(parent){
   const now=today(),billing=el('section',null,parent,'journal-evening-billing journal-billing');
   const head=el('div',null,billing,'journal-billing-heading');
   el('h3','Ближайшие оплаты',head);
   const buttons=el('div',null,head,'journal-billing-actions');
   const add=button(buttons,'Оплата',()=>openPayment(),'btn journal-evening-payment');add.prepend(icon('plus'));add.setAttribute('aria-label','Добавить оплату');
   const adv=button(buttons,'Аванс',()=>openPayment(null,'advance'),'btn journal-evening-payment');adv.prepend(icon('plus'));adv.setAttribute('aria-label','Добавить аванс');
   const dueToday=renewals.filter(x=>x.date===now),later=renewals.filter(x=>x.date&&x.date>now),undated=renewals.filter(x=>!x.date);
   const debts=C.filter(c=>Number(c.debt)>0).sort((a,b)=>Number(b.debt)-Number(a.debt)||a.name.localeCompare(b.name,'ru'));
   const total=el('div',null,billing,'journal-billing-total');
   el('small','Ожидается сегодня · продления',total);
   el('strong',dueToday.length?forecastAmount(dueToday):fmt(0),total);
   el('small',dueToday.length?dueToday.length+' к продлению':'Сегодня продлений нет',total);
   info('Прогноз по остаткам и расписанию. Оплата учитывается только после подтверждения.',billing);
   if(s.paymentNotice){
    const notice=s.paymentNotice,confirmed=typeof notice==='string'||arr(J?.read(owner)?.base?.payload?.payments).some(x=>x.id===notice.id);
    const pending=typeof notice==='object'&&J?.read(owner)?.queue.some(q=>q.event.id===notice.id);
    if(confirmed||pending){
     const label=typeof notice==='string'?notice:(confirmed?'Сохранено в Supabase':'Ожидает отправки в Supabase')+' · '+fmt(notice.amount)+' · '+notice.clientName;
     el('p',label,billing,'journal-payment-notice'+(confirmed?'':' pending')).setAttribute('role','status');
    }
   }
   if(s.form?.type==='billingPayment')paymentForm(billing,true);
   const description=x=>{
    if(x.reason==='last')return 'Последнее занятие блока';
    if(x.reason==='ended')return 'Блок закончился сегодня';
    if(x.reason==='next')return 'Нужен новый блок к занятию';
    if(x.reason==='undated')return 'Блок закончился · нет записи';
    return 'Мало занятий · дата пока неизвестна';
   };
   function renewalGroup(label,rows){
    if(!rows.length)return;
    const group=el('div',null,billing,'journal-billing-group');
    const labelRow=el('div',null,group,'journal-billing-group-heading');
    el('strong',label,labelRow);el('small',forecastAmount(rows),labelRow);
    const list=el('ul',null,group,'journal-evening-list journal-billing-list');
    for(const x of [...rows].sort(byBalance)){
     const c=clients.get(x.clientId);
     if(!c)continue;
     const row=el('li',null,list),details=el('div',null,row,'journal-billing-copy');
     el('strong',x.name,details);
     const when=x.date?(x.date===now?'Сегодня':pretty(x.date))+(x.time?' · '+x.time:'')+' · ':'';
     el('small',when+'Остаток '+x.balance+' зан.',details);
     el('small',description(x),details);
     const side=el('div',null,row,'journal-billing-side');
     el('strong',x.amount==null?'Нет тарифа':fmt(x.amount),side);
     if(x.block)el('small',x.block+' зан.',side);
     const b=button(side,'Абонемент',()=>openPayment(c,'block'));b.setAttribute('aria-label','Записать абонемент: '+x.name);
    }
   }
   renewalGroup('Сегодня',dueToday);
   renewalGroup('Ближайшие даты',later);
   renewalGroup('Без даты',undated);
   if(debts.length){
    const group=el('div',null,billing,'journal-billing-group');
    const labelRow=el('div',null,group,'journal-billing-group-heading');
    el('strong','Долги и доплаты',labelRow);el('small',fmt(debts.reduce((a,c)=>a+Number(c.debt),0)),labelRow);
    const list=el('ul',null,group,'journal-evening-list journal-billing-list');
    for(const c of debts){
     const row=el('li',null,list),details=el('div',null,row,'journal-billing-copy');
     el('strong',c.name,details);el('small','Долг '+fmt(c.debt)+(pausedAt(c,today())?' · пауза':''),details,'skip');
     const b=button(row,'Доплата',()=>openPayment(c,'topup'));b.setAttribute('aria-label','Записать доплату: '+c.name);
    }
   }
   if(!renewals.length&&!debts.length)info('Нет долгов и ближайших продлений.',billing);
  }

  if(s.form?.type==='profile'){
   const c=clients.get(s.form.clientId),f=formStart('Профиль · '+(c?.name||'Клиент'));
   if(!c){info('Клиент не найден.',f);return}
   if(s.form.loading){info('Проверяю существующие профили…',f)}else{
    const existing=s.form.existing||[],pick=field(f,'Профиль','select');el('option','Создать новый',pick).value='';
    for(const x of existing){const o=el('option','Привязать: '+x.display_name,pick);o.value=x.id}
    const n=field(f,'Имя в личном кабинете','text',{required:true,maxLength:120,value:c.name});
    pick.onchange=()=>{n.disabled=!!pick.value;n.required=!pick.value};
    info('Создание профиля не списывает занятия и не меняет оплаты. Ссылку можно выдать позже.',f);
    if(s.form.error)info(s.form.error,f);
    submit(f,'Сохранить профиль',()=>commit({type:'profile',clientId:c.id,displayName:n.value.trim(),profileId:pick.value||null},pick.value?'Связать выбранный профиль с '+c.name+'?':'Создать личный профиль для '+c.name+'?'));
   }
  }else if(s.form?.type==='clientHistory'){
   const c=clients.get(s.form.clientId),mode=s.form.mode||'month',isMonth=mode==='month';
   const first=isMonth?(s.form.month||today().slice(0,7)+'-01'):(s.form.week||start(today()));
   const shiftMonth=(d,n)=>{const x=new Date(d.slice(0,7)+'-01T12:00:00Z');x.setUTCMonth(x.getUTCMonth()+n);return x.toISOString().slice(0,10)};
   const last=isMonth?offset(shiftMonth(first,1),-1):offset(first,6);
   const clearDay=()=>{s.form.day=null;s.form.dayPayment=false;s.form.visitSelection=null;delete s.form.visitTime};
   const panel=el('article',null,body,'journal-client-history');
   const profileHead=el('div',null,panel,'journal-client-history-head');
   button(profileHead,'‹ Все клиенты',()=>{s.form=null;paint()},'btn journal-history-back');
   el('h3',c?.name||'Клиент',profileHead);
   const clientPayments=pay.filter(x=>x.clientId===c?.id&&Number(x.amount)>0&&x.date);
   const confirmedIds=new Set(arr(J?.read(owner)?.base?.payload?.payments).map(x=>x.id));
   const confirmedPayment=x=>!x.pending||confirmedIds.has(x.id);
   const cashPayments=clientPayments.filter(confirmedPayment);
   const paymentTotal=list=>list.reduce((sum,x)=>sum+Number(x.amount),0);
   let overview;
   if(c){
    overview=el('section',null,panel,'journal-client-pass');
    const header=el('div',null,overview,'journal-client-pass-header');el('strong','Абонемент',header);
    el('small',pausedAt(c,today())?'На паузе':'Активный журнал',header);
    const purchases=pay.filter(x=>x.clientId===c.id&&Number(x.addedSessions)>0).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.recordedAt||'').localeCompare(String(a.recordedAt||'')));
    const latest=purchases[0],grid=el('div',null,overview,'journal-client-pass-metrics');
    for(const [label,value] of [['Занятий в блоке',c.block??'—'],['Остаток',c.balance??'—'],['Стоимость',Number(c.price)>0?fmt(c.price):'—']]){
     const mini=el('div',null,grid);el('small',label,mini);el('strong',String(value),mini);
    }
    const lastCash=[...cashPayments].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.recordedAt||'').localeCompare(String(a.recordedAt||'')))[0];
    if(lastCash){const received=el('div',null,overview,'journal-client-last-payment');el('span','Последняя оплата · '+fullDate(lastCash.date),received);el('strong',fmt(lastCash.amount),received)}
    const renewal=renewals.find(x=>x.clientId===c.id);el('small',latest?'Последний абонемент: '+fullDate(latest.date):'Дата покупки не записана',overview);
    if(latest){
     const completed=arr(p.sessions).filter(r=>r.clientId===c.id&&r.status==='done');
     const after=completed.filter(r=>latest.recordedAt&&r.recordedAt?Date.parse(r.recordedAt)>=Date.parse(latest.recordedAt):r.date>latest.date);
     const ambiguous=completed.filter(r=>r.date===latest.date&&(!latest.recordedAt||!r.recordedAt));
     el('small','Проведено после покупки по журналу: '+after.length+(ambiguous.length?' · в день покупки ещё '+ambiguous.length+' (порядок неизвестен)':''),overview);
     if(latest.balanceAfter!=null)el('small','Остаток после покупки: '+latest.balanceAfter,overview);
    }
    el('small',renewal?.date?'Ожидаемое продление: '+fullDate(renewal.date)+(renewal.time?' · '+renewal.time:''):'Дата продления не рассчитана',overview);
    const details=el('details',null,overview);el('summary','История абонементов · '+purchases.length,details);
    for(const x of purchases){const line=el('div',null,details,'journal-client-pass-purchase');el('strong',fullDate(x.date)+' · '+x.addedSessions+' зан.',line);el('small','Стоимость '+fmt(x.blockPrice||x.amount)+' · Получено '+fmt(x.amount)+(x.balanceAfter!=null?' · Остаток '+x.balanceAfter:''),line)}
    if(!purchases.length)info('Подтверждённых покупок в журнале нет.',details);
   }
   const modes=el('div',null,panel,'journal787-segments journal-history-modes');
   for(const [k,l] of [['month','Месяц'],['week','Неделя']]){
    const b=button(modes,l,()=>{const anchor=s.form.day||(mode==='month'&&first===today().slice(0,7)+'-01'?today():first);s.form.mode=k;if(k==='month')s.form.month=anchor.slice(0,7)+'-01';else s.form.week=start(anchor);clearDay();paint()});b.setAttribute('aria-pressed',String(mode===k));
   }
   const controls=el('div',null,panel,'journal-history-week');
   const change=n=>{if(isMonth)s.form.month=shiftMonth(first,n);else s.form.week=offset(first,n*7);clearDay();paint()};
   iconButton(controls,'previous',isMonth?'Предыдущий месяц клиента':'Предыдущая неделя клиента',()=>change(-1));
   el('strong',isMonth?new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(first+'T12:00Z')):pretty(first)+'–'+fullDate(last),controls);
   iconButton(controls,'next',isMonth?'Следующий месяц клиента':'Следующая неделя клиента',()=>change(1));
   const weekTools=el('div',null,panel,'journal-calendar-tools');
   button(weekTools,isMonth?'Текущий месяц':'Текущая неделя',()=>{if(isMonth)s.form.month=today().slice(0,7)+'-01';else s.form.week=start(today());clearDay();paint()});
   const calendarPick=el('label',null,weekTools,'journal-calendar-pick');calendarPick.append(icon('grid'));el('span',isMonth?'Выбрать месяц':'Выбрать неделю',calendarPick);
   const pick=el('input',null,calendarPick);pick.type='date';pick.value=first;pick.setAttribute('aria-label',isMonth?'Выбрать дату месяца клиента':'Выбрать дату недели клиента');pick.onchange=()=>{if(pick.value){if(isMonth)s.form.month=pick.value.slice(0,7)+'-01';else s.form.week=start(pick.value);clearDay();paint()}};
   const rows=arr(p.sessions).filter(r=>r.clientId===c?.id&&r.date>=first&&r.date<=last).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time).localeCompare(String(b.time)));
   const movedGhosts=daysForHistory=>daysForHistory.flatMap(d=>(ghostByDay.get(d)||[]).filter(r=>r.clientId===c?.id));
   const totalDays=Math.round((Date.parse(last)-Date.parse(first))/86400000)+1,historyDays=Array.from({length:totalDays},(_,i)=>offset(first,i)),oldVisits=movedGhosts(historyDays);
   const calendar=el('div',null,panel,'journal-week-calendar'+(isMonth?' journal-month-calendar':''));calendar.setAttribute('role','group');calendar.setAttribute('aria-label','Календарь занятий клиента');
   const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],dayNames=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
   if(isMonth){weekdays.forEach(x=>el('small',x,calendar,'journal-month-weekday'));const leading=(new Date(first+'T12:00Z').getUTCDay()+6)%7;for(let i=0;i<leading;i++)el('span',null,calendar,'journal-month-blank')}
   for(const d of historyDays){
    const i=(new Date(d+'T12:00Z').getUTCDay()+6)%7,entries=rows.filter(r=>r.date===d),states=[...entries.map(r=>slotState(r,c,H,today())),...oldVisits.filter(r=>r.date===d).map(()=> 'moved-away')];
    const b=button(calendar,null,()=>{const selected=s.form.day===d;clearDay();s.form.day=selected?null:d;paint(true);if(!selected){const detail=root.querySelector('.journal-calendar-day-panel');detail?.focus({preventScroll:true});detail?.querySelector('.journal-calendar-day-head')?.scrollIntoView?.({block:'start',behavior:'smooth'})}},'journal-calendar-day');
    const unique=[...new Set(states)],daily=clientPayments.filter(x=>x.date===d),paid=daily.filter(confirmedPayment),pending=daily.filter(x=>!confirmedPayment(x));
    b.dataset.state=unique.length===1?unique[0]:unique.length?'mixed':'empty';b.dataset.calendarDate=d;
    b.setAttribute('aria-pressed',String(s.form.day===d));b.setAttribute('aria-label',dayNames[i]+' '+fullDate(d)+' · '+(unique.map(x=>status[x]||'Без отметки').join(', ')||'Нет занятий')+(paid.length?' · Оплата '+fmt(paymentTotal(paid)):'')+(pending.length?' · Оплата ожидает синхронизации '+fmt(paymentTotal(pending)):''));
    if(d===today())b.setAttribute('aria-current','date');
    if(!isMonth)el('small',weekdays[i],b);el('strong',d.slice(8),b);
    const dots=el('span',null,b,'journal-calendar-dots');
    for(const state of unique)el('i',null,dots,state);
    if(!unique.length&&!daily.length)el('i',null,dots,'empty');
    if(paid.length||pending.length){const mark=el('span','₽',dots,'journal-calendar-payment'+(paid.length?'':' pending'));mark.setAttribute('aria-hidden','true');b.append(mark);if(paid.length&&pending.length)mark.classList.add('has-pending')}
   }
   const dayPanel=s.form.day?el('section',null,panel,'journal-calendar-day-panel'):null;
   if(dayPanel){dayPanel.tabIndex=-1;dayPanel.setAttribute('aria-label','Действия за выбранный день');const head=el('div',null,dayPanel,'journal-calendar-day-head'),copy=el('div',null,head,'journal-day-heading');el('h4',new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(s.form.day+'T12:00Z')),copy);const balance=el('small',null,copy,'journal-day-balance');el('span','Остаток',balance);el('strong',(c?.balance??'—')+' зан.',balance);const close=iconButton(head,'skip',isMonth?'Показать весь месяц':'Показать всю неделю',()=>{const d=s.form.day;clearDay();paint(true);root.querySelector('[data-calendar-date="'+d+'"]')?.focus({preventScroll:true})},'btn journal-day-close');close.title='Закрыть день';}
   const legend=el('div',null,panel,'journal-calendar-legend');legend.setAttribute('aria-label','Статусы календаря');if(dayPanel)panel.insertBefore(legend,dayPanel);
   for(const k of ['done','skip','planned','cancelled','paused','moved-away']){const item=el('span',null,legend,'journal-legend-item');el('i',null,item,k);el('small',status[k],item)}
   const payLegend=el('span',null,legend,'journal-legend-item');el('span','₽',payLegend,'journal-calendar-payment');el('small','Оплата',payLegend);
   const periodCash=clientPayments.filter(x=>x.date>=first&&x.date<=last);
   if(periodCash.some(x=>!confirmedPayment(x))){const item=el('span',null,legend,'journal-legend-pending');el('span','₽',item,'journal-calendar-payment pending');el('small','Ожидает синхронизации',item)}
   const done=rows.filter(r=>r.status==='done').length,skip=rows.filter(r=>r.status==='skip').length;
   const totals=el('div',null,panel,'journal-client-calendar-totals');
   for(const [label,value,cls] of [['Проведено',done,'done'],['Пропущено',skip,'skip'],['Получено',fmt(paymentTotal(periodCash.filter(confirmedPayment))),'paid']]){const item=el('div',null,totals,cls);el('small',label,item);el('strong',String(value),item)}
   const detailHost=dayPanel||panel;
   if(dayPanel&&c){
    const target=s.form.day,closed=arr(p.daySummaries).some(x=>x.date===target&&x.closed),archived=target<p.weekStart;
    if(target<=today()&&!archived&&!closed){const tabs=el('div',null,dayPanel,'journal787-segments journal-day-actions');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Действия за день');
     for(const [payMode,label] of [[false,'Занятия'],[true,'Внести оплату']]){const b=button(tabs,label,()=>{if(!!s.form.dayPayment===payMode)return;s.form.dayPayment=payMode;if(payMode){s.payClient=c.id;s.payMode=Number(c.debt)>0?'topup':'block'}paint(true)});b.setAttribute('aria-pressed',String(!!s.form.dayPayment===payMode));b.dataset.action=payMode?'payment':'visit';b.prepend(icon(payMode?'payments':'check'))}
     if(s.form.dayPayment)paymentForm(dayPanel,true,{clientId:c.id,date:target});
    }else if(target<=today())info('Закрытый или архивный день · только история.',dayPanel);
    if(target>today()&&!pausedAt(c,target)){const f=el('form',null,dayPanel,'journal-history-mark-form journal-day-schedule');el('h4','Добавить занятие',f);const t=field(f,'Время','time',{required:true}),key=id();submit(f,'Запланировать',()=>commit({type:'schedule',id:key,clientId:c.id,date:target,time:t.value,scope:'once'},scopedQuestion('Добавить занятие',c.name,'once')))}
    else if(target>today())info('Клиент на паузе на выбранную дату.',dayPanel);
   }
   let dayCashCard=null;
   const relevantCash=periodCash.filter(x=>!s.form.day||x.date===s.form.day).sort((a,b)=>b.date.localeCompare(a.date));
   if(relevantCash.length){const card=el('section',null,detailHost,'journal-client-calendar-payments');if(dayPanel)dayCashCard=card;el('h4',s.form.day?'Полученные оплаты':'Оплаты за период',card);for(const x of relevantCash){const row=el('div',null,card,'journal-client-calendar-payment-row');const mark=el('span','₽',row,'journal-calendar-payment'+(confirmedPayment(x)?'':' pending'));mark.setAttribute('aria-hidden','true');const label=el('div',null,row);el('strong',fullDate(x.date)+' · '+(x.kind==='advance'?'Аванс':'Оплата'),label);if(!confirmedPayment(x))el('small','Ожидает синхронизации',label);el('strong',fmt(x.amount),row)}}
   if(overview)panel.append(overview);
   if(s.form.day&&s.form.day<=today()&&c&&!s.form.dayPayment){
    const target=s.form.day,closed=arr(p.daySummaries).some(x=>x.date===target&&x.closed),paused=slotState({clientId:c.id,date:target,status:'planned'},c,H,today())==='paused';
    if(target>=p.weekStart&&!closed&&paused)info('На эту дату клиент на паузе · списание недоступно.',detailHost);
    else if(target>=p.weekStart&&!closed){
     const f=el('form',null,detailHost,'journal-history-mark-form');const fields=el('div',null,f,'journal-day-fields');
     const possible=rows.filter(r=>r.date===target&&(actionable(r)&&slotState(r,c,H,today())==='planned'||r.status==='cancelled'&&r.lastReversal&&r.manualVisit&&!r.locked));
     const pickVisit=field(fields,'Запись','select');for(const r of possible)el('option',r.time+(r.status==='cancelled'?' · Возврат':' · План'),pickVisit).value=r.id;
     el('option',possible.length?'Дополнительное занятие':'Новое занятие',pickVisit).value='';
     const selected=possible.find(r=>r.id===s.form.visitSelection)||(s.form.visitSelection===''?null:possible[0]);
     pickVisit.value=selected?.id||'';
     const time=field(fields,'Время','time',{required:true,value:s.form.visitTime!==undefined?s.form.visitTime:selected?.time||''});
     pickVisit.onchange=()=>{s.form.visitSelection=pickVisit.value;s.form.visitTime=possible.find(r=>r.id===pickVisit.value)?.time||'';time.value=s.form.visitTime};
     time.oninput=()=>{s.form.visitTime=time.value;s.form.visitSelection=pickVisit.value};
     const key=id();
     const sendVisit=state=>{if(!f.reportValidity())return;const existing=pickVisit.value||null;
      commit({type:'record_visit',id:key,clientId:c.id,...(existing?{sessionId:existing}:{}),date:target,time:time.value,status:state},
       (state==='done'?'Списать одно занятие':'Отметить пропуск без списания')+' · '+c.name+' · '+fullDate(target)+' в '+time.value+(existing?'?':' (новая запись)?'))};
     const actions=el('div',null,f,'journal-history-mark-actions');
     const submitVisit=el('button','Списать занятие',actions,'btn primary journal-day-done');submitVisit.prepend(icon('check'));submitVisit.type='submit';f.addEventListener('submit',e=>{e.preventDefault();sendVisit('done')});
     button(actions,'Пропуск',()=>sendVisit('skip'),'btn journal-day-skip').prepend(icon('skip'));
     if(!possible.length&&rows.some(r=>r.date===target&&r.status==='done'))info('Уже проведённое занятие повторно не списывается. Новая запись — только для другого фактического времени.',f);
    }
   }
   const shown=[...rows,...oldVisits].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));const visible=s.form.day?shown.filter(r=>r.date===s.form.day):shown;
   if(!visible.length)info(s.form.day?'В этот день занятий нет.':(isMonth?'В этом месяце занятий нет.':'На этой неделе занятий нет.'),detailHost);
   if(dayPanel&&visible.length)el('h4','Занятия за день',detailHost,'journal-day-section-title');
   const l=el('ul',null,detailHost,'journal-ledger');if(!visible.length)l.hidden=true;
   for(const r of visible){
    const row=el('li',null,l),who=el('div',null,row,'journal-ledger-content');
    const state=slotState(r,c,H,today());
    const visitHead=dayPanel?el('div',null,who,'journal-day-visit-head'):who;el('strong',dayPanel?r.time:fullDate(r.date)+' · '+r.time,visitHead);
    el('small',status[state]||'Без отметки',visitHead,state+(dayPanel?' journal-day-status':''));
    if(state==='moved-away'){el('small','Постоянное время · разово '+moveTo(r)+' · без списания',who,'journal-moved-origin');continue}
    if(movedOrigin(r))el('small','Разовый перенос · '+moveFrom(r),who,'journal-moved-origin');
    let note=state==='done'?(r.recordedAt&&Number.isFinite(Date.parse(r.recordedAt))?'Списание '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Irkutsk',dateStyle:'short',timeStyle:'short'}).format(new Date(r.recordedAt)):'Проведено · точное время списания не записано'):state==='skip'||state==='cancelled'||state==='paused'?'Без списания':'Не списано';
    if(state==='skip'&&r.recordedAt&&Number.isFinite(Date.parse(r.recordedAt)))note+=' · отметка '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Irkutsk',dateStyle:'short',timeStyle:'short'}).format(new Date(r.recordedAt));
    if(r.pending)note+=' · ожидает отправки';
    el('small',note,who);
    if(state==='done'){const remaining=balanceAfter(r);el('small',remaining==null?'Остаток после списания не записан':'Остаток после списания: '+remaining,who)}
    if(r.lastReversal){const ts=r.lastReversal.undoneAt;el('small','Списание отменено'+(ts&&Number.isFinite(Date.parse(ts))?' '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Irkutsk',dateStyle:'short',timeStyle:'short'}).format(new Date(ts)):'')+' · возвращено 1 занятие',who,'journal-reversed-status')}
    if(canUndo(r))button(who,'Отменить списание',()=>undoVisit(r),'btn journal-undo-visit');
    if(s.form.day&&editable(r)&&state==='planned'){const actions=el('div',null,who,'journal-day-row-actions');for(const [type,label] of [['move','Перенести'],['remove','Отменить запись']])button(actions,label,()=>{s.form={type,row:r,returnHistory:s.form};paint()},'btn journal-day-'+type).prepend(icon(type==='move'?'next':'skip'))}
   }
   if(dayCashCard)detailHost.append(dayCashCard);
   let operationsHost=detailHost;
   if(!dayPanel)el('h4','Операции с абонементом',detailHost);
   const inPeriod=x=>s.form.day?x.date===s.form.day:x.date>=first&&x.date<=last;
   const ops=H.filter(x=>x.clientId===c?.id&&inPeriod(x)&&/^(balance|reconcile|pause|undo_visit|undo_balance):/.test(x.id||''));
   const otherPayments=pay.filter(x=>x.clientId===c?.id&&inPeriod(x)&&!(Number(x.amount)>0));
   if(dayPanel&&(ops.length||otherPayments.length)){operationsHost=el('details',null,dayPanel,'journal-day-operations');el('summary','Операции с абонементом · '+(ops.length+otherPayments.length),operationsHost);operationsHost.open=ops.some(x=>String(x.id||'').startsWith('balance:')&&x.change==='-1')}
   for(const x of ops){
    const line=el('div',null,operationsHost,'journal-client-operation');el('p',fullDate(x.date)+' · '+x.title+' · '+(x.details||''),line);
    if(String(x.id||'').startsWith('balance:')&&x.change==='-1'){
     const idx=H.findIndex(h=>h.id===x.id),restored=H.some(h=>String(h.id||'').startsWith('undo_balance:')&&h.historyId===x.id);
     if(restored)el('small','Занятие возвращено',line,'journal-reversed-status');
     else if(!H.slice(idx+1).some(h=>h.clientId===c?.id&&String(h.id||'').startsWith('reconcile:')))button(line,'Вернуть занятие',()=>commit({type:'undo_balance',id:id(),clientId:c.id,historyId:x.id},'Вернуть ровно одно занятие за ручное списание '+fullDate(x.date)+'? Оплаты не изменятся.'),'btn journal-undo-visit');
    }
   }
   for(const x of otherPayments)el('p',fullDate(x.date)+' · '+(Number(x.advanceUsed)>0?'Зачёт аванса '+fmt(x.advanceUsed):'Операция без поступления денег'),operationsHost);
   if(!dayPanel&&!ops.length&&!otherPayments.length&&!relevantCash.length)info('Нет отдельных операций с абонементом.',detailHost);
  }else if(s.form?.type==='pauseDate'){
   const c=clients.get(s.form.clientId);
   if(!c){s.form=null;paint();return}
   const f=formStart('Пауза · '+c.name),dateField=field(f,'Дата начала','date',{required:true,min:today(),max:offset(today(),365),value:c.pauseFrom&&c.pauseFrom>=today()?c.pauseFrom:today()}),key=id();
   info('До выбранного числа клиент активен. С этой даты занятия не считаются пропущенными и не списываются. Оплаты и остаток сохранятся.',f);
   submit(f,'Сохранить паузу',()=>{if(!dateField.value||dateField.value<today())return;commit({type:'pause',id:key,clientId:c.id,paused:true,pauseFrom:dateField.value},'Поставить '+c.name+' на паузу с '+fullDate(dateField.value)+'?')});
  }else if(s.form?.type==='attendance'){
   const r=s.form.row;
   if(!actionable(sessions.find(x=>x.id===r.id))){s.form=null;paint();return}
   const f=formStart(name(r.clientId)+' · '+pretty(r.date)+' · '+r.time);
   button(f,'Проведено',()=>commit(attendanceEvent(r,'done'),'Подтвердить посещение и списать одно занятие?'),'btn primary');
   button(f,'Пропуск',()=>commit(attendanceEvent(r,'skip'),'Отметить пропуск без списания?'));
  }else if(s.form?.type==='schedule'){
   const f=formStart('Добавить занятие'),client=choose(f),d=field(f,'Дата','date',{required:true,value:date>=today()?date:today(),min:today()}),t=field(f,'Время','time',{required:true});
   const key=id(),scope=scopePicker(f);
   submit(f,'Добавить',()=>commit({type:'schedule',id:key,clientId:client.value,date:d.value,time:t.value,scope:scope.value},scopedQuestion('Добавить занятие',name(client.value),scope.value)));
  }else if(s.form?.type==='slot'){
   const {date:d,time:t}=s.form;
   const panel=el('article',null,body,'journal787-slot-editor');
   const heading=el('h3','Слот · '+t,panel);heading.tabIndex=-1;
   button(panel,'‹ К расписанию',()=>{s.form=null;paint()});
   if(s.tab==='grid'){
    const label=el('label','Дата слота',panel,'journal-slot-date'),picker=el('select',null,label);
    const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'long',timeZone:'UTC'});
    for(const slotDay of days){const option=el('option',weekday.format(new Date(slotDay))+' · '+fullDate(slotDay),picker);option.value=slotDay}
    picker.value=d;
    picker.onchange=()=>{s.date=picker.value;s.form={type:'slot',date:picker.value,time:t};paint();root.querySelector('.journal-slot-date select')?.focus()};
   }else el('small',fullDate(d),panel);
   const rows=bySlot.get(d+'|'+t)||[],ghosts=ghostBySlot.get(d+'|'+t)||[];
   if(!rows.length&&!ghosts.length)info('В этом слоте никого нет.',panel);
   for(const g of ghosts){const card=el('article',null,panel,'journal-moved-ghost');el('strong',g.displayName||name(g.clientId),card);el('small','Постоянное время · разово '+moveTo(g),card);button(card,'К новому слоту',()=>{s.date=g.targetDate;s.week=start(g.targetDate);openSlot(g.targetDate,g.targetTime)})}
   for(const row of rows){
    const card=el('article',null,panel);el('strong',row.displayName||name(row.clientId),card);el('small',status[row.status]||'—',card);if(movedOrigin(row))el('small','Разовый перенос · '+moveFrom(row),card,'journal-moved-origin');
    const actions=el('div',null,card,'journal787-visit-actions');profileActions(actions,clients.get(row.clientId),true);
    if(!editable(row))continue;
    button(actions,'Перенести',()=>{s.form={type:'move',row};paint()});
    button(actions,'Убрать',()=>{s.form={type:'remove',row};paint()});
   }
   if(d>=today()){
    const f=el('form',null,panel),client=choose(f,'',false,rows.map(r=>r.clientId)),key=id();
    const scope=scopePicker(f);
    submit(f,'Добавить в слот',()=>commit({type:'schedule',id:key,clientId:client.value,date:d,time:t,scope:scope.value},scopedQuestion('Добавить в слот',name(client.value),scope.value)));
   }else info('Прошедший слот доступен только для просмотра.',panel);
  }else if(s.form?.type==='remove'){
   const r=sessions.find(x=>x.id===s.form.row.id);
   if(!editable(r)){s.form=null;paint();return}
   const f=formStart('Убрать · '+name(r.clientId)),scope=scopePicker(f),key=id();
   info(fullDate(r.date)+' · '+r.time,f);
   submit(f,'Подтвердить удаление',()=>commit({type:'remove',id:key,sessionId:r.id,scope:scope.value},scopedQuestion('Убрать занятие',name(r.clientId),scope.value)));
  }else if(s.form?.type==='move'){
   const r=sessions.find(x=>x.id===s.form.row.id);
   if(!editable(r)){s.form=null;paint();return}
   const f=formStart('Перенести · '+name(r.clientId)),d=field(f,'Дата','date',{required:true,value:r.date,min:today()}),t=field(f,'Время','time',{required:true,value:r.time}),key=id();
   const scope=scopePicker(f);
   submit(f,'Подтвердить перенос',()=>{if(d.value===r.date&&t.value===r.time)return;if(scope.value==='future'&&start(d.value)!==start(r.date)){s.error='Для постоянного переноса выбери день той же недели.';paint(true);return}commit({type:'move',id:key,sessionId:r.id,date:d.value,time:t.value,scope:scope.value},scopedQuestion('Перенести на '+fullDate(d.value)+' в '+t.value,name(r.clientId),scope.value))});
  }else if(['grid','day'].includes(s.tab)){
   const controls=el('div',null,body,'journal786-controls');
   const change=n=>{s.date=offset(s.date,n);s.week=start(s.date);s.gridScroll=s.gridScrollTop=0;paint()};
   const period=el('div',null,controls,'journal-period-controls');
   iconButton(period,'previous',s.tab==='grid'?'Предыдущая неделя':'Предыдущий день',()=>change(s.tab==='grid'?-7:-1));
   el('strong',s.tab==='grid'?pretty(days[0])+'–'+pretty(s.bookingMode?offset(s.week,6):days.at(-1)):pretty(date),period);
   iconButton(period,'next',s.tab==='grid'?'Следующая неделя':'Следующий день',()=>change(s.tab==='grid'?7:1));
   button(controls,'Сегодня',()=>{s.date=today();s.week=start(s.date);s.gridScroll=s.gridScrollTop=0;paint()});
   const bookingMode=s.tab==='grid'&&s.bookingMode&&W.UNVRSLBookingCoach?.mount;
   if(!bookingMode){
    const newSession=iconButton(controls,'plus','Разовое занятие',()=>{s.form={type:'schedule'};paint()},'btn journal-add');
    newSession.title='Добавить занятие';el('span','Добавить',newSession);
   }
   if(s.tab==='grid'&&W.UNVRSLBookingCoach?.mount){
    const mode=el('div',null,body,'ufb-week-mode');mode.setAttribute('role','group');mode.setAttribute('aria-label','Вид недельной сетки');
    for(const [active,title] of [[false,'Расписание'],[true,'Свободные окна']]){
     const b=button(mode,title,()=>{s.bookingMode=active;s.gridScroll=s.gridScrollTop=0;paint()},'ufb-mode-button');
     b.setAttribute('aria-pressed',String(!!s.bookingMode===active));
    }
   }
   if(bookingMode){
    if(!s.bookingViews)s.bookingViews=new Map();
    if(!s.bookingViews.has(s.week))s.bookingViews.set(s.week,{});
    if(s.bookingViews.size>8)s.bookingViews.delete(s.bookingViews.keys().next().value);
    W.UNVRSLBookingCoach.mount({root:body,cloud,week:s.week,doc:s.doc,view:s.bookingViews.get(s.week),onSync:async()=>{
     try{if(J){await J.sync(cloud,loadRemote,true);const cached=J.read(owner);if(cached)s.doc=J.view(cached)}else{const fresh=await loadRemote(cloud);if(fresh)s.doc=fresh}}catch(_){}paint(true)
    }});
   }
   if(s.tab==='grid'&&!bookingMode){
    const repeat=p.repeatWeek,enabled=repeat?.enabled===true;
    const validTime=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value||'');
    const repeatTime=validTime(p.repeatRolloverTime)?p.repeatRolloverTime:'23:59';
    const repeatBar=el('section',null,body,'journal-repeat-bar');
    repeatBar.setAttribute('aria-label','Автоповтор расписания');
    const repeatHead=el('div',null,repeatBar,'journal-repeat-head');
    const repeatInfo=el('div',null,repeatHead,'journal-repeat-info');
    const repeatTitle=el('div',null,repeatInfo,'journal-repeat-title');
    el('strong','Автоповтор',repeatTitle);
    const repeatStatus=el('small',enabled?'Включён':'Выключен',repeatTitle,'journal-repeat-status');
    repeatStatus.dataset.enabled=String(enabled);
    el('small','Вс · '+repeatTime+' · Иркутск',repeatInfo,'journal-repeat-caption');
    const toggle=button(repeatHead,null,()=>{
     s.repeatSettingsOpen=!s.repeatSettingsOpen;
     syncOpen();
    },'btn journal-repeat-toggle');
    const toggleText=el('span',null,toggle);
    toggle.append(icon('next'));
    const settings=el('div',null,repeatBar,'journal-repeat-settings');
    const syncOpen=()=>{
     settings.hidden=!s.repeatSettingsOpen;
     toggle.setAttribute('aria-expanded',String(!!s.repeatSettingsOpen));
     toggleText.textContent=s.repeatSettingsOpen?'Свернуть':'Настроить';
    };
    syncOpen();
    const label=el('label','Время обновления в воскресенье',settings,'journal-repeat-label');
    const timeRow=el('div',null,settings,'journal-repeat-time-row');
    const timeInput=el('input',null,timeRow);
    Object.assign(timeInput,{type:'time',value:repeatTime,step:60,required:true});
    timeInput.id='journal-repeat-time-v823';label.htmlFor=timeInput.id;
    timeInput.setAttribute('aria-label','Время обновления расписания в воскресенье по Иркутску');
    const saveTime=button(timeRow,'Сохранить',()=>{if(validTime(timeInput.value)&&timeInput.value!==repeatTime)commit({type:'repeat_time',id:id(),time:timeInput.value},'Обновлять следующую неделю по воскресеньям в '+timeInput.value+' по Иркутску?')},'btn journal-repeat-save');
    const syncSave=()=>{saveTime.disabled=!validTime(timeInput.value)||timeInput.value===repeatTime};
    timeInput.addEventListener('input',syncSave);timeInput.addEventListener('change',syncSave);syncSave();
    const repeatActions=el('div',null,settings,'journal-repeat-actions');
    const repeatNote=el('small',enabled&&repeat.finalizedFor?'Обновлено: неделя с '+pretty(repeat.finalizedFor):enabled?'Ручные правки сохраняются.':'Автоповтор можно включить для этой недели.',repeatActions,'muted');
    if(enabled){
     button(repeatActions,'Отключить',()=>commit({type:'stop_repeat_week',id:id()},'Остановить воскреснее обновление расписания? Созданные записи останутся.'),'btn journal-repeat-stop');
    }else if(week.some(r=>['planned','done','skip','unmarked'].includes(r.status)&&clients.has(r.clientId)&&(!pausedAt(clients.get(r.clientId),r.date)||!!clients.get(r.clientId)?.pauseFrom))){
     button(repeatActions,'Включить',()=>commit({type:'repeat_week',id:id(),week:s.week},'Повторять расписание '+pretty(days[0])+'–'+pretty(days.at(-1))+' каждую неделю? По воскресеньям в '+repeatTime+' по Иркутску расписание следующей недели будет обновляться по текущей. Ручные правки сохранятся. Отметки, оплаты и уведомления клиентам не копируются.'),'btn journal-repeat-enable');
    }else repeatNote.textContent='Выбери неделю с занятиями, чтобы включить повтор.';
   }
   if(bookingMode){/* The alternate grid is mounted directly above. */}
   else if(s.tab==='day'){
    const dayTiles=el('div',null,body,'journal787-days');
    for(const d of days){
     const n=byDay.get(d)||[],done=n.filter(x=>x.status==='done').length;
     const b=button(dayTiles,null,()=>{s.date=d;paint()});b.setAttribute('aria-pressed',String(d===date));
     el('small',new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'}).format(new Date(d)),b);
     el('strong',d.slice(8),b);el('small',done+'/'+n.length,b);
    }
    const rows=[...(byDay.get(date)||[])].sort((a,b)=>a.time.localeCompare(b.time));
    const selected=moneyDays(date,date).get(date),closed=selected?.summary?.closed;
    const dayHead=el('header',null,body,'journal-selected-day'),dayLine=el('div',null,dayHead,'journal-selected-day-title');
    const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'}).format(new Date(date));
    el('h3',weekday+' · '+pretty(date),dayLine);
    const marked=rows.length&&rows.every(r=>['done','skip'].includes(r.status));
    el('small',closed?'Закрыт':marked?'Все отмечены':rows.length?'Не закрыт':'Нет записей',dayLine,closed||marked?'done':'');
    const dayMoney=el('div',null,dayHead,'journal-selected-day-money');
    const money=(label,value)=>{const chip=el('div',null,dayMoney);el('small',label,chip);el('strong',value==null?'—':fmt(value/100),chip)};
    money('Начислено',selected?.accrued);money('Получено',selected?.received);
    const ghosts=ghostByDay.get(date)||[];
    if(!rows.length&&!ghosts.length)info('Записей на этот день нет.',body);
    for(const time of [...new Set([...rows,...ghosts].map(x=>x.time))].sort()){const group=el('article',null,body,'journal787-group'),members=bySlot.get(date+'|'+time)||[];const h=button(group,time,()=>openSlot(date,time),'journal787-slot-heading');h.setAttribute('aria-label','Управление слотом '+time);if(members.length>1)el('small',members.length===2?'Сплит':'Группа',h);members.forEach(r=>visitDay(r,group));(ghostBySlot.get(date+'|'+time)||[]).forEach(r=>visitGhost(r,group))}
   }else if(!week.length&&!weekGhosts.length)info('Записей на этой неделе нет.',body);
   else{
    const wrap=el('div',null,body,'journal786-scroll');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Недельная сетка');
    const table=el('table',null,wrap,'journal-grid'),tr=el('tr',null,el('thead',null,table));
    table.style.setProperty('--journal-columns',days.length);
    el('th','Время',tr).scope='col';
    const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'});
    const now=today();
    for(const d of days){
     const th=el('th',null,tr,d===date?'journal-selected-date':null);th.scope='col';
     const b=button(th,null,()=>{s.date=d;setTab('day')},'journal-day-link');
     el('small',weekday.format(new Date(d)),b);el('strong',pretty(d),b);
     if(d===now)b.setAttribute('aria-current','date');
    }
    const b=el('tbody',null,table);
    for(const t of [...new Set([...week,...weekGhosts].map(a=>a.time))].sort()){
     const row=el('tr',null,b),timeCell=el('th',null,row);timeCell.scope='row';
     const timeButton=button(timeCell,t,()=>openSlot(date,t),'journal-time-button');
     timeButton.setAttribute('aria-label','Управление слотом '+t+' · '+fullDate(date));
     for(const d of days){
      const td=el('td',null,row,d===now?'journal-today':null),rows=bySlot.get(d+'|'+t)||[],ghosts=ghostBySlot.get(d+'|'+t)||[];
      const cell=button(td,null,()=>openSlot(d,t),'journal787-cell');
      const members=[...rows.map(x=>(x.displayName||name(x.clientId))+', '+(status[x.status]||'без отметки')),...ghosts.map(x=>(x.displayName||name(x.clientId))+' · разовый '+moveTo(x))];
      cell.setAttribute('aria-label','Слот '+fullDate(d)+' в '+t+' · '+(members.join('; ')||'без записей'));
      if(rows.length||ghosts.length){rows.forEach(r=>visit(r,cell));ghosts.forEach(r=>visitGhost(r,cell,true))}
      else if(d>=now)cell.append(icon('plus'));
      else cell.textContent='–';
     }
    }
    info('Нажми на время или ячейку, чтобы изменить запись. Пустая ячейка не означает свободное окно.',body);
   }
  }else if(s.tab==='evening'){
   const now=today(),rows=[...(byDay.get(now)||[])].sort((a,b)=>a.time.localeCompare(b.time));
   el('h3','Вечерняя сводка · '+pretty(now),body);
   const done=rows.filter(r=>r.status==='done').length,skip=rows.filter(r=>r.status==='skip').length;
   info('Были '+done+' · Пропустили '+skip+' · Без отметки '+(rows.filter(r=>r.status==='planned'||r.status==='unmarked').length),body);
   if(!rows.length)info('На сегодня записей нет.',body);
   const list=el('ul',null,body,'journal-evening-list');
   for(const r of rows){
    const row=el('li',null,list),details=el('div',null,row);
    const person=r.displayName||name(r.clientId);
    el('strong',r.time+' · '+person,details);
    const can=actionable(r)&&!pausedAt(clients.get(r.clientId),r.date);
    el('small',r.status==='planned'?'Без отметки':status[r.status]||'Без отметки',details,r.status);
    if(can){
     const actions=el('div',null,row,'journal-evening-actions');
     iconButton(actions,'check','Был: '+person,()=>commit(attendanceEvent(r,'done'),'Подтвердить посещение и списать одно занятие?'),'journal787-round');
     iconButton(actions,'skip','Пропуск: '+person,()=>commit(attendanceEvent(r,'skip'),'Отметить пропуск без списания?'),'journal787-round');
    }
   }
   renderBilling(body);
   const next=sessions.filter(r=>r.date>now&&r.status!=='paused').map(r=>r.date).sort()[0];
   el('h3',next?'Следующий тренировочный день · '+pretty(next):'Следующий тренировочный день',body);
   if(!next)info('Будущих записей пока нет.',body);
   else{
    const upcoming=el('ul',null,body,'journal-evening-list');
    for(const r of sessions.filter(r=>r.date===next&&r.status!=='paused').sort((a,b)=>a.time.localeCompare(b.time)))el('li',r.time+' · '+(r.displayName||name(r.clientId)),upcoming);
   }
  }else if(s.tab==='clients'){
   const searchBox=el('div',null,body,'journal-client-search');
   const search=el('input',null,searchBox);search.type='search';search.placeholder='Поиск клиента';search.setAttribute('aria-label','Поиск офлайн-клиента');search.value=s.clientSearch||'';
   const seg=el('div',null,body,'journal787-segments');
   for(const [k,l] of [['all','Все'],['renew','Продления'],['check','Сверка']]){const b=button(seg,l,()=>{s.filter=k;paint()});b.setAttribute('aria-pressed',String(s.filter===k))}
   const shown=C.filter(c=>s.filter==='all'||s.filter==='renew'&&!pausedAt(c,today())&&Number(c.balance)<=2||s.filter==='check'&&!c.reconciled).sort(byBalance);
   const empty=info('Клиенты не найдены.',body);
   const directory=[];
   function filterClients(){
    const query=(s.clientSearch||'').trim().toLocaleLowerCase('ru');
    let count=0;
    for(const entry of directory){entry.row.hidden=!entry.name.includes(query);if(!entry.row.hidden)count++}
    empty.hidden=count>0;
   }
   search.addEventListener('input',()=>{s.clientSearch=search.value;filterClients()});
   for(const c of shown){
    const row=el('article',null,body,'journal787-client'),main=el('div',null,row);
    directory.push({row,name:String(c.name||'').toLocaleLowerCase('ru')});
    const title=el('h3',null,main);const open=button(title,c.name,()=>{s.form={type:'clientHistory',clientId:c.id,week:start(today()),month:today().slice(0,7)+'-01',mode:'month'};paint()},'journal-client-title');open.setAttribute('aria-label','История клиента: '+c.name);
    const facts=el('div',null,main,'journal-client-facts');
    el('strong',(rate(c)==='—'?'Тариф не задан':rate(c)+' / занятие'),facts,'journal-client-rate');
    if(Number(c.block)>0)el('small','Абонемент: '+fmt(c.price)+' / '+c.block+' зан.',facts);
    if(pausedAt(c,today()))el('small','На паузе'+(c.pauseFrom?' с '+fullDate(c.pauseFrom):''),facts);
    else if(c.pauseFrom)el('small','Пауза с '+fullDate(c.pauseFrom),facts,'journal-pause-scheduled');
    const financial=el('div',null,facts,'journal-client-financial');
    if(Number(c.advanceBalance)>0)el('span','Аванс '+fmt(c.advanceBalance),financial,'advance');
    if(Number(c.debt)>0)el('span','Долг '+fmt(c.debt),financial,'debt');
    if(!financial.childElementCount)financial.remove();
    const profileButtons=el('div',null,row,'journal787-visit-actions');profileActions(profileButtons,c,true);button(profileButtons,'История',()=>{s.form={type:'clientHistory',clientId:c.id,week:start(today()),month:today().slice(0,7)+'-01',mode:'month'};paint()});
    const isPaused=pausedAt(c,today()),scheduled=!isPaused&&!!c.pauseFrom;
    const pauseLabel=isPaused?'Возобновить':scheduled?'Отменить паузу':'На паузу';
    const pause=button(profileButtons,pauseLabel,()=>{
     if(isPaused||scheduled)commit({type:'pause',id:id(),clientId:c.id,paused:false},(scheduled?'Отменить запланированную паузу: ':'Возобновить занятия: ')+c.name+'? Остаток и оплаты не изменятся.');
     else{s.form={type:'pauseDate',clientId:c.id};paint()}
    });
    pause.setAttribute('aria-label',pauseLabel+': '+c.name);
    if(scheduled)button(profileButtons,'Изменить дату',()=>{s.form={type:'pauseDate',clientId:c.id};paint()});
    const actions=el('div',null,row,'journal787-balance');
    const adjust=n=>commit({type:'balance',id:id(),clientId:c.id,delta:n},(n<0?'Уменьшить':'Увеличить')+' остаток на одно занятие для '+c.name+'?');
    const minus=iconButton(actions,'minus','Уменьшить остаток: '+c.name,()=>adjust(-1),'journal787-round');minus.disabled=isPaused;
    const val=el('strong',(c.balance??'—')+(c.reconciled?'★':''),actions,Number(c.balance)<=0?'negative':Number(c.balance)<=2?'low':'positive');
    val.setAttribute('aria-label','Остаток '+(c.balance??'неизвестен')+(c.reconciled?', сверено':''));
    const plus=iconButton(actions,'plus','Увеличить остаток: '+c.name,()=>adjust(1),'journal787-round');plus.disabled=isPaused;
   }
   filterClients();
  }else if(s.tab==='payments'){
   renderBilling(body);
   el('h3','История оплат',body);
   if(!pay.length)info('Платежей нет.',body);
   if(pay.length){
    const list=el('ul',null,body,'journal-ledger');
    for(const x of [...pay].sort((a,b)=>b.date.localeCompare(a.date))){
     const row=el('li',null,list),mark=el('span',null,row,'journal-ledger-icon');mark.append(icon('payments'));
     const details=el('div',null,row,'journal-ledger-content');el('strong',name(x.clientId),details);
     el('small',pretty(x.date)+(x.kind==='advance'?' · Аванс':x.advanceUsed?' · Зачтено из аванса '+fmt(x.advanceUsed):'')+(x.imported?' · Уже учтено при переносе':''),details);
     el('strong',fmt(x.amount),row,'journal-ledger-amount');
    }
   }
  }else if(s.tab==='finance'){
   const finance=el('section',null,body,'journal-finance-v812');
   el('h3','Финансы журнала',finance);
   const options=[['day','День'],['week','Неделя'],['month','Месяц']],mode=s.financeMode||'week';
   const segments=el('div',null,finance,'journal-finance-tabs');
   segments.setAttribute('role','group');segments.setAttribute('aria-label','Период финансов');
   for(const [key,label] of options){
    const btn=button(segments,label,()=>{s.financeMode=key;paint();root.querySelector('[data-finance-period="'+key+'"]')?.focus({preventScroll:true})});
    btn.dataset.financePeriod=key;btn.setAttribute('aria-pressed',String(mode===key));
   }
   const money=c=>c==null?'—':fmt(c/100);
   const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'});
   const monthFormatter=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'});
   const monthStart=date.slice(0,7)+'-01',next=new Date(monthStart+'T12:00:00Z');next.setUTCMonth(next.getUTCMonth()+1);
   const monthEnd=offset(next.toISOString().slice(0,10),-1);
   const first=mode==='day'?date:mode==='month'?monthStart:s.week;
   const last=mode==='day'?date:mode==='month'?monthEnd:offset(s.week,6);
   const entries=moneyDays(first,last),total=financeTotal(entries.values());
   const controls=el('div',null,finance,'journal-finance-controls');
   const setDate=d=>{if(/^20\d{2}-\d{2}-\d{2}$/.test(d)){s.date=d;s.week=start(d);s.gridScroll=0;paint()}};
   const move=n=>{
    if(mode==='month'){const m=new Date(monthStart+'T12:00:00Z');m.setUTCMonth(m.getUTCMonth()+n);setDate(m.toISOString().slice(0,10))}
    else setDate(offset(date,mode==='week'?7*n:n));
   };
   const suffix={day:'день',week:'неделя',month:'месяц'}[mode];
   iconButton(controls,'previous','Назад: '+suffix,()=>move(-1));
   const range=el('strong',mode==='day'?fullDate(date):mode==='month'?monthFormatter.format(new Date(monthStart)):pretty(first)+'–'+pretty(last),controls);
   range.setAttribute('aria-live','polite');
   iconButton(controls,'next','Вперёд: '+suffix,()=>move(1));
   const calendar=el('label',null,controls,'journal-finance-date');
   calendar.append(icon('grid'));calendar.title='Выбрать дату';
   const pick=el('input',null,calendar);pick.type='date';pick.value=date;pick.setAttribute('aria-label','Выбрать дату');
   pick.onchange=()=>{if(pick.value)setDate(pick.value)};
   const now=el('div',null,finance,'journal-finance-now');
   button(now,mode==='day'?'Сегодня':mode==='month'?'Этот месяц':'Эта неделя',()=>setDate(today()));
   const summary=el('section',null,finance,'journal-finance-brief');summary.setAttribute('aria-label','Итоги выбранного периода');
   for(const [label,value,detail,cls] of [
    ['Начислено',money(total.accrued),null,''],
    ['Получено',money(total.received),total.advances?'Авансы '+money(total.advances):null,'positive'],
    ['Проведено',String(total.done),null,''],
    ['В среднем за занятие',money(total.average),null,'']
   ]){
    const block=el('div',null,summary,cls);el('small',label,block);el('strong',value,block);if(detail)el('small',detail,block);
   }
   if(mode==='day'){
    el('h4','Поступления за день',finance);
    const payments=pay.filter(x=>x.date===date&&(Number(x.amount)>0||Number(x.advanceUsed)>0));
    if(!payments.length)info('Отдельных записей об оплате нет.',finance);
    else{
     const list=el('ul',null,finance,'journal-finance-payments');
     for(const x of [...payments].reverse()){
      const row=el('li',null,list),who=el('div',null,row);
      el('strong',name(x.clientId),who);
      el('small',x.kind==='advance'?'Аванс':x.advanceUsed?'Из аванса '+fmt(x.advanceUsed):'Оплата',who);
      el('b',fmt(x.amount),row);
     }
    }
   }else{
    el('h4','По дням · '+(mode==='month'?'месяц':'неделя'),finance);
    const financeDates=mode==='week'?Array.from({length:7},(_,i)=>offset(first,i)):[...entries.keys()].sort();
    if(!financeDates.length)info('В этом месяце пока нет записей.',finance);
    else{
     const frame=el('div',null,finance,'journal-finance-frame'),table=el('table',null,frame,'journal-finance');
     table.setAttribute('aria-label','Начисления и оплаты по дням');
     const head=el('tr',null,el('thead',null,table));
     for(const label of ['День','Начислено','Получено'])el('th',label,head).scope='col';
     const daily=el('tbody',null,table);
     for(const d of financeDates){
      const x=entries.get(d),row=el('tr',null,daily),th=el('th',null,row);
      if(d===date)row.dataset.selectedDay='true';
      th.scope='row';
      const open=button(th,weekday.format(new Date(d))+' '+pretty(d),()=>{
       s.financeMode='day';setDate(d);root.querySelector('.journal-finance-v812 h3')?.scrollIntoView?.({block:'start'});
      },'journal-finance-day-link');
      open.setAttribute('aria-label','Финансы за '+fullDate(d));
      if(x?.summary||x?.rows)el('small',x.done+' зан.'+(x.skips?' · '+x.skips+' проп.':''),th);
      for(const value of [x?.accrued,x?.received])el('td',money(value),row);
     }
     const foot=el('tr',null,el('tfoot',null,table));
     el('th','Итого',foot).scope='row';for(const val of [total.accrued,total.received])el('td',money(val),foot);
    }
   }
   const bottom=el('div',null,finance,'journal-finance-meta');
   if(mode!=='month'&&last>=today()){
    const forecastRows=renewals.filter(x=>x.date&&x.date>=first&&x.date<=last);
    const line=el('div',null,bottom);el('span','Прогноз продлений',line);el('strong',forecastRows.length?forecastAmount(forecastRows):fmt(0),line);
   }
   const debt=el('div',null,bottom);el('span','Текущие долги',debt);el('strong',fmt(C.reduce((sum,c)=>sum+Number(c.debt||0),0)),debt,'debt');
   const explain=el('details',null,finance,'journal-finance-help');
   el('summary','Как считаются суммы',explain);
   info('Среднее за занятие: начисления ÷ проведённые занятия. Авансы учитываются один раз, в день получения. Прогноз не входит в поступления.',explain);

  }else{
   el('h3','История операций',body);
   if(!H.length)info('Подтверждённых записей нет.',body);
   const list=el('ul',null,body,'journal-ledger');
   for(const x of [...H].sort((a,b)=>b.date.localeCompare(a.date))){
    const row=el('li',null,list),mark=el('span',null,row,'journal-ledger-icon');mark.append(icon('history'));
    const content=el('div',null,row,'journal-ledger-content');
    el('time',fullDate(x.date),content).dateTime=x.date;
    if(x.details){const accordion=el('details',null,content);el('summary',x.title,accordion);el('p',x.details,accordion)}else el('strong',x.title,content);
   }
  }
  root.replaceChildren(section);
  const grid=section.querySelector('.journal786-scroll');
  if(grid){grid.scrollLeft=s.gridScroll??0;grid.scrollTop=s.gridScrollTop??0}
  restoreViewport(root,viewport);
 }
 paint(mounted);
}
if(J&&W.addEventListener){
 const journalVisible=()=>{const page=D.querySelector('#clients.active #offlineClientsPane:not([hidden]):not(.hidden) .journal786');return !!page&&!D.hidden};
 const retry=(refresh=false)=>{const c=W.cloud;if(c?.user?.id){const state=J.read(c.user.id);if(state&&(state.queue.length||journalVisible()))J.sync(c,loadRemote,refresh)}};
 W.addEventListener('online',()=>retry(true));W.addEventListener('offline',()=>retry(true));
 W.addEventListener('unvrsl:auth-changed',()=>retry(true));W.addEventListener('focus',()=>retry(true));
 D.addEventListener?.('visibilitychange',()=>{if(!D.hidden)retry(true)});
 // A late trainer login can precede this module. Replay any queued changes now.
 if(W.cloud?.user?.id)retry(false);
 W.setInterval(()=>{if(!D.hidden)retry(false)},60000);
}
W.UnvrslOfflineJournalV786={load,render,hasView,icon,renewalForecast,financeDays,financeTotal,lessonPriceCents,slotState,movedOrigin,pausedAt};
})();



