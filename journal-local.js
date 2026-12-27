'use strict';
// Durable, trainer-scoped snapshot plus operation outbox. The server RPC remains authoritative.
(()=>{
 const W=window, prefix='unvrsl:offline-journal:v1:', inflight=new Map(), listeners=new Map(), refreshed=new Map(), cloudStatus=new Map();
 const list=x=>Array.isArray(x)?x:[], copy=x=>JSON.parse(JSON.stringify(x));
 const supported=new Set(['undo_balance','undo_visit','record_visit','attendance','pause','balance','reconcile','payment','advance','schedule','move','remove']);
 const pausedAt=(c,d)=>!!(c?.pauseFrom?c.pauseFrom<=d:c?.paused);
 const localDay=x=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date(x));
 function read(owner){
  if(!owner)return null;
  try{const x=JSON.parse(W.localStorage.getItem(prefix+owner)||'null');return x?.base?.trainer_id===owner&&x.base.payload&&Array.isArray(x.queue)?x:null}catch(_){return null}
 }
 function write(owner,state){
  if(!owner||state.base.trainer_id!==owner)throw Error('Неверный владелец журнала');
  state.version=(state.version||0)+1;
  const raw=JSON.stringify(state);W.localStorage.setItem(prefix+owner,raw);
  if(W.localStorage.getItem(prefix+owner)!==raw)throw Error('Не удалось сохранить журнал на устройстве');
  return state;
 }
 function markCloud(owner,state){
  const before=cloudStatus.get(owner);
  if(before?.state!==state)cloudStatus.set(owner,{state,version:(before?.version||0)+1});
 }
 function notify(owner){const s=read(owner);if(s)for(const cb of listeners.get(owner)||[])try{cb(view(s))}catch(_){}}
 function subscribe(owner,cb){if(!listeners.has(owner))listeners.set(owner,new Set());listeners.get(owner).add(cb);return()=>listeners.get(owner)?.delete(cb)}
 function subject(p,e){
  const row=list(p.sessions).find(r=>r.id===e.sessionId);
  const c=list(p.clients).find(c=>c.id===(row?.clientId||e.clientId));
  return {c,row};
 }
 // Compare exactly the fields touched by the operation, not global revision or timestamps.
 function fingerprint(p,e){
  const {c,row}=subject(p,e);
  if(!c)return null;
  const a={id:c.id,paused:!!c.paused};if(c.pauseFrom)a.pauseFrom=c.pauseFrom;
  if(['undo_balance','undo_visit','record_visit','attendance','balance','reconcile','payment','advance'].includes(e.type))Object.assign(a,{balance:c.balance,price:c.price,block:c.block,debt:c.debt,advanceBalance:c.advanceBalance||0,reconciled:!!c.reconciled});
  if(row) a.row={id:row.id,date:row.date,time:row.time,status:row.status,locked:!!row.locked,scopeMode:row.scopeMode||null,scopeOrigin:row.scopeOrigin||null};
  if(e.type==='undo_visit'&&row){a.row.recordedAt=row.recordedAt||null;a.row.recordVisitId=row.recordVisitId||null;a.row.accruedCents=row.accruedCents??null}
  if(e.scope==='future'){
   a.plan=list(p.repeatWeek?.clientPlans).filter(x=>x.clientId===c.id);
   a.future=list(p.sessions).filter(x=>x.clientId===c.id&&x.date>=(row?.date||e.date||'')).map(x=>[x.id,x.date,x.time,x.status,!!x.locked,x.scopeMode||null]).sort((a,b)=>a[0].localeCompare(b[0]));
  }
  if(e.type==='schedule'||e.type==='move'||e.type==='record_visit') a.occupied=list(p.sessions).some(r=>r.id!==e.sessionId&&r.clientId===c.id&&r.date===e.date&&r.time===e.time&&r.status!=='cancelled');
  return JSON.stringify(a);
 }
 function applied(p,e){
  if(e.type==='pause'&&list(p.clients).some(x=>x.id===e.clientId&&(e.paused?(e.pauseFrom?x.pauseFrom===e.pauseFrom:pausedAt(x,localDay(new Date()))):!x.pauseFrom&&!x.paused)))return true;
  if(e.type==='undo_balance')return list(p.history).some(x=>x.id==='undo_balance:'+e.id&&x.historyId===e.historyId);
  if(e.type==='undo_visit')return list(p.history).some(x=>x.id==='undo_visit:'+e.id&&x.sessionId===e.sessionId);
  if(e.type==='record_visit')return list(p.sessions).some(x=>(x.recordVisitId===e.id||x.id===e.id)&&x.clientId===e.clientId&&x.date===e.date&&x.time===e.time&&x.status===e.status);
  if(e.type==='attendance')return list(p.sessions).some(x=>x.id===e.sessionId&&x.status===e.status);
  if(e.type==='payment'||e.type==='advance')return list(p.payments).some(x=>x.id===e.id&&x.clientId===e.clientId);
  if(e.type==='schedule')return list(p.sessions).some(x=>x.id===e.id&&x.clientId===e.clientId&&x.date===e.date&&x.time===e.time);
  return list(p.history).some(x=>x.id===e.type+':'+e.id);
 }
 function reduce(payload,e,recorded){
  if(applied(payload,e))return payload;
  const p=copy(payload),{c,row}=subject(p,e),origin=row?(Object.prototype.hasOwnProperty.call(row,'scopeOrigin')?row.scopeOrigin:{date:row.date,time:row.time}):null,date=localDay(recorded),day=e.date||date;
  if(!c)throw Error('Клиент не найден');
  const reject=msg=>{throw Error(msg)};
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const history={id:(e.type==='attendance'?'attendance:'+e.sessionId:e.type+':'+e.id),date:day,clientId:c.id,recordedAt:recorded,pending:true};
  let earned=0,received=0;
  if(e.type==='undo_balance'){
   const historyRows=list(p.history),idx=historyRows.findIndex(x=>x.id===e.historyId&&String(x.id).startsWith('balance:')&&x.clientId===c.id&&x.change==='-1');
   if(idx<0||!Number.isInteger(c.balance))reject('Ручное списание не найдено');
   if(historyRows.some(x=>String(x.id||'').startsWith('undo_balance:')&&x.historyId===e.historyId))reject('Это занятие уже возвращено');
   if(historyRows.slice(idx+1).some(x=>x.clientId===c.id&&String(x.id||'').startsWith('reconcile:')))reject('После списания был сверён остаток. Нужна ручная проверка');
   const before=c.balance;c.balance++;history.historyId=e.historyId;history.balanceBefore=before;history.balanceAfter=c.balance;history.title='Ручное списание отменено';history.details=c.name+' · '+before+' → '+c.balance+' · без оплаты';
  }else if(e.type==='undo_visit'){
   if(!row||row.status!=='done'||row.locked||row.imported||!row.recordedAt||row.accruedCents==null||!Number.isInteger(c.balance))reject('Списание недоступно для отмены');
   if(list(p.daySummaries).some(x=>x.date===row.date&&x.closed))reject('Закрытый архивный день требует сверки');
   const historyRows=list(p.history),visitId=row.recordVisitId?'record_visit:'+row.recordVisitId:'attendance:'+row.id,visitIndex=historyRows.findLastIndex(x=>x.id===visitId);
   if(visitIndex<0)reject('Нет подтверждённой операции списания');
   if(historyRows.slice(visitIndex+1).some(x=>x.clientId===c.id&&String(x.id||'').startsWith('reconcile:')))reject('После списания был сверён остаток. Нужна ручная проверка');
   const before=c.balance;c.balance++;
   const reversal={id:e.id,originalRecordedAt:row.recordedAt,originalAccruedCents:row.accruedCents,originalBalanceAfter:row.balanceAfter??null,originalRecordVisitId:row.recordVisitId||null,undoneAt:recorded,returnedBalance:c.balance};
   if(row.recordVisitId===row.id&&row.scopeOrigin===null)row.manualVisit=true;
   if(!row.scopeMode){row.scopeMode='once';row.scopeOrigin={date:row.date,time:row.time}}
   row.status=row.manualVisit?'cancelled':'planned';row.lastReversal=reversal;row.reversals=[...list(row.reversals),reversal];delete row.recordedAt;delete row.accruedCents;delete row.balanceAfter;row.pending=true;
   history.sessionId=row.id;history.date=date;history.balanceBefore=before;history.balanceAfter=c.balance;history.title='Списание отменено';history.details=c.name+' · '+row.date+' '+row.time+' · '+before+' → '+c.balance+' · без возврата денежных средств';
  }else if(e.type==='record_visit'){
   if(list(p.history).some(x=>x.id==='record_visit:'+e.id))reject('Эта отметка уже обработана; создай новую');
   const oldPause=list(p.history).filter(x=>x.clientId===c.id&&String(x.id||'').startsWith('pause:')&&x.date<=day).at(-1);
   if(!/^20\d{2}-\d{2}-\d{2}$/.test(day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)||day<p.weekStart||day>date||!['done','skip'].includes(e.status))reject('Проверь дату, время и отметку');
   if(pausedAt(c,day)||oldPause?.change==='true'&&(oldPause.pauseFrom||oldPause.date)<=day)reject('Клиент на паузе на дату занятия');
   if(list(p.daySummaries).some(x=>x.date===day&&x.closed))reject('Этот день уже закрыт. Проверь историю');
   if(e.sessionId&&(!row||row.clientId!==e.clientId||row.date!==day||(row.status!=='planned'&&!(row.status==='cancelled'&&row.lastReversal&&row.manualVisit))||row.locked))reject('Запись уже отмечена или недоступна');
   if(list(p.sessions).some(x=>x.clientId===c.id&&x.date===day&&x.time===e.time&&x.id!==e.sessionId))reject('На это время уже есть запись клиента');
   if(e.status==='done'){if(!Number.isInteger(c.balance)||!Number.isFinite(Number(c.price))||!Number(c.block))reject('Сначала проверь остаток и тариф');c.balance--;earned=Math.round(Number(c.price)*100/Number(c.block))}
   const updated={date:day,time:e.time,status:e.status,recordedAt:recorded,recordVisitId:e.id,accruedCents:earned,balanceAfter:c.balance,pending:true};
   if(row){if(row.time!==e.time){row.scopeMode='once';row.scopeOrigin=origin}Object.assign(row,updated)}
   else{p.sessions=list(p.sessions);p.sessions.push({id:e.id,clientId:c.id,scopeMode:'once',scopeOrigin:null,manualVisit:true,...updated})}
   history.date=day;history.title=e.status==='done'?'Занятие проведено':'Пропуск';history.details=c.name+' · '+e.time+(e.status==='done'?' · остаток '+c.balance:' · без списания');
  }else if(e.type==='attendance'){
   if(!row||row.status!=='planned'||row.locked||row.date>date||row.lastReversal||pausedAt(c,row.date)||!['done','skip'].includes(e.status))reject('Отметка занятия недоступна');
   if(e.status==='done'){if(!Number.isInteger(c.balance)||!Number.isFinite(Number(c.price))||!Number(c.block))reject('Сначала проверь остаток и тариф');c.balance--;earned=Math.round(Number(c.price)*100/Number(c.block))}
   Object.assign(row,{status:e.status,recordedAt:recorded,accruedCents:earned,balanceAfter:c.balance,pending:true});
   history.date=row.date;history.title=e.status==='done'?'Занятие проведено':'Пропуск';history.details=c.name+' · '+row.time+(e.status==='done'?' · остаток '+c.balance:' · без списания');
  }else if(e.type==='pause'){
   if(typeof e.paused!=='boolean')reject('Неверный статус');
   if(e.paused){const from=e.pauseFrom||date;if(!/^20\d{2}-\d{2}-\d{2}$/.test(from)||!Number.isFinite(Date.parse(from))||from<date)reject('Выбери дату начала паузы');c.pauseFrom=from;c.paused=from<=date;}
   else{delete c.pauseFrom;c.paused=false}
   history.change=String(e.paused);history.pauseFrom=c.pauseFrom||null;history.title=e.paused?(c.paused?'Клиент поставлен на паузу':'Пауза запланирована'):'Пауза отменена / занятия возобновлены';history.details=c.name+(c.pauseFrom?' · с '+c.pauseFrom:'')+' · остаток без изменений';
  }else if(e.type==='balance'||e.type==='reconcile'){
   if(pausedAt(c,date))reject('Клиент на паузе');
   if(e.type==='balance'&&(![-1,1].includes(e.delta)||!Number.isInteger(c.balance)))reject('Проверь остаток');
   if(e.type==='reconcile'&&!int(e.balance,-99999,99999))reject('Проверь остаток');
   const old=c.balance;c.balance=e.type==='balance'?old+e.delta:e.balance;c.reconciled=e.type==='reconcile';
   history.change=e.type==='balance'?String(e.delta):String(e.balance);history.title=e.type==='balance'?'Ручная корректировка остатка':'Остаток сверён';history.details=c.name+' · '+old+' → '+c.balance+' · без оплаты';
  }else if(e.type==='payment'||e.type==='advance'){
   const balanceBefore=c.balance,a=e.amount,n=e.addedSessions||0,b=e.blockPrice||0,u=e.advanceUsed||0,adv=Number(c.advanceBalance)||0,debt=Number(c.debt)||0;
   if(!int(a,0,9999999)||!int(n,0,999)||!int(b,0,9999999)||!int(u,0,9999999)||day<p.weekStart||day>date)reject('Проверь дату и сумму');
   if(e.type==='advance'){if(a<1||n||b||u)reject('Проверь аванс');c.advanceBalance=adv+a}
   else{if(a+u<1||u>adv||a+u>debt+b||(n===0&&b!==0)||(n>0&&(!b||!Number.isInteger(c.balance))))reject('Проверь оплату и остаток аванса');
    if(n){c.balance+=n;c.price=b;c.block=n}c.debt=debt+b-a-u;if(u)c.advanceBalance=adv-u}
   p.payments=list(p.payments);p.payments.push({id:e.id,date:day,clientId:c.id,amount:a,addedSessions:n,blockPrice:b,advanceUsed:u,kind:e.type,imported:false,recordedAt:recorded,balanceBefore,balanceAfter:c.balance,pending:true});
   received=a*100;history.title=e.type==='advance'?'Аванс получен':'Оплата получена';history.details=c.name+' · '+a+' ₽';
  }else if(['schedule','move','remove'].includes(e.type)){
   if(e.type!=='remove'&&pausedAt(c,day))reject('Клиент на паузе на выбранную дату');
   if(e.type!=='schedule'&&(!row||row.status!=='planned'||row.locked||row.date<date))reject('Нельзя изменить занятие');
   if(e.type!=='remove'){
    if(day<date||!/^20\d\d-\d\d-\d\d$/.test(day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))reject('Проверь дату и время');
    if(list(p.sessions).some(r=>r.id!==e.sessionId&&r.clientId===c.id&&r.date===day&&r.time===e.time&&r.status!=='cancelled'))reject('Клиент уже записан');
   }
   if(e.scope&&e.scope!=='once'&&e.scope!=='future')reject('Выбери область изменения');
   if(e.scope==='future'&&p.repeatWeek?.enabled!==true)reject('Сначала включи автоповтор');
   if(e.type==='schedule'){p.sessions=list(p.sessions);p.sessions.push({id:e.id,clientId:c.id,date:day,time:e.time,status:'planned',pending:true,...(e.scope?{scopeMode:e.scope,...(e.scope==='once'?{scopeOrigin:null}:{})}:{})});history.title='Добавлено занятие'}
   else if(e.type==='move'){Object.assign(row,{date:day,time:e.time,pending:true});history.title='Перенос занятия'}
   else{row.status='cancelled';row.pending=true;history.title='Убран из записи'}
   if(row&&e.scope){row.scopeMode=e.scope;if(e.scope==='once')row.scopeOrigin=origin;else delete row.scopeOrigin}
   history.details=c.name+' · '+(e.time||row?.time||'')+' · без списания'+(e.scope==='future'?' · с этой недели и далее':e.scope==='once'?' · только это занятие':'');
  }else reject('Операция требует подключения');
  p.history=list(p.history);p.history.push(history);
  return p;
 }
 function view(s){
  let p=s.base.payload;
  if(!s.error)for(const q of s.queue){try{p=reduce(p,q.event,q.recorded)}catch(_){break}}
  const remote=cloudStatus.get(s.base.trainer_id);
  return {...s.base,payload:p,localVersion:s.version,pendingCount:s.queue.length,localError:s.error||'',localCached:true,cloudSyncState:remote?.state||'unknown',cloudSyncVersion:remote?.version||0};
 }
 function accept(owner,doc){
  if(doc?.trainer_id!==owner||!doc.payload)return null;
  const s=read(owner)||{base:doc,queue:[],version:0};
  if(!s.version||Number(doc.revision)>Number(s.base.revision)){s.base=doc;write(owner,s);}
  if(Number(doc.revision)>=Number(s.base.revision)){markCloud(owner,'synced');refreshed.set(owner,Date.now())}
  return view(s);
 }
 function enqueue(owner,doc,event){
  if(!supported.has(event.type)||!(event.type==='attendance'?event.sessionId:event.id))throw Error('Операция требует подключения');
  let s=read(owner);
  if(!s){if(doc?.trainer_id!==owner||!doc.payload)throw Error('Нет сохранённого журнала');s={base:doc,queue:[],version:0}}
  if(s.error)throw Error('Сначала проверь ожидающую операцию');
  const p=view(s).payload,recorded=new Date().toISOString();
  reduce(p,event,recorded);
  if(applied(p,event))return view(s);
  s.queue.push({event:copy(event),expected:fingerprint(p,event),recorded,revision:s.base.revision});
  write(owner,s);notify(owner);return view(s);
 }
 const withTimeout=async promise=>{let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Сеть недоступна')),8000)})])}finally{clearTimeout(timer)}};
 function sync(cloud,loadRemote,force=false){
  const owner=cloud?.user?.id;if(!owner)return Promise.resolve(null);
  if(inflight.has(owner))return inflight.get(owner);
  if(!cloud.client||cloud.offlineIdentity||W.navigator?.onLine===false){
   markCloud(owner,'unavailable');notify(owner);const s=read(owner);return Promise.resolve(s?view(s):null);
  }
  const cached=read(owner);
  if(!force&&cached&&!cached.queue.length&&cloudStatus.get(owner)?.state==='synced'&&Date.now()-(refreshed.get(owner)||0)<60000)return Promise.resolve(view(cached));
  markCloud(owner,'checking');
  let confirmed=false,failed=false;
  const pull=async()=>{
   const fresh=await withTimeout(loadRemote(cloud));
   if(fresh?.trainer_id!==owner||!fresh.payload)throw Error('Supabase не вернул журнал');
   if(W.cloud?.user?.id!==owner||W.cloud?.offlineIdentity)throw Error('Сессия изменена');
   const accepted=accept(owner,fresh);
   if(Number(fresh.revision)<Number(accepted?.revision))throw Error('Получена устаревшая версия журнала');
   confirmed=true;return fresh;
  };
  const run=(async()=>{
   let fresh;
   // On entry/manual refresh, fetch the authoritative cloud revision. Ordinary
   // mutations go straight to the RPC with the last acknowledged revision.
   if(!cached?.queue.length||force){
    try{fresh=await pull()}catch(_){failed=true;return}
   }
   if(W.cloud?.user?.id!==owner||W.cloud?.offlineIdentity)return;
   let s=read(owner);if(!s)return;
   let revisionRetries=0;
   while(s.queue.length&&W.cloud?.user?.id===owner&&!W.cloud?.offlineIdentity){
    const q=s.queue[0],p=s.base.payload;
    if(s.error&&!applied(p,q.event))break;
    if(!applied(p,q.event)&&fingerprint(p,q.event)!==q.expected){
     s.error='Журнал изменился в Supabase. Операция ожидает сверки; проверь данные перед повтором.';write(owner,s);notify(owner);break;
    }
    try{
     if(!applied(p,q.event)){
      const {data,error}=await withTimeout(cloud.client.rpc('offline_journal_action_v786',{p_revision:s.base.revision,p_event:q.event}));
      if(error)throw error;
      fresh=Array.isArray(data)?data[0]:data;
      if(fresh?.trainer_id!==owner||!fresh.payload||!applied(fresh.payload,q.event))throw Error('Не удалось подтвердить операцию');
      confirmed=true;refreshed.set(owner,Date.now());
     }else fresh=s.base;
     if(W.cloud?.user?.id!==owner||W.cloud?.offlineIdentity)return;
     const latest=read(owner);
     if(!latest||JSON.stringify(latest.queue[0]?.event)!==JSON.stringify(q.event))break;
     latest.base=Number(fresh.revision)>=Number(latest.base.revision)?fresh:latest.base;latest.queue.shift();latest.error='';write(owner,latest);s=latest;revisionRetries=0;notify(owner);
    }catch(e){
     // An RPC timeout can mean the server applied the event. Never resend under a new ID.
     if(e?.code==='40001'&&revisionRetries++<2) {try{await pull();s=read(owner);continue}catch(_){}}
     if(e?.code&&e.code!=='40001'&&!/^5\d\d$/.test(String(e.code))&&!['PGRST000','PGRST001','PGRST002','PGRST003'].includes(e.code)){
      s=read(owner);if(s){s.error='Supabase не подтвердил операцию: '+String(e.message||'проверь журнал');write(owner,s);notify(owner)}
     }
     failed=true;break;
    }
   }
   if(!confirmed&&!failed&&!read(owner)?.queue.length)try{await pull()}catch(_){failed=true}
  })().catch(()=>{failed=true}).then(()=>{
   markCloud(owner,confirmed&&!failed?'synced':'unavailable');notify(owner);
   const s=read(owner);return s?view(s):null;
  }).finally(()=>inflight.delete(owner));
  inflight.set(owner,run);notify(owner);return run;
 }
 function review(owner,decision){
  const s=read(owner);if(!s?.queue.length||!s.error||inflight.has(owner))return null;
  if(decision==='discard'){s.queue.shift()}
  else if(decision==='reapply'){
   const q=s.queue[0];
   reduce(s.base.payload,q.event,q.recorded);
   q.expected=fingerprint(s.base.payload,q.event);
  }else return null;
  s.error='';write(owner,s);notify(owner);return view(s);
 }
 if(W.addEventListener)W.addEventListener('storage',e=>{if(e.key?.startsWith(prefix))notify(e.key.slice(prefix.length))});
 W.UnvrslJournalLocal={read,view,accept,enqueue,sync,subscribe,review,supported,reduce,fingerprint,applied};
})();

