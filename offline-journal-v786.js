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
const id=()=>crypto.randomUUID();
const status={done:'Проведено',skip:'Пропуск',planned:'Запланировано',unmarked:'Без отметки'};
const tabs=[['day','Дни'],['grid','Сетка'],['clients','Клиенты'],['payments','Оплаты'],['finance','Финансы'],['history','История']];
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
 if(!s||s.owner!==owner){const date=today();s={owner,tab:'grid',week:start(date),date,historyLegacy:false};views.set(root,s)}
 if(s.pending)return;
 s.doc=doc;
 function paint(){
  if(views.get(root)!==s||W.cloud?.user?.id!==owner||!root.isConnected)return;
  const p=s.doc.payload,C=arr(p.clients),sessions=arr(p.sessions),pay=arr(p.payments),H=arr(p.history);
  const clients=new Map(C.map(c=>[c.id,c]));
  const name=c=>clients.get(c)?.name||'Клиент';
  const date=s.date,days=Array.from({length:7},(_,i)=>offset(s.week,i));
  const week=sessions.filter(a=>days.includes(a.date));
  const counts=ss=>['done','skip','planned'].map(k=>ss.filter(x=>x.status===k).length).join(' / ');
  const info=(a,n)=>el('p',a,n,'muted');
  const section=el('section',null,null,'journal786'),head=el('header',null,section);
  el('small','UNVRSL FIT · Журнал тренера',head);
  el('h2','Журнал офлайн-клиентов',head);
  const nav=el('nav',null,section);nav.setAttribute('aria-label','Разделы журнала');
  for(const [k,l] of tabs){const b=button(nav,l,()=>{s.tab=k;s.form=null;paint();root.querySelector('[data-journal-tab="'+k+'"]')?.focus()});b.dataset.journalTab=k;b.setAttribute('aria-pressed',String(k===s.tab))}
  const errs=el('div',s.error||'',section);errs.setAttribute('role','status');
  const body=el('div',null,section,'journal786-body');
  function formStart(title){const f=el('form',null,body);el('h3',title,f);button(f,'Отмена',()=>{s.form=null;paint()});return f}
  function choose(f){const select=field(f,'Клиент','select',{required:true});el('option','Выбери клиента',select).value='';for(const c of C){const o=el('option',c.name,select);o.value=c.id;o.disabled=!!c.paused}return select}
  function submit(f,txt,action){const b=el('button',txt,f,'btn primary');b.type='submit';f.addEventListener('submit',e=>{e.preventDefault();action()})}
  async function commit(event,question){
   if(s.pending||!W.confirm(question)||W.cloud?.user?.id!==owner)return;
   s.pending=true;s.error='';const rev=s.doc.revision;for(const b of section.querySelectorAll('button,input,select'))b.disabled=true;
   try{
    const {data,error}=await cloud.client.rpc('offline_journal_action_v786',{p_revision:rev,p_event:event});
    if(error)throw error;
    const row=(Array.isArray(data)?data[0]:data)||await load(cloud);
    if(!row||row.trainer_id!==owner)throw Error('Не удалось проверить результат');
    s.doc=row;s.form=null;
   }catch(e){try{const fresh=await load(cloud);if(fresh)s.doc=fresh}catch(_){}
    s.error='Не удалось подтвердить операцию. Проверь журнал перед повтором.';s.form=null;
   }finally{s.pending=false;paint()}
  }
  function visit(row,parent){
   const b=el('div',null,parent,'journal786-slot '+row.status);
   el('strong',row.displayName||name(row.clientId),b);el('small',status[row.status]||'—',b);
   if(actionable(row)&&!clients.get(row.clientId)?.paused){
    button(b,'Отметить',()=>{s.form={type:'attendance',row};paint()});
   }
  }
  if(s.form?.type==='attendance'){
   const r=s.form.row;
   if(!actionable(sessions.find(x=>x.id===r.id))){s.form=null;paint();return}
   const f=formStart(name(r.clientId)+' · '+pretty(r.date)+' · '+r.time);
   button(f,'Проведено',()=>commit({type:'attendance',sessionId:r.id,status:'done'},'Подтвердить посещение и списать одно занятие?'),'btn primary');
   button(f,'Пропуск',()=>commit({type:'attendance',sessionId:r.id,status:'skip'},'Отметить пропуск без списания?'));
  }else if(s.form?.type==='schedule'){
   const f=formStart('Разовое занятие'),client=choose(f),d=field(f,'Дата','date',{required:true,value:date}),t=field(f,'Время','time',{required:true});
   const key=id();
   submit(f,'Добавить',()=>commit({type:'schedule',id:key,clientId:client.value,date:d.value,time:t.value},'Добавить разовое занятие?'));
  }else if(s.form?.type==='payment'){
   const f=formStart('Новая оплата'),client=choose(f),d=field(f,'Дата','date',{required:true,value:today()}),a=field(f,'Получено, ₽','number',{required:true,min:'1',step:'1'}),n=field(f,'Добавить занятий (0 для доплаты)','number',{required:true,min:'0',step:'1',value:'0'}),price=field(f,'Цена нового блока, ₽','number',{min:'1',step:'1'});
   price.parentElement.hidden=true;const key=id();
   n.oninput=()=>{price.parentElement.hidden=Number(n.value)===0;price.required=Number(n.value)>0};
   submit(f,'Записать оплату',()=>{const event={type:'payment',id:key,clientId:client.value,date:d.value,amount:Number(a.value),addedSessions:Number(n.value)};if(event.addedSessions)event.blockPrice=Number(price.value);commit(event,'Записать '+fmt(event.amount)+' для '+name(event.clientId)+'?')});
  }else if(['grid','day'].includes(s.tab)){
   const controls=el('div',null,body,'journal786-controls');
   const change=n=>{s.date=offset(s.date,n);s.week=start(s.date);paint()};
   button(controls,'‹',()=>change(s.tab==='grid'?-7:-1)).setAttribute('aria-label','Назад');
   el('strong',s.tab==='grid'?pretty(days[0])+'–'+pretty(days[6]):pretty(date),controls);
   button(controls,'›',()=>change(s.tab==='grid'?7:1)).setAttribute('aria-label','Вперёд');
   button(controls,'Сегодня',()=>{s.date=today();s.week=start(s.date);paint()});
   button(controls,'+ Разовое занятие',()=>{s.form={type:'schedule'};paint()});
   if(s.tab==='day'){
    const rows=week.filter(x=>x.date===date).sort((a,b)=>a.time.localeCompare(b.time));
    if(!rows.length)info('Записей на этот день нет.',body);
    for(const time of [...new Set(rows.map(x=>x.time))]){const group=el('article',null,body);el('h3',time,group);rows.filter(x=>x.time===time).forEach(r=>visit(r,group))}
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
     for(const d of days){const td=el('td',null,row);week.filter(x=>x.date===d&&x.time===t).forEach(r=>visit(r,td))}
    }
    info('Пустая ячейка не означает свободное окно.',body);
   }
  }else if(s.tab==='clients'){
   info('Профили и замеры хранятся на сайте. Новый профиль не попадёт в перенесённый список автоматически.',body);
   for(const c of C){
    const row=el('article',null,body);el('h3',c.name,row);
    info('Остаток: '+(c.balance??'—')+(c.paused?' · пауза':'')+(c.reconciled?'':' · требуется сверка'),row);
    info('Тариф: '+fmt(c.price)+' / '+(c.block??'—')+' · долг: '+fmt(c.debt),row);
    if(c.profileId)button(row,'Профиль / замеры',()=>W.offlineClientDetail?.(c.profileId));
   }
  }else if(s.tab==='payments'){
   button(body,'+ Добавить оплату',()=>{s.form={type:'payment'};paint()});
   if(!pay.length)info('Платежей нет.',body);
   for(const x of [...pay].sort((a,b)=>b.date.localeCompare(a.date))){
    const row=el('article',null,body);el('strong',pretty(x.date)+' · '+name(x.clientId)+' · '+fmt(x.amount),row);if(x.imported)info('Уже учтено при переносе',row);
   }
  }else if(s.tab==='finance'){
   if(p.weekStart)el('h3','Неделя '+fullDate(p.weekStart)+'–'+fullDate(offset(p.weekStart,6)),body);
   info('Начислено за эту неделю: '+(p.accruedCents==null?'нет данных':fmt(p.accruedCents/100)),body);
   info('Получено за эту неделю: '+(p.receivedCents==null?'нет данных':fmt(p.receivedCents/100)),body);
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
