'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const clone=x=>JSON.parse(JSON.stringify(x));
async function device(server,{quota=false,realStore=false}={}){
 const timers=new Map(),intervals=[],storage=new Map();let timerId=0;
 const local={accountOwnerId:'owner',programs:[],sessions:[],bw:[],current:null};
 const w={save:()=>true,addEventListener(){},dispatchEvent(){}};
 const client={auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){}},from(table){
  let payload,filterStamp;const q={select(){return q},eq(k,v){if(k==='updated_at')filterStamp=v;return q},order(){return q},range:async()=>({data:[],error:null}),
   maybeSingle:async()=>({data:server.row?clone(server.row):null,error:null}),update(v){payload=clone(v);return q},insert(v){payload=clone(v);return q},
   then(resolve,reject){return(async()=>{
    if(server.fail)return{data:null,error:{message:'offline'}};
    if(server.hook){const hook=server.hook;server.hook=null;await hook()}
    if(filterStamp&&server.row?.updated_at!==filterStamp)return{data:[],error:null};
    server.writes++;server.row={...payload,updated_at:'revision-'+server.writes};
    return{data:[{user_id:'owner'}],error:null};
   })().then(resolve,reject)}
  };return q;
 }};
 w.cloud={client,user:null};
 const c={window:w,st:local,save:w.save,console:{warn(){}},Date,CustomEvent:class{},
  localStorage:{getItem:k=>{if(quota)throw Object.assign(new Error('Quota'),{name:'QuotaExceededError'});return storage.get(k)||null},setItem:(k,v)=>{if(quota)throw Object.assign(new Error('Quota'),{name:'QuotaExceededError'});storage.set(k,v)}},
  document:{visibilityState:'visible',addEventListener(){},querySelector(){return null}},
  workoutStore:{activateAccount:s=>s,restore(){},journal:()=>({closed:{}})},restoreAppearance(){},
  setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId},clearTimeout:id=>timers.delete(id),setInterval:fn=>intervals.push(fn)};
 if(realStore)c.workoutStore=require('../workout-store.js').create({getItem:k=>storage.get(k)||null,setItem:c.localStorage.setItem});
 Object.defineProperty(w,'st',{get:()=>c.st});vm.createContext(c);vm.runInContext(fs.readFileSync('account-sync.js','utf8'),c);
 await new Promise(resolve=>setImmediate(resolve));w.cloud.user={id:'owner',email:'owner@example.test'};
 return{c,w,timers,intervals};
}
test('repeated local saves do not postpone the first cloud upload',async()=>{
 const d=await device({writes:0});d.c.st.programs.push({id:'changed',updated:1});d.w.save();const first=[...d.timers.keys()][0];for(let i=0;i<10;i++)d.w.save();
 assert.equal(d.timers.size,1);assert.equal([...d.timers.keys()][0],first);assert.equal([...d.timers.values()][0].delay,15000);
});
test('browser and installed app converge on program additions and edits',async()=>{
 const server={writes:0},browser=await device(server),app=await device(server);
 browser.c.st.programs.push({id:'p',name:'Browser plan',updated:100});browser.w.save();await browser.w.accountSyncNow({quiet:true});
 await app.w.accountSyncNow({quiet:true});assert.equal(app.c.st.programs[0].name,'Browser plan');
 app.c.st.programs[0].name='Edited in app';app.c.st.programs[0].updated=200;app.w.save();await app.w.accountSyncNow({quiet:true});
 await browser.w.accountSyncNow({quiet:true});assert.equal(browser.c.st.programs[0].name,'Edited in app');
 assert.match(browser.w.accountSyncStatusText(),/owner@example.test.*Синхронизировано/);
});
test('explicit save during an upload waits until the newly added program reaches the cloud',async()=>{
 const server={writes:0},d=await device(server);let release;
 server.hook=()=>new Promise(resolve=>release=resolve);
 d.c.st.programs.push({id:'one',updated:100});d.w.save();const first=d.w.accountSyncNow({quiet:true});
 while(!release)await new Promise(resolve=>setImmediate(resolve));
 d.c.st.programs.push({id:'two',updated:200});d.w.save();const second=d.w.accountSyncNow({quiet:true});
 release();assert.equal(await first,true);assert.equal(await second,true);
 assert.deepEqual(server.row.state.programs.map(p=>p.id).sort(),['one','two']);assert.equal(server.writes,2);assert.equal(d.w.__unvrslSyncState.status,'synced');
});
test('visible installed app polls new programs; failed sync keeps the local copy',async()=>{
 const server={writes:0},browser=await device(server),app=await device(server);
 browser.c.st.programs.push({id:'new',updated:1});browser.w.save();await browser.w.accountSyncNow({quiet:true});
 app.intervals[0]();for(let i=0;i<3;i++)await new Promise(resolve=>setImmediate(resolve));
 assert.equal(app.c.st.programs[0].id,'new');server.fail=true;app.c.st.programs[0].name='Local edit';app.w.save();
 assert.equal(await app.w.accountSyncNow({quiet:true}),false);assert.equal(app.c.st.programs[0].name,'Local edit');assert.equal(app.w.__unvrslSyncState.status,'error');
});
test('full localStorage quota does not interrupt save metadata or cloud upload',async()=>{
 const server={writes:0},d=await device(server,{quota:true});d.c.st.programs.push({id:'quota-plan',updated:100});
 assert.doesNotThrow(()=>d.w.save());assert.equal(await d.w.accountSyncNow({quiet:true}),true);assert.equal(server.row.state.programs[0].id,'quota-plan');assert.match(server.row.device_id,/^d_/);
 const deviceId=server.row.device_id;d.w.save();assert.equal(await d.w.accountSyncNow({quiet:true}),true);assert.equal(server.row.device_id,deviceId);assert.equal(d.w.__unvrslSyncState.status,'synced');
});
test('real account activation bypasses full localStorage write and uploads all programs',async()=>{
 const server={writes:0},d=await device(server,{quota:true,realStore:true});
 d.c.st.programs=[{id:'manual',updated:1},{id:'auto',updated:2},{id:'ordinary',updated:3}];
 assert.equal(await d.w.accountSyncNow({quiet:true}),true);
 assert.deepEqual(server.row.state.programs.map(p=>p.id),['manual','auto','ordinary']);
 assert.equal(d.w.__unvrslSyncState.status,'synced');
});
test('pending local workout survives cloud outage and is acknowledged only after exact-ID upload',async()=>{
 const server={writes:0},d=await device(server),sent=[];
 const current={id:'offline-id',userId:'owner',date:'2026-12-26',ended:1766700000000,syncStatus:'pending',ex:[{n:'Брусья',set:[{w:20,r:10,rpe:8,ok:true}]}]};
 d.c.st.sessions=[current];d.w.save();
 let online=false;d.c.cloudSyncSession=async s=>{sent.push(clone(s));return online;};
 assert.equal(await d.w.accountSyncNow({quiet:true}),false);
 assert.equal(d.c.st.sessions.length,1);assert.equal(d.c.st.sessions[0].syncStatus,'pending');
 online=true;assert.equal(await d.w.accountSyncNow({quiet:true}),true);
 assert.equal(d.c.st.sessions.length,1);assert.equal(d.c.st.sessions[0].syncStatus,'synced');
 assert.deepEqual(sent.map(s=>s.id),['offline-id','offline-id']);
 assert.equal(sent[1].ex[0].set[0].w,20);
 assert.equal(server.row.state.sessions.length,1);assert.equal(server.row.state.sessions[0].syncStatus,'synced');
});

