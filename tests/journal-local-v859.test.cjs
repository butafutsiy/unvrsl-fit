'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../journal-local.js'),'utf8');
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Irkutsk'}).format(new Date());
const clone=x=>JSON.parse(JSON.stringify(x));
function setup(storage=new Map()){
 const W={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},cloud:{user:{id:'trainer-a'},client:{}}};
 const box={window:W,Date,Intl,setTimeout,clearTimeout};vm.runInNewContext(source,box);
 return {W,J:W.UnvrslJournalLocal,storage};
}
function fixture(){return {trainer_id:'trainer-a',revision:10,payload:{weekStart:day,clients:[{id:'a',name:'А',balance:4,price:8000,block:8,debt:0},{id:'b',name:'Б',balance:4,price:8000,block:8,debt:0}],sessions:[{id:'s1',clientId:'a',date:day,time:'09:00',status:'planned'},{id:'s2',clientId:'a',date:day,time:'10:00',status:'planned'},{id:'s3',clientId:'b',date:day,time:'09:00',status:'planned'}],history:[],payments:[]}}}
const att={type:'attendance',sessionId:'s1',status:'done'},skip={type:'attendance',sessionId:'s2',status:'skip'},pause={type:'pause',id:'pause-uuid-1',clientId:'a',paused:true};
test('offline operations persist across app reload, isolate owners and do not duplicate',()=>{
 const {J,storage}=setup(),doc=fixture();J.accept('trainer-a',doc);
 J.enqueue('trainer-a',doc,att);J.enqueue('trainer-a',doc,att);J.enqueue('trainer-a',doc,skip);J.enqueue('trainer-a',doc,pause);
 const restarted=setup(storage).J,state=restarted.read('trainer-a'),view=restarted.view(state);
 assert.equal(state.queue.length,3);assert.equal(view.payload.clients[0].balance,3);assert.equal(view.payload.clients[1].balance,4);assert.equal(view.payload.clients[0].paused,true);
 assert.equal(view.payload.sessions[1].status,'skip');assert.equal(restarted.read('trainer-b'),null);
});
test('network loss after server commit then retry sends same session id only once',async()=>{
 const {J,W}=setup();let remote=fixture(),calls=0;J.accept('trainer-a',remote);J.enqueue('trainer-a',remote,att);
 W.cloud.client.rpc=async(_,args)=>{calls++;if(J.applied(remote.payload,args.p_event))return {data:remote};remote={...remote,revision:remote.revision+1,payload:J.reduce(remote.payload,args.p_event,new Date().toISOString())};throw Error('connection lost after write')};
 await J.sync(W.cloud,async()=>remote);assert.equal(J.read('trainer-a').queue.length,1);assert.equal(remote.payload.clients[0].balance,3);
 await J.sync(W.cloud,async()=>remote);assert.equal(J.read('trainer-a').queue.length,0);assert.equal(remote.payload.clients[0].balance,3);assert.equal(calls,2);
});
test('unrelated remote revision rebases safely; same-client change is held for review',async()=>{
 const {J,W}=setup();let remote=fixture();J.accept('trainer-a',remote);J.enqueue('trainer-a',remote,att);
 remote=clone(remote);remote.revision++;remote.payload.clients[1].balance=1;
 W.cloud.client.rpc=async(_,args)=>{if(args.p_revision!==remote.revision)return {error:{code:'40001'}};remote={...remote,revision:remote.revision+1,payload:J.reduce(remote.payload,args.p_event,new Date().toISOString())};return {data:remote}};
 await J.sync(W.cloud,async()=>remote);assert.equal(J.read('trainer-a').queue.length,0);assert.equal(remote.payload.clients[0].balance,3);assert.equal(remote.payload.clients[1].balance,1);
 J.enqueue('trainer-a',remote,{type:'balance',id:'balance-test-1',clientId:'a',delta:-1});
 remote=clone(remote);remote.revision++;remote.payload.clients[0].balance=5;
 await J.sync(W.cloud,async()=>remote);let s=J.read('trainer-a');assert.equal(s.queue.length,1);assert.ok(s.error);assert.equal(J.view(s).payload.clients[0].balance,5);
 J.review('trainer-a','reapply');await J.sync(W.cloud,async()=>remote);assert.equal(remote.payload.clients[0].balance,4);
});
test('payment and advances change only expected balances and remain once on retry',()=>{
 const {J}=setup(),doc=fixture();J.accept('trainer-a',doc);
 const a={type:'advance',clientId:'a',id:'advance-test-1',amount:1000,addedSessions:0,date:day};
 J.enqueue('trainer-a',doc,a);J.enqueue('trainer-a',doc,a);
 J.enqueue('trainer-a',doc,{type:'payment',id:'payment-test-1',clientId:'a',date:day,amount:7000,addedSessions:8,blockPrice:8000,advanceUsed:1000});
 const v=J.view(J.read('trainer-a'));assert.equal(v.payload.payments.length,2);assert.equal(v.payload.clients[0].advanceBalance,0);assert.equal(v.payload.clients[0].balance,12);assert.equal(v.payload.clients[0].debt,0);
});
test('quota error never reports a locally saved action',()=>{
 const {J,W}=setup(),doc=fixture();J.accept('trainer-a',doc);
 W.localStorage.setItem=()=>{throw Error('quota')};assert.throws(()=>J.enqueue('trainer-a',doc,att),/quota/);assert.equal(J.read('trainer-a').queue.length,0);
});
test('pause state leaves completed and skipped visits alone and marks prior paused dates',()=>{
 const w={};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../offline-journal-v786.js'),'utf8'),{window:w,document:{}});
 const f=w.UnvrslOfflineJournalV786.slotState,c={paused:true},r={clientId:'a',date:day,status:'planned'};
 assert.equal(f(r,c,[],day),'paused');assert.equal(f({...r,status:'done'},c,[],day),'done');assert.equal(f({...r,status:'skip'},c,[],day),'skip');
 assert.equal(f({...r,date:'2026-12-20'},{paused:false},[{id:'pause:1',date:'2026-12-19',clientId:'a',change:'true'},{id:'pause:2',date:'2026-12-21',clientId:'a',change:'false'}],day),'paused');
});


