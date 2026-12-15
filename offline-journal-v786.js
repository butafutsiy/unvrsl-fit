'use strict';
(()=>{
const W=window,D=document,T='offline_journal_state_v786';
const arr=x=>Array.isArray(x)?x:[];
const fmt=(x=0)=>Number(x).toLocaleString('ru-RU')+' ₽';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
const offset=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const start=d=>offset(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7));
const pretty=d=>d.slice(8,10)+'.'+d.slice(5,7);
const fullDate=d=>pretty(d)+'.'+d.slice(0,4);
const actionable=row=>row?.status==='planned'&&!row.locked&&row.date<=today();
const editable=row=>row?.status==='planned'&&!row.locked&&row.date>=today();
const id=()=>crypto.randomUUID();
const status={done:'Проведено',skip:'Пропуск',planned:'Запланировано',unmarked:'Без отметки'};
const tabs=[['day','Дни'],['grid','Сетка'],['clients','Клиенты'],['payments','Оплаты'],['finance','Финансы'],['history','История']];
const icons={day:'calendar',grid:'grid',clients:'users',payments:'wallet',finance:'chart',history:'clock'};
const paths={calendar:'M3 5h18v16H3z M3 9h18 M8 3v4 M16 3v4',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2h14z M20 21v-2a4 4 0 0 0-3-4 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 3a4 4 0 0 1 0 8',wallet:'M3 5h18v15H3z M3 9h18 M16 14h2',chart:'M3 20h18 M6 16v-6 M12 16V4 M18 16V7',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v6l3 2'};
function icon(k){const n=D.createElementNS('http://www.w3.org/2000/svg','svg'),p=D.createElementNS(n.namespaceURI,'path');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');p.setAttribute('d',paths[k]);n.append(p);return n}
const views=new WeakMap();
function el(tag,txt,parent,css){const n=D.createElement(tag);if(txt!=null)n.textContent=txt;if(css)n.className=css;if(parent)parent.append(n);return n}
function button(parent,txt,fn,css='btn'){const b=el('button',txt,parent,css);b.type='button';b.addEventListener('click',fn);return b}
function field(form,title,type,opts={}){const l=el('label',title,form),n=el(type==='select'?'select':'input',null,l);if(type!=='select')n.type=type;Object.assign(n,opts);return n}
async function load(cloud){
 if(!cloud?.user?.id||!cloud?.client)return null;
 const {data,error}=await cloud.client.from(T).select('trainer_id,revision,payload,updated_at').eq('trainer_id',cloud.user.id).maybeSingle();
 if(error&&['42P01','PGRST205','PGRST116'].includes(error.code))return null;if(error)throw error;
 return data?.trainer_id===cloud.user.id&&data.payload?data:null
}
function render({root,cloud,doc}){
 const owner=cloud.user.id;
 let s=views.get(root);
 if(!s||s.owner!==owner){const date=today();s={owner,tab:'grid',week:start(date),date,historyLegacy:false,filter:'all',payMode:'block'};views.set(root,s)}
 if(s.pending)return;
 s.doc=doc;
 function paint(){
  if(views.get(root)!==s||W.cloud?.user?.id!==owner||!root.isConnected)return;
  const p=s.doc.payload,C=arr(p.clients),sessions=arr(p.sessions).filter(a=>a.status!=='cancelled'),pay=arr(p.payments),H=arr(p.history);
  const clients=new Map(C.map(c=>[c.id,c]));
  const name=c=>clients.get(c)?.name||'Клиент';
  const date=s.date,days=Array.from({length:sessions.some(a=>a.date===offset(s.week,6))||date===offset(s.week,6)?7:6},(_,i)=>offset(s.week,i));
  const week=sessions.filter(a=>days.includes(a.date));
  const counts=ss=>['done','skip','planned'].map(k=>ss.filter(x=>x.status===k).length).join(' / ');
  const info=(a,n)=>el('p',a,n,'muted');
  const section=el('section',null,null,'journal786'),head=el('header',null,section);
  el('small','UNVRSL FIT · Журнал тренера',head);
  el('h2','Журнал офлайн-клиентов',head);
  function setTab(k){s.tab=k;s.form=null;paint();root.querySelector('[data-journal-tab="'+k+'"]')?.focus()}
  const nav=el('nav',null,section,'journal787-tiles');nav.setAttribute('aria-label','Разделы журнала');
  for(const [k,l] of tabs){const b=button(nav,l,()=>setTab(k));b.prepend(icon(icons[k]));b.dataset.journalTab=k;b.setAttribute('aria-pressed',String(k===s.tab))}
  const weekDone=week.filter(x=>x.status==='done').length,weekSkip=week.filter(x=>x.status==='skip').length;
  const stat=el('section',null,section,'journal787-plan'),caption=el('div',null,stat,'journal787-plan-head');
  el('strong','План недели',caption);el('b',weekDone+' / '+week.length,caption);
  const bar=el('div',null,stat,'journal787-plan-bar');bar.setAttribute('aria-hidden','true');
  el('span',null,bar,'done').style.width=(week.length?100*weekDone/week.length:0)+'%';
  el('span',null,bar,'skip').style.width=(week.length?100*weekSkip/week.length:0)+'%';
  const legend=el('div',null,stat,'journal787-legend');
  el('span','● Были: '+weekDone,legend,'done');el('span','● Пропустили: '+weekSkip,legend,'skip');el('span','● Ожидаются: '+(week.length-weekDone-weekSkip),legend);
  const errs=el('div',s.error||'',section);errs.setAttribute('role','status');
  const body=el('div',null,section,'journal786-body');
  function formStart(title){const f=el('form',null,body);el('h3',title,f);button(f,'Отмена',()=>{s.form=null;paint()});return f}
  function choose(f,selected='',inactive=false,excluded=[]){const select=field(f,'Клиент','select',{required:true});el('option','Выбери клиента',select).value='';for(const c of C){const o=el('option',c.name,select);o.value=c.id;o.disabled=(!inactive&&!!c.paused)||excluded.includes(c.id)}select.value=selected;return select}
  function submit(f,txt,action){const b=el('button',txt,f,'btn primary');b.type='submit';f.addEventListener('submit',e=>{e.preventDefault();action()})}
  async function commit(event,question){
   if(s.pending||!W.confirm(question)||W.cloud?.user?.id!==owner)return;
   s.pending=true;s.error='';const rev=s.doc.revision;for(const b of section.querySelectorAll('button,input,select'))b.disabled=true;
   try{
    const {data,error}=await cloud.client.rpc('offline_journal_action_v786',{p_revision:rev,p_event:event});
    if(error)throw error;
    const row=(Array.isArray(data)?data[0]:data)||await load(cloud);
    if(!row||row.trainer_id!==owner)throw Error('Не удалось проверить результат');
    s.doc=row;s.form=['schedule','move','remove'].includes(event.type)&&s.form?.type==='slot'?s.form:null;
   }catch(e){try{const fresh=await load(cloud);if(fresh)s.doc=fresh}catch(_){}
    s.error='Не удалось подтвердить операцию. Проверь журнал перед повтором.';s.form=null;
   }finally{s.pending=false;paint()}
  }
  const rate=c=>Number(c?.block)>0?fmt(c.price/c.block):'—';
  function openSlot(date,time){s.form={type:'slot',date,time};paint()}
  function visit(row,parent){
   const b=el('div',null,parent,'journal786-slot '+row.status);
   el('strong',row.displayName||name(row.clientId),b);el('small',status[row.status]||'—',b);
  }
  function visitDay(row,parent){
   const c=clients.get(row.clientId),can=actionable(row)&&!c?.paused;
   const box=el('div',null,parent,'journal787-visit '+row.status);
   const dot=can?button(box,'✓',()=>commit({type:'attendance',sessionId:row.id,status:'done'},'Подтвердить посещение и списать одно занятие?'),'journal787-round'):el('span',row.status==='done'?'✓':row.status==='skip'?'–':'○',box,'journal787-round');
   if(can)dot.setAttribute('aria-label','Отметить посещение: '+(c?.name||'клиент'));
   const main=el('div',null,box,'journal787-visit-main');el('strong',row.displayName||name(row.clientId),main);
   el('small',rate(c)+' / занятие · '+(c?.balance??'—')+' осталось',main);
   if(!can)el('small',status[row.status]||'—',main);
   if(can){const actions=el('div',null,main,'journal787-visit-actions');
    button(actions,'Пропустил',()=>commit({type:'attendance',sessionId:row.id,status:'skip'},'Отметить пропуск без списания?'));
    button(actions,'Оплата',()=>{s.payClient=row.clientId;s.tab='payments';s.form=null;paint()});
   }
  }
  function paymentForm(){
   el('h3','Оплаты и остатки',body);
   const f=el('form',null,body,'journal787-payment'),client=choose(f,s.payClient||'',true);
   client.onchange=()=>{s.payClient=client.value;paint()};
   const c=clients.get(client.value);
   if(c){const tile=el('div',null,f,'journal787-payment-tile');el('strong','Остаток: '+(c.balance??'—'),tile);el('small','Тариф: '+fmt(c.price)+' / '+(c.block??'—')+' · долг: '+fmt(c.debt),tile)}
   const seg=el('div',null,f,'journal787-segments');
   for(const [k,l] of [['block','Абонемент'],['topup','Доплата'],['reconcile','Сверка']]){const n=button(seg,l,()=>{s.payMode=k;paint()});n.setAttribute('aria-pressed',String(s.payMode===k))}
   if(!c){info('Выбери клиента, чтобы записать операцию.',f);return}
   const key=id();
   if(s.payMode==='reconcile'){
    const n=field(f,'Подтверждённый остаток','number',{required:true,step:'1',value:String(c.balance??0)});
    submit(f,'Подтвердить сверку',()=>commit({type:'reconcile',id:key,clientId:c.id,balance:Number(n.value)},'Зафиксировать остаток '+n.value+' для '+c.name+'?'));return;
   }
   const n=s.payMode==='block'?field(f,'Занятий в новом блоке','number',{required:true,min:'1',step:'1',value:c.block||''}):null;
   const price=n?field(f,'Полная цена блока, ₽','number',{required:true,min:'1',step:'1',value:c.price||''}):null;
   const a=field(f,'Получено, ₽','number',{required:true,min:'1',step:'1'}),d=field(f,'Дата','date',{required:true,value:today()});
   if(price){const hint=info('',f);const update=()=>{hint.textContent='Остаток к доплате: '+fmt(Math.max(0,Number(price.value)-Number(a.value)))};price.oninput=a.oninput=update;update()}
   submit(f,'Записать оплату',()=>{const event={type:'payment',id:key,clientId:c.id,date:d.value,amount:Number(a.value),addedSessions:n?Number(n.value):0};if(price)event.blockPrice=Number(price.value);commit(event,'Записать '+fmt(event.amount)+' для '+c.name+'?')});
  }
  if(s.form?.type==='attendance'){
   const r=s.form.row;
   if(!actionable(sessions.find(x=>x.id===r.id))){s.form=null;paint();return}
   const f=formStart(name(r.clientId)+' · '+pretty(r.date)+' · '+r.time);
   button(f,'Проведено',()=>commit({type:'attendance',sessionId:r.id,status:'done'},'Подтвердить посещение и списать одно занятие?'),'btn primary');
   button(f,'Пропуск',()=>commit({type:'attendance',sessionId:r.id,status:'skip'},'Отметить пропуск без списания?'));
  }else if(s.form?.type==='schedule'){
   const f=formStart('Разовое занятие'),client=choose(f),d=field(f,'Дата','date',{required:true,value:date>=today()?date:today(),min:today()}),t=field(f,'Время','time',{required:true});
   const key=id();
   submit(f,'Добавить',()=>commit({type:'schedule',id:key,clientId:client.value,date:d.value,time:t.value},'Добавить разовое занятие?'));
  }else if(s.form?.type==='slot'){
   const {date:d,time:t}=s.form;
   const panel=el('article',null,body,'journal787-slot-editor');
   el('h3','Тренировочный слот · '+fullDate(d)+' · '+t,panel);
   button(panel,'‹ К расписанию',()=>{s.form=null;paint()});
   const rows=sessions.filter(r=>r.date===d&&r.time===t);
   if(!rows.length)info('В этом слоте никого нет.',panel);
   for(const row of rows){
    const card=el('article',null,panel);el('strong',row.displayName||name(row.clientId),card);el('small',status[row.status]||'—',card);
    if(!editable(row))continue;
    const actions=el('div',null,card,'journal787-visit-actions');
    button(actions,'Перенести',()=>{s.form={type:'move',row};paint()});
    const key=id();button(actions,'Убрать',()=>commit({type:'remove',id:key,sessionId:row.id},'Убрать '+name(row.clientId)+' из этого слота? Остаток не изменится.'));
   }
   if(d>=today()){
    const f=el('form',null,panel),client=choose(f,'',false,rows.map(r=>r.clientId)),key=id();
    submit(f,'Добавить в слот',()=>commit({type:'schedule',id:key,clientId:client.value,date:d,time:t},'Добавить '+name(client.value)+' в этот слот?'));
   }else info('Прошедший слот доступен только для просмотра.',panel);
  }else if(s.form?.type==='move'){
   const r=sessions.find(x=>x.id===s.form.row.id);
   if(!editable(r)){s.form=null;paint();return}
   const f=formStart('Перенести · '+name(r.clientId)),d=field(f,'Дата','date',{required:true,value:r.date,min:today()}),t=field(f,'Время','time',{required:true,value:r.time}),key=id();
   submit(f,'Подтвердить перенос',()=>{if(d.value===r.date&&t.value===r.time)return;commit({type:'move',id:key,sessionId:r.id,date:d.value,time:t.value},'Перенести только '+name(r.clientId)+' на '+fullDate(d.value)+' в '+t.value+'?')});
  }else if(['grid','day'].includes(s.tab)){
   const controls=el('div',null,body,'journal786-controls');
   const change=n=>{s.date=offset(s.date,n);s.week=start(s.date);paint()};
   button(controls,'‹',()=>change(s.tab==='grid'?-7:-1)).setAttribute('aria-label','Назад');
   el('strong',s.tab==='grid'?pretty(days[0])+'–'+pretty(days[days.length-1]):pretty(date),controls);
   button(controls,'›',()=>change(s.tab==='grid'?7:1)).setAttribute('aria-label','Вперёд');
   button(controls,'Сегодня',()=>{s.date=today();s.week=start(s.date);paint()});
   button(controls,'+ Разовое занятие',()=>{s.form={type:'schedule'};paint()});
   if(s.tab==='day'){
    const dayTiles=el('div',null,body,'journal787-days');
    for(const d of days){
     const n=week.filter(x=>x.date===d),done=n.filter(x=>x.status==='done').length;
     const b=button(dayTiles,null,()=>{s.date=d;paint()});b.setAttribute('aria-pressed',String(d===date));
     el('small',new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'}).format(new Date(d)),b);
     el('strong',d.slice(8),b);el('small',done+'/'+n.length,b);
    }
    const rows=week.filter(x=>x.date===date).sort((a,b)=>a.time.localeCompare(b.time));
    if(!rows.length)info('Записей на этот день нет.',body);
    for(const time of [...new Set(rows.map(x=>x.time))]){const group=el('article',null,body,'journal787-group'),members=rows.filter(x=>x.time===time);const h=button(group,time,()=>openSlot(date,time),'journal787-slot-heading');h.setAttribute('aria-label','Управление слотом '+time);if(members.length>1)el('small',members.length===2?'Сплит':'Группа',h);members.forEach(r=>visitDay(r,group))}
   }else if(!week.length)info('Записей на этой неделе нет.',body);
   else{
    info('Посещения / пропуски / без отметки: '+counts(week),body);
    const wrap=el('div',null,body,'journal786-scroll');wrap.tabIndex=0;wrap.setAttribute('aria-label','Недельная сетка');
    const table=el('table',null,wrap),tr=el('tr',null,el('thead',null,table));
    el('th','Время',tr).scope='col';
    for(const d of days)el('th',new Intl.DateTimeFormat('ru-RU',{weekday:'short',timeZone:'UTC'}).format(new Date(d))+' '+pretty(d),tr).scope='col';
    const b=el('tbody',null,table);
    for(const t of [...new Set(week.map(a=>a.time))].sort()){
     const row=el('tr',null,b);el('th',t,row).scope='row';
     for(const d of days){const td=el('td',null,row),rows=week.filter(x=>x.date===d&&x.time===t);const cell=button(td,rows.length?null:'+',()=>openSlot(d,t),'journal787-cell');cell.setAttribute('aria-label','Открыть слот '+fullDate(d)+' в '+t+(rows.length?', участников: '+rows.length:', пусто'));rows.forEach(r=>visit(r,cell))}
    }
    info('Пустая ячейка не означает свободное окно.',body);
   }
  }else if(s.tab==='clients'){
   const seg=el('div',null,body,'journal787-segments');
   for(const [k,l] of [['all','Все'],['renew','Продления'],['check','Сверка']]){const b=button(seg,l,()=>{s.filter=k;paint()});b.setAttribute('aria-pressed',String(s.filter===k))}
   const shown=C.filter(c=>s.filter==='all'||s.filter==='renew'&&!c.paused&&Number(c.balance)<=2||s.filter==='check'&&!c.reconciled);
   if(!shown.length)info('В этой группе нет клиентов.',body);
   for(const c of shown){
    const row=el('article',null,body,'journal787-client'),main=el('div',null,row);
    el('h3',c.name,main);info('Тариф: '+fmt(c.price)+' / '+(c.block??'—')+(c.paused?' · пауза':''),main);
    if(c.profileId)button(main,'Профиль / замеры',()=>W.offlineClientDetail?.(c.profileId));
    const actions=el('div',null,row,'journal787-balance');
    const adjust=n=>commit({type:'balance',id:id(),clientId:c.id,delta:n},(n<0?'Уменьшить':'Увеличить')+' остаток на одно занятие для '+c.name+'?');
    const minus=button(actions,'−',()=>adjust(-1),'journal787-round');minus.disabled=!!c.paused;minus.setAttribute('aria-label','Уменьшить остаток: '+c.name);
    const val=el('strong',(c.balance??'—')+(c.reconciled?'★':''),actions,Number(c.balance)<=0?'negative':Number(c.balance)<=2?'low':'positive');
    val.setAttribute('aria-label','Остаток '+(c.balance??'неизвестен')+(c.reconciled?', сверено':''));
    const plus=button(actions,'+',()=>adjust(1),'journal787-round');plus.disabled=!!c.paused;plus.setAttribute('aria-label','Увеличить остаток: '+c.name);
   }
  }else if(s.tab==='payments'){
   paymentForm();
   if(!pay.length)info('Платежей нет.',body);
   for(const x of [...pay].sort((a,b)=>b.date.localeCompare(a.date))){
    const row=el('article',null,body);el('strong',pretty(x.date)+' · '+name(x.clientId)+' · '+fmt(x.amount),row);if(x.imported)info('Уже учтено при переносе',row);
   }
  }else if(s.tab==='finance'){
   el('h3','Финансы выбранной недели',body);
   const summaries=arr(p.daySummaries).filter(x=>days.includes(x.date));
   const control=el('div',null,body,'journal786-controls');
   button(control,'‹',()=>{s.week=offset(s.week,-7);s.date=s.week;paint()}).setAttribute('aria-label','Предыдущая неделя');
   el('strong',fullDate(days[0])+'–'+fullDate(days[days.length-1]),control);
   button(control,'›',()=>{s.week=offset(s.week,7);s.date=s.week;paint()}).setAttribute('aria-label','Следующая неделя');
   const daily=el('div',null,body,'journal787-finance-days');
   const totals={accrued:[],received:[]};
   for(const d of days){
    const summary=summaries.find(z=>z.date===d),rr=week.filter(z=>z.date===d),paid=pay.filter(z=>z.date===d&&(!summary||!z.imported));
    const delta=rr.filter(z=>z.status==='done'&&z.accruedCents!=null&&(!summary||(!z.locked&&!z.imported)));
    const accrued=summary?.accrued!=null||delta.length?(summary?.accrued??0)+delta.reduce((a,z)=>a+z.accruedCents/100,0):null;
    const received=summary?.received!=null||paid.length?(summary?.received??0)+paid.reduce((a,z)=>a+Number(z.amount||0),0):null;
    const a=el('article',null,daily),head=el('div',null,a,'journal787-plan-head'),all=rr.length>0&&rr.every(z=>['done','skip'].includes(z.status));
    el('strong',fullDate(d),head);el('small',summary?.closed?'Закрыт':all?'Все отмечены':summary||rr.length?'Не закрыт':'—',head,summary?.closed||all?'done':'muted');
    const meta=el('div',null,a,'journal787-finance-values');
    for(const [label,value] of [['Начислено',accrued],['Получено',received]]){
     const cell=el('div',null,meta);el('small',label,cell);el('strong',value==null?'—':fmt(value),cell);
    }
    if(accrued!=null)totals.accrued.push(accrued);if(received!=null)totals.received.push(received);
    if(summary||rr.length)info('Были: '+(summary?.done??rr.filter(z=>z.status==='done').length)+' · пропустили: '+(summary?.skips??rr.filter(z=>z.status==='skip').length),a);
   }
   for(const [k,l] of [['accrued','Начислено'],['received','Получено']]){
    const seed=p[k+'Cents'];
    const val=p.weekStart===s.week&&seed!=null?seed/100:totals[k].length?totals[k].reduce((a,b)=>a+b,0):null;
    info(l+' за выбранную неделю'+(p.weekStart!==s.week?' (по учтённым операциям)':'')+': '+(val==null?'нет данных':fmt(val)),body);
   }
   info('Текущие долги: '+fmt(C.reduce((sum,c)=>sum+Number(c.debt||0),0)),body);
   info('Начисления за занятия и полученные оплаты считаются отдельно.',body);
  }else{
   if(!H.length)info('Подтверждённых записей нет.',body);
   for(const x of [...H].sort((a,b)=>b.date.localeCompare(a.date))){
    const row=el('article',null,body),label=fullDate(x.date)+' · '+x.title;
    if(x.details){const accordion=el('details',null,row);el('summary',label,accordion);const n=el('p',x.details,accordion);n.style.whiteSpace='pre-wrap'}else el('strong',label,row)
   }
  }
  root.replaceChildren(section);
 }
 paint();
}
W.UnvrslOfflineJournalV786={load,render};
})();
