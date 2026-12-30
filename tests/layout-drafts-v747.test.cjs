'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const S=require('../workout-store'),A=require('../workout-domain');
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'..',name),'utf8');
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)}};
const draft=(id,updatedAt=1,w=20)=>({id,updatedAt,userId:'a',ex:[{n:'Выпады',set:[{w}]}]});
test('both shells share spacing and control dimensions',()=>{
  const version=read('index.html').match(/layout-system[.]css[?]v=([0-9]+)/)[1];assert.equal(read('progress.html').match(/layout-system[.]css[?]v=([0-9]+)/)[1],version);
  const css=read('layout-system.css');
  for(const key of ['card-gap','card-inset','control-height','card-radius'])assert.ok(css.includes('var(--'+key+')'));
});
test('same millisecond writes and account-specific reload recover the last edit',()=>{
 const mem=storage(),store=S.create(mem,{now:()=>10}),state={current:draft('s')};
 store.save(state);state.current.ex[0].set[0].w=42.5;store.checkpoint(state);
 const old=JSON.parse(mem.getItem(S.PRIMARY));assert.equal(store.restore(old).ex[0].set[0].w,42.5);
 assert.equal(store.restore({accountOwnerId:'a'}).id,'s');
 assert.equal(store.restore({accountOwnerId:'b'}),undefined);
});
test('a stale closed primary cannot hide the next open workout',()=>{
 const mem=storage(),store=S.create(mem),state={current:draft('s')};
 store.save(state);store.discard(state);store.save({current:draft('t')});
 assert.equal(store.restore({current:draft('s')}).id,'t');
});
test('failed close leaves a recovered journal intact, malformed records are ignored',()=>{
 const mem=storage(),store=S.create(mem),state={current:draft('s')};
 store.hydrateJournal({owners:{a:draft('s'),bad:null},closed:[]});
 const put=mem.setItem;mem.setItem=(k,v)=>{if(k===S.DRAFT)throw Error('quota');put(k,v)};
 assert.throws(()=>store.discard(state),/quota/);
 assert.equal(store.journal().owners.a.id,'s');assert.equal(store.journal().owners.bad,undefined);
 assert.equal(store.journal().closed.s,undefined);
});
async function boot(mirror,failFirst=false){
 const mem=storage(),store=S.create(mem),state={accountOwnerId:'a',storageRevision:12,current:draft('s')};
 const listeners={},calls=[];let opens=0;
 const db={transaction(){
   const tx={objectStore(){return {get(k){const q={};queueMicrotask(()=>{q.result={state:k==='latest'?{...state}:mirror};q.onsuccess()});return q},
    put(){queueMicrotask(()=>tx.oncomplete())}}}};return tx}};
 const w={WorkoutStore:S,WorkoutDomain:A,workoutStore:store,st:state,localStorage:mem,save:()=>store.save(state),
    __unvrslHadPrimaryStorageV386:true,addEventListener(){},dispatchEvent(){},CustomEvent:class{},console:{warn(){},error(){}},
    editSet:(...a)=>calls.push(a),editWorkoutWeight:(...a)=>calls.push(a),
    indexedDB:{open(){const q={};opens++;queueMicrotask(()=>{if(failFirst&&opens===1){q.error=Error('transient');q.onerror()}else{q.result=db;q.onsuccess()}});return q}},
    document:{addEventListener:(k,fn)=>listeners[k]=fn,querySelector:()=>null}};
 w.openCount=()=>opens;w.window=w;vm.runInNewContext(read('storage-resilience.js'),w);
 await new Promise(resolve=>setImmediate(resolve));
 return {w,calls,listeners,opens};
}
test('a newer draft wins when primary revisions tie, but a closed draft never returns',async()=>{
 const journal={owners:{a:draft('s',15,55)},closed:{}};
 assert.equal((await boot(journal)).w.st.current.ex[0].set[0].w,55);
 assert.equal((await boot({...journal,closed:{s:{at:16}}})).w.st.current.ex[0].set[0].w,20);
});
test('transient DB open errors retry and live input leaves incomplete edits alone',async()=>{
 const {listeners,calls,w}=await boot({},true);await w.persistWorkoutState();await new Promise(resolve=>setImmediate(resolve));assert.ok(w.openCount()>1);
 const input=(handler,value,repSide)=>listeners.input({target:{getAttribute:()=>handler,value,dataset:{repSide}}});
 input('editWorkoutWeight(0,0,this)','12,');assert.equal(calls.length,0);
 input('editWorkoutWeight(0,0,this)','12,5');assert.equal(calls.length,1);
 input("editSet(0,0,'r',this.value,this)",'12 /','leg');assert.equal(calls.length,1);
 input("editSet(0,0,'r',this.value,this)",'12 / 10','leg');assert.equal(calls[1].length,4);
});