test('cached data is not reported as synced until Supabase confirms the revision',async()=>{
 const initial=setup(),doc=fixture();initial.J.accept('trainer-a',doc);
 const {J,W}=setup(initial.storage);
 assert.equal(J.view(J.read('trainer-a')).cloudSyncState,'unknown');
 let resolveRemote;const response=new Promise(resolve=>{resolveRemote=resolve});
 const pending=J.sync(W.cloud,()=>response,true);
 assert.equal(J.view(J.read('trainer-a')).cloudSyncState,'checking');
 const remote=clone(doc);remote.revision++;remote.payload.clients[1].balance=9;
 resolveRemote(remote);const result=await pending;
 assert.equal(result.cloudSyncState,'synced');assert.equal(result.revision,11);assert.equal(result.payload.clients[1].balance,9);
 assert.equal(J.read('trainer-a').base.revision,11);
});

test('failed cloud refresh shows offline cache, then retrieves newer data on retry',async()=>{
 const {J,W}=setup(),doc=fixture();J.accept('trainer-a',doc);
 const offline=await J.sync(W.cloud,async()=>{throw Error('network')},true);
 assert.equal(offline.cloudSyncState,'unavailable');assert.equal(offline.revision,10);
 const remote=clone(doc);remote.revision=12;remote.payload.clients[1].balance=8;
 const synced=await J.sync(W.cloud,async()=>remote);
 assert.equal(synced.cloudSyncState,'synced');assert.equal(synced.payload.clients[1].balance,8);
});

test('queued attendance remains pending until RPC acknowledgement from Supabase',async()=>{
 const {J,W}=setup(),doc=fixture();J.accept('trainer-a',doc);
 J.enqueue('trainer-a',doc,att);
 W.navigator={onLine:false};
 let calls=0;W.cloud.client.rpc=async()=>{calls++;return {}};
 const offline=await J.sync(W.cloud,async()=>doc);
 assert.equal(offline.pendingCount,1);assert.equal(offline.cloudSyncState,'unavailable');assert.equal(calls,0);
 assert.equal(J.read('trainer-a').base.payload.clients[0].balance,4);
 W.navigator.onLine=true;
 W.cloud.client.rpc=async(_,args)=>{calls++;return{data:{...doc,revision:11,payload:J.reduce(doc.payload,args.p_event,new Date().toISOString())}}};
 const synced=await J.sync(W.cloud,async()=>doc);
 assert.equal(synced.cloudSyncState,'synced');assert.equal(synced.pendingCount,0);assert.equal(J.read('trainer-a').base.payload.clients[0].balance,3);assert.equal(calls,1);
});

test('manual cloud sync fetches before sending an existing queue, and never duplicates an already applied event',async()=>{
 const {J,W}=setup(),doc=fixture();J.accept('trainer-a',doc);J.enqueue('trainer-a',doc,att);
 const remote={...doc,revision:11,payload:J.reduce(doc.payload,att,new Date().toISOString())};
 let reads=0,calls=0;W.cloud.client.rpc=async()=>{calls++;throw Error('duplicate')};
 const result=await J.sync(W.cloud,async()=>{reads++;return remote},true);
 assert.equal(reads,1);assert.equal(calls,0);assert.equal(result.cloudSyncState,'synced');assert.equal(result.pendingCount,0);assert.equal(result.payload.clients[0].balance,3);
});