test('draft edits avoid history serialization and preserve the first sync deadline',async()=>{
 const server={writes:0},d=await device(server);
 let reads=0;
 d.c.st.sessions=[{id:'history',get payload(){reads++;return 'old'}}];
 d.c.st.current={id:'active',userId:'owner',started:Date.now(),ex:[{set:[{w:20}]}]};
 for(const weight of [25,30,35]){d.c.st.current.ex[0].set[0].w=weight;d.w.save({draftOnly:true})}
 assert.equal(reads,0);
 assert.equal(d.timers.size,1);
 assert.equal(await d.w.accountSyncNow({quiet:true}),true);
 assert.equal(server.row.state.current.ex[0].set[0].w,35);
});
test('background refresh compares row versions, including changes with an earlier timestamp',async()=>{
 const {w,c,intervals}=await device({writes:0});
 let now=Date.now(),version='2026-10-03',rows=true;
 c.Date=class extends Date{static now(){return now}};
 const read=[],from=w.cloud.client.from;
 w.cloud.client.from=table=>{
   if(table!=='workouts')return from(table);
   return {select(columns){read.push(columns);return this},eq(k,v){assert.equal(v,'owner');return this},order(){return this},
     async range(){return {data:rows?[{id:'x',updated_at:version,payload:{id:'x',ex:[]}}]:[]}}};
 };
 const poll=async()=>{now+=181000;intervals[0]();await new Promise(r=>setImmediate(r))};
 const full='id,payload,updated_at',meta='id,updated_at';
 await poll();await poll();assert.deepEqual(read.splice(0),[full,meta]);
 version='2026-09-01';await poll();assert.deepEqual(read.splice(0),[meta,full]);
 rows=false;await poll();assert.deepEqual(read.splice(0),[meta,full]);
 await w.accountSyncNow({quiet:true});assert.deepEqual(read,[full]);
});
test('switching accounts during a history read rejects the stale account snapshot',async()=>{
 const server={writes:0},d=await device(server);let release;
 const from=d.w.cloud.client.from;
 d.w.cloud.client.from=table=>{
   const q=from(table);
   if(table==='workouts')q.range=()=>new Promise(r=>release=()=>r({data:[{payload:{id:'old'}}]}));
   return q;
 };
 const first=d.w.accountSyncNow({quiet:true});
 while(!release)await new Promise(r=>setImmediate(r));
 d.w.cloud.user={id:'new-owner'};d.w.cloud.client.from=from;
 d.c.st={accountOwnerId:'new-owner',programs:[],sessions:[],bw:[]};
 const second=d.w.accountSyncNow({quiet:true});release();
 assert.equal(await first,false);assert.equal(await second,true);
 assert.equal(server.row.user_id,'new-owner');assert.equal(server.row.state.sessions.length,0);
});
