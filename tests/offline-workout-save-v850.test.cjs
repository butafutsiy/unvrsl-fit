'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../workout-store'),A=require('../workout-domain');
const fixture=()=>{const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},store=S.create(storage),
 state={accountOwnerId:'qa',sessions:[],current:{id:'s-qa',userId:'qa',started:100,date:'2026-12-26',ex:[{n:'Брусья',loadType:'bodyweight_added',set:[{w:20,r:10,rpe:8,rir:2,ok:true}]}]}};
 return {storage,store,state,values};};
test('522 defers only after durable local archive, restores one completed workout with exact sets',async()=>{
 const {store,state,storage}=fixture(),original=JSON.stringify(state.current.ex);
 const result=await store.finish(state,{userId:'qa',sync:async()=>false,deferSync:()=>true});
 a.equal(result.syncStatus,'pending');a.equal(state.current,null);a.equal(state.sessions.length,1);a.equal(result.userId,'qa');a.equal(JSON.stringify(result.ex),original);
 const recovered=JSON.parse(storage.getItem(S.PRIMARY));S.create(storage).restore(recovered,'qa');a.equal(recovered.current,null);a.equal(recovered.sessions[0].syncStatus,'pending');a.equal(JSON.stringify(recovered.sessions[0].ex),original);
});
test('timeout cannot strand a workout; late cloud result cannot falsely change pending status',async()=>{
 const {store,state}=fixture();let done;
 const result=await store.finish(state,{userId:'qa',sync:()=>new Promise(r=>done=r),syncTimeoutMs:5,deferSync:e=>e.code==='WORKOUT_SYNC_TIMEOUT'});
 a.equal(result.syncStatus,'pending');a.equal(state.sessions.length,1);done(true);await Promise.resolve();a.equal(result.syncStatus,'pending');
});
test('failed archive must leave the active draft and no false history entry',async()=>{
 const {store,state}=fixture();let attempts=0;
 await a.rejects(store.finish(state,{userId:'qa',sync:async()=>false,deferSync:()=>true,persist:()=>++attempts===1?store.save(state):false}));
 a.equal(state.current.id,'s-qa');a.equal(state.sessions.length,0);a.equal(store.journal().owners.qa.id,'s-qa');
});
test('account ownership mismatch never archives or uploads a pending workout',async()=>{
 const {store,state}=fixture();let uploads=0;
 await a.rejects(store.finish(state,{userId:'other',sync:async()=>{uploads++;return false},deferSync:()=>true}));
 a.equal(uploads,0);a.equal(state.current.userId,'qa');a.equal(state.sessions.length,0);
});
test('real completion UI finishes a failed cloud upload locally, displays pending and retains exactly one workout',async()=>{
 const {store,state}=fixture();const toasts=[],calls={uploads:0};let sheet='';
 const context={WorkoutDomain:A,workoutRegistry:A.registry([]),workoutStore:store,st:state,console:{warn(){},error(){}},navigator:{onLine:true},cloud:{user:{id:'qa'},ready:true,degraded:false},
  save:()=>store.save(state),persistWorkoutState:async()=>store.save(state),
  cloudSyncSession:async()=>{calls.uploads++;context.cloud.degraded=true;return false},toast:t=>toasts.push(t),stopTimer(){},esc:String,
  modal:h=>{sheet=h},addEventListener(){},dispatchEvent(){},CustomEvent:class{},
  document:{querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({}),head:{append(){}}}};
 context.window=context;vm.runInNewContext(fs.readFileSync(require.resolve('../workout-completion.js'),'utf8'),context);
 await context.completeWorkout();await context.completeWorkout();
 a.equal(state.current,null);a.equal(state.sessions.length,1);a.equal(state.sessions[0].syncStatus,'pending');a.equal(calls.uploads,1);
 a.match(sheet,/Сохранено на устройстве · ожидает облачной синхронизации/);a.ok(toasts.some(t=>t.includes('сохранена на устройстве')));
});
test('failed first draft checkpoint never starts the upload or claims local success',async()=>{
 const {store,state}=fixture();let calls=0;
 await a.rejects(store.finish(state,{userId:'qa',persist:()=>false,sync:async()=>{calls++;return false},deferSync:()=>true}),{code:'WORKOUT_DRAFT_NOT_DURABLE'});
 a.equal(calls,0);a.equal(state.sessions.length,0);a.equal(state.current.id,'s-qa');
});
