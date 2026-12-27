'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.UNVRSL_PGLITE||'@electric-sql/pglite');
const sql=fs.readFileSync(path.join(__dirname,'../supabase/sql/offline-journal-scoped-v860.sql'),'utf8');
test('scoped RPC and Sunday rollover: only selected client, one-off exception, forward template, idempotency',async()=>{
 const db=new PGlite();
 try{
  await db.exec("create role anon;create role authenticated;create role service_role;create schema auth;create function auth.uid() returns uuid language sql stable as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;create table public.offline_journal_state_v786(trainer_id uuid primary key,revision integer,payload jsonb,updated_at timestamptz default now());");
  await db.exec(sql);
  const current=(await db.query("select (now() at time zone 'Asia/Irkutsk')::date::text d")).rows[0].d;
  const plus=(d,n)=>{let x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
  const monday=plus(current,-((new Date(current+'T12:00:00Z').getUTCDay()+6)%7)),wk=plus(monday,7),wk2=plus(wk,7),wk3=plus(wk,14),wk4=plus(wk,21);
  const row=(d,time,c,extra={})=>({id:'repeat:'+d+':'+time+':'+c,date:d,time,clientId:c,status:'planned',weeklyRepeat:true,...extra});
  const payload={weekStart:monday,clients:[{id:'a',name:'A',balance:4,price:8000,block:8,debt:0},{id:'b',name:'B',balance:5,price:5000,block:5,debt:0}],history:[],payments:[],
   sessions:[row(monday,'09:00','a',{status:'done',recordedAt:'2026-01-01T00:00:00Z'}),row(monday,'10:00','b',{status:'skip'}),...([wk,wk2,wk3].flatMap(d=>[row(d,'09:00','a'),row(d,'10:00','b')])),row(wk4,'09:00','a',{date:plus(wk4,1),time:'15:00',scopeMode:'once',scopeOrigin:{date:wk4,time:'09:00'}}),row(wk4,'10:00','b')],
   repeatWeek:{enabled:true,source:monday,first:wk,through:wk4,slots:[{day:0,time:'09:00',clientId:'a'},{day:0,time:'10:00',clientId:'b'}]}};
  await db.query("insert into public.offline_journal_state_v786 values(auth.uid(),1,$1::jsonb,now())",[JSON.stringify(payload)]);
  let rev=1;
  async function act(event){const x=(await db.query("select public.offline_journal_action_v786($1,$2::jsonb) d",[rev,JSON.stringify(event)])).rows[0].d;rev=x.revision;return x.payload}
  const move={type:'move',id:'move-once-860',sessionId:row(wk,'09:00','a').id,date:plus(wk,1),time:'11:00',scope:'once'};
  let p=await act(move);
  assert.equal(p.sessions.find(x=>x.id===move.sessionId).date,plus(wk,1));assert.deepEqual(p.sessions.find(x=>x.id===move.sessionId).scopeOrigin,{date:wk,time:'09:00'});
  assert.ok(p.sessions.some(x=>x.id===row(wk2,'09:00','a').id));
  assert.equal(p.clients[0].balance,4);
  let rollover=(await db.query("select public.offline_journal_sunday_plan_v817($1::jsonb,$2::date) p",[JSON.stringify(p),plus(wk,6)])).rows[0].p;
  assert.ok(rollover.sessions.some(x=>x.id===row(wk2,'09:00','a').id));
  assert.ok(!rollover.sessions.some(x=>x.date===plus(wk2,1)&&x.clientId==='a'&&x.time==='11:00'));
  const permanent={type:'move',id:'move-perm-860',sessionId:row(wk2,'09:00','a').id,date:plus(wk2,2),time:'12:00',scope:'future'};
  p=await act(permanent);
  assert.ok(p.sessions.some(x=>x.date===plus(wk3,2)&&x.clientId==='a'&&x.time==='12:00'));
  assert.ok(!p.sessions.some(x=>x.date===wk3&&x.clientId==='a'&&x.status==='planned'));
  assert.deepEqual(p.sessions.filter(x=>x.clientId==='b'),payload.sessions.filter(x=>x.clientId==='b'));
  assert.ok(p.sessions.some(x=>x.clientId==='a'&&x.date===plus(wk4,1)&&x.time==='15:00'));assert.ok(!p.sessions.some(x=>x.clientId==='a'&&x.date===plus(wk4,2)&&x.time==='12:00'));
  assert.equal(p.clients[0].balance,4);assert.deepEqual(p.payments,[]);
  const beforeRetry=rev;p=await act(permanent);assert.equal(rev,beforeRetry);
  // Rollover before the effective week does not resurrect the old slot.
  rollover=(await db.query("select public.offline_journal_sunday_plan_v817($1::jsonb,$2::date) p",[JSON.stringify(p),plus(wk,6)])).rows[0].p;
  assert.ok(!rollover.sessions.some(x=>x.date===wk2&&x.clientId==='a'&&x.status==='planned'));
  // One-off removal on the new recurring slot keeps the following week.
  const remove={type:'remove',id:'remove-once-860',sessionId:row(plus(wk3,2),'12:00','a').id,scope:'once'};
  p=await act(remove);assert.equal(p.sessions.find(x=>x.id===remove.sessionId).status,'cancelled');
  rollover=(await db.query("select public.offline_journal_sunday_plan_v817($1::jsonb,$2::date) p",[JSON.stringify(p),plus(wk3,6)])).rows[0].p;
  assert.ok(!rollover.sessions.some(x=>x.date===plus(wk4,2)&&x.time==='12:00'&&x.clientId==='a'));assert.ok(rollover.sessions.some(x=>x.date===plus(wk4,1)&&x.time==='15:00'&&x.clientId==='a'));
  assert.equal(rollover.clients[0].balance,4);
 }finally{await db.close()}
});
