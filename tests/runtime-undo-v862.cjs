'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.UNVRSL_PGLITE||'@electric-sql/pglite');
const read=f=>fs.readFileSync(path.join(__dirname,'../supabase/sql',f),'utf8');
test('confirmed exact reversal, re-mark, manual compensation and payment balance audit',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
  create function auth.uid() returns uuid language sql stable as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;
  create table public.offline_journal_state_v786(trainer_id uuid primary key,revision integer,payload jsonb,updated_at timestamptz default now());
  create table public.offline_clients(id uuid primary key,trainer_id uuid,archived_at timestamptz,sessions_remaining int,updated_at timestamptz,display_name text,sex text);
  create table public.offline_weekly_slots(id uuid,trainer_id uuid,offline_client_id uuid,weekday int,start_time time,is_active boolean);
  create table public.offline_schedule_exceptions(trainer_id uuid,schedule_slot_id uuid,original_date date,new_date date,new_time time,exception_type text);
  create table public.offline_session_events(trainer_id uuid,offline_client_id uuid,event_type text,session_date date,scheduled_time time);
  create table public.unvrsl_site_notices_v718(recipient uuid,event_key text,category text,title text,body text,local_date date,expires_at timestamptz,deliver_telegram boolean,unique(recipient,event_key));`);
  await db.exec(read('offline-journal-scoped-v860.sql'));await db.exec(read('offline-journal-dated-pause-v861.sql'));await db.exec(read('offline-journal-undo-v862.sql'));
  const d=(await db.query("select (now() at time zone 'Asia/Irkutsk')::date::text d")).rows[0].d;
  const plus=(x,n)=>{let a=new Date(x+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};
  const start=plus(d,2),prior=plus(d,1),profile='00000000-0000-0000-0000-000000000002';
  const base={weekStart:d,clients:[{id:'a',name:'A',balance:4,price:8000,block:8,debt:0,profileId:profile},{id:'b',name:'B',balance:5,price:5000,block:5,debt:0}],history:[],payments:[],
   sessions:[{id:'before',clientId:'a',date:prior,time:'09:00',status:'planned'},{id:'after',clientId:'a',date:start,time:'09:00',status:'planned'},{id:'other',clientId:'b',date:start,time:'10:00',status:'planned'}],repeatWeek:{enabled:true,first:d,through:plus(d,14),slots:[]}};
  await db.query("insert into public.offline_clients(id,trainer_id,sessions_remaining) values($1,auth.uid(),4)",[profile]);
  await db.query("insert into public.offline_journal_state_v786 values(auth.uid(),1,$1::jsonb,now())",[JSON.stringify(base)]);
  let rev=1;
  async function act(e){const r=(await db.query("select public.offline_journal_action_v786($1,$2::jsonb) d",[rev,JSON.stringify(e)])).rows[0].d;rev=r.revision;return r.payload}
  const event={type:'pause',id:'pause-dated-861',clientId:'a',paused:true,pauseFrom:start};
  let p=await act(event);assert.equal(p.clients[0].paused,false);assert.equal(p.clients[0].pauseFrom,start);assert.equal(p.clients[0].balance,4);assert.deepEqual(p.sessions,base.sessions);assert.deepEqual(p.payments,[]);
  const flags=await db.query("select public.offline_journal_paused_at_v861($1::jsonb,$2::date) before,public.offline_journal_paused_at_v861($1::jsonb,$3::date) after",[JSON.stringify(p.clients[0]),prior,start]);assert.equal(flags.rows[0].before,false);assert.equal(flags.rows[0].after,true);
  const old=rev;p=await act(event);assert.equal(rev,old);
  const effective=(await db.query("select session_date::text d from public.offline_effective_schedule_v787(auth.uid(),$1,$2::date,$3::date)",[profile,prior,start])).rows;assert.deepEqual(effective.map(x=>x.d),[prior]);
  // The coach's morning reminder must exclude the paused client's appointment but retain the other.
  const dayOfWeek=new Date(start+'T12:00Z').getUTCDay();
  if(dayOfWeek!==0){
   const n=(await db.query("select public.offline_journal_notices_v786(($1::date||' 07:10:00+08')::timestamptz) n",[start])).rows[0].n;assert.equal(n,1);
   const body=(await db.query("select body from public.unvrsl_site_notices_v718")).rows[0].body;assert.match(body,/10:00 · B/);assert.doesNotMatch(body,/09:00 · A/);
  }
  const m=(await db.query("select public.offline_journal_profile_meta_v792($1) d",[profile])).rows[0].d;assert.equal(m.paused,false);assert.equal(m.pauseFrom,start);assert.equal(m.upcoming.length,1);
  await assert.rejects(()=>act({type:'schedule',id:'bad-pause-861',clientId:'a',date:start,time:'12:00'}),/на паузе/);
  p=await act({type:'schedule',id:'valid-pause-861',clientId:'a',date:prior,time:'12:00'});assert.ok(p.sessions.some(x=>x.id==='valid-pause-861'));
  p=await act({type:'pause',id:'cancel-pause-861',clientId:'a',paused:false});assert.equal(p.clients[0].pauseFrom,undefined);assert.equal(p.clients[0].paused,false);assert.equal(p.clients[0].balance,4);
  const after=(await db.query("select session_date::text d from public.offline_effective_schedule_v787(auth.uid(),$1,$2::date,$3::date)",[profile,prior,start])).rows;assert.ok(after.some(x=>x.d===start));
  assert.equal(p.clients[1].balance,5);assert.deepEqual(p.payments,[]);
  p=await act({type:'schedule',id:'planned-now-861',clientId:'a',date:d,time:'12:00'});
  const visit={type:'record_visit',id:'record-planned-861',clientId:'a',sessionId:'planned-now-861',date:d,time:'13:00',status:'done'};
  p=await act(visit);assert.equal(p.clients[0].balance,3);assert.equal(p.sessions.find(x=>x.id==='planned-now-861').time,'13:00');assert.equal(p.sessions.find(x=>x.id==='planned-now-861').scopeOrigin.time,'12:00');
  let savedRev=rev;p=await act(visit);assert.equal(rev,savedRev);assert.equal(p.clients[0].balance,3);
  const extra={type:'record_visit',id:'record-extra-861',clientId:'a',date:d,time:'14:00',status:'done'};
  p=await act(extra);assert.equal(p.clients[0].balance,2);assert.equal(p.sessions.find(x=>x.id===extra.id).scopeOrigin,null);
  await assert.rejects(()=>act({...extra,id:'duplicate-extra-861'}),/уже есть запись/);
  p=await act({type:'record_visit',id:'record-skip-861',clientId:'a',date:d,time:'15:00',status:'skip'});assert.equal(p.clients[0].balance,2);
  assert.equal(p.clients[1].balance,5);assert.deepEqual(p.payments,[]);
  const undo={type:'undo_visit',id:'undo-planned-862',sessionId:'planned-now-861'};
  p=await act(undo);assert.equal(p.clients[0].balance,3);assert.equal(p.sessions.find(x=>x.id==='planned-now-861').status,'planned');assert.equal(p.sessions.find(x=>x.id==='planned-now-861').lastReversal.returnedBalance,3);
  const undoRev=rev;p=await act(undo);assert.equal(rev,undoRev);assert.equal(p.clients[0].balance,3);
  await assert.rejects(()=>act({type:'undo_visit',id:'undo-again-862',sessionId:'planned-now-861'}),/нельзя отменить|уже возвращено/);
  await assert.rejects(()=>act(visit),/ключ занятия/);
  p=await act({...visit,id:'record-new-862',time:'13:10'});assert.equal(p.clients[0].balance,2);assert.equal(p.sessions.find(x=>x.id==='planned-now-861').balanceAfter,2);
  p=await act({type:'undo_visit',id:'undo-extra-862',sessionId:extra.id});assert.equal(p.clients[0].balance,3);assert.equal(p.sessions.find(x=>x.id===extra.id).status,'cancelled');
  p=await act({type:'record_visit',id:'restore-extra-862',sessionId:extra.id,clientId:'a',date:d,time:'14:00',status:'done'});assert.equal(p.clients[0].balance,2);
  p=await act({type:'undo_visit',id:'undo-extra-again-862',sessionId:extra.id});assert.equal(p.clients[0].balance,3);assert.equal(p.sessions.find(x=>x.id===extra.id).status,'cancelled');
  p=await act({type:'balance',id:'manual-minus-862',clientId:'a',delta:-1});assert.equal(p.clients[0].balance,2);
  const manual={type:'undo_balance',id:'undo-manual-862',clientId:'a',historyId:'balance:manual-minus-862'};p=await act(manual);assert.equal(p.clients[0].balance,3);
  const manualRev=rev;p=await act(manual);assert.equal(rev,manualRev);assert.equal(p.clients[0].balance,3);
  await assert.rejects(()=>act({...manual,id:'undo-manual-dup-862'}),/уже возвращено/);
  p=await act({type:'payment',id:'buy-block-862',clientId:'a',date:d,amount:8000,addedSessions:8,blockPrice:8000});assert.equal(p.clients[0].balance,11);
  const payment=p.payments.find(x=>x.id==='buy-block-862');assert.equal(payment.balanceBefore,3);assert.equal(payment.balanceAfter,11);assert.ok(payment.recordedAt);
  p=await act({type:'schedule',id:'legacy-plan-862',clientId:'a',date:d,time:'17:00'});
  p=await act({type:'attendance',sessionId:'legacy-plan-862',status:'done'});assert.equal(p.clients[0].balance,10);assert.equal(p.sessions.find(x=>x.id==='legacy-plan-862').balanceAfter,10);
  p=await act({type:'reconcile',id:'reconcile-after-862',clientId:'a',balance:10});
  await assert.rejects(()=>act({type:'undo_visit',id:'reconcile-block-862',sessionId:'legacy-plan-862'}),/сверён остаток/);
  // Immediate start persists an effective date.
  p=await act({type:'pause',id:'immediate-pause-861',clientId:'a',paused:true,pauseFrom:d});assert.equal(p.clients[0].paused,true);assert.equal(p.clients[0].pauseFrom,d);
 }finally{await db.close()}
});
